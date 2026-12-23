import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';
import Navbar from '../components/Navbar';
import DeploymentForm from '../components/DeploymentForm';
import { ENVIRONMENTS, STATUSES, statusLabel, environmentLabel } from '../constants';

export default function Dashboard() {
  const [deployments, setDeployments] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ search: '', status: '', environment: '' });
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  // Wait 400ms after typing stops before searching
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 8 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (filters.status) params.status = filters.status;
      if (filters.environment) params.environment = filters.environment;

      const [list, statsRes] = await Promise.all([
        api.get('/deployments', { params }),
        api.get('/deployments/stats'),
      ]);

      setDeployments(list.data.data);
      setPagination(list.data.pagination);
      setStats(statsRes.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, filters.status, filters.environment]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFilter = (name, value) => {
    setFilters({ ...filters, [name]: value });
    if (name !== 'search') setPage(1);
  };

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (deployment) => {
    setEditing(deployment);
    setFormOpen(true);
  };

  const handleSaved = () => {
    setFormOpen(false);
    setEditing(null);
    loadData();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this deployment record?')) return;
    try {
      await api.delete(`/deployments/${id}`);
      // If we deleted the last item on this page, go back one page
      if (deployments.length === 1 && page > 1) setPage(page - 1);
      else loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const statCards = stats
    ? [
        { label: 'Total', value: stats.total },
        { label: 'Success', value: stats.success, tone: 'success' },
        { label: 'Failed', value: stats.failed, tone: 'failed' },
        { label: 'Rolled Back', value: stats.rolled_back, tone: 'rolled_back' },
        { label: 'In Progress', value: stats.in_progress, tone: 'in_progress' },
        { label: 'Success Rate', value: `${stats.successRate}%` },
      ]
    : [];

  return (
    <>
      <Navbar />
      <main className="container">
        <div className="stats-grid">
          {statCards.map((card) => (
            <div key={card.label} className={`card stat ${card.tone || ''}`}>
              <span className="stat-value">{card.value}</span>
              <span className="stat-label">{card.label}</span>
            </div>
          ))}
        </div>

        <div className="toolbar">
          <input
            className="search"
            placeholder="Search by service name..."
            value={filters.search}
            onChange={(e) => handleFilter('search', e.target.value)}
          />
          <select value={filters.environment} onChange={(e) => handleFilter('environment', e.target.value)}>
            <option value="">All environments</option>
            {ENVIRONMENTS.map((env) => (
              <option key={env.value} value={env.value}>{env.label}</option>
            ))}
          </select>
          <select value={filters.status} onChange={(e) => handleFilter('status', e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          <button className="btn" onClick={openAdd}>+ Add Deployment</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="card table-wrap">
          {loading ? (
            <p className="empty">Loading...</p>
          ) : deployments.length === 0 ? (
            <p className="empty">No deployments found. Click "Add Deployment" to log your first one.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Version</th>
                  <th>Environment</th>
                  <th>Status</th>
                  <th>Deployed at</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {deployments.map((d) => (
                  <tr key={d._id}>
                    <td>{d.serviceName}</td>
                    <td>{d.version}</td>
                    <td>{environmentLabel(d.environment)}</td>
                    <td><span className={`badge ${d.status}`}>{statusLabel(d.status)}</span></td>
                    <td>{new Date(d.deployedAt).toLocaleString()}</td>
                    <td className="notes">{d.notes || '-'}</td>
                    <td className="actions">
                      <button className="btn btn-small btn-outline" onClick={() => openEdit(d)}>Edit</button>
                      <button className="btn btn-small btn-danger" onClick={() => handleDelete(d._id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {pagination.pages > 1 && (
          <div className="pagination">
            <button className="btn btn-outline btn-small" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <span>Page {pagination.page} of {pagination.pages}</span>
            <button className="btn btn-outline btn-small" disabled={page >= pagination.pages} onClick={() => setPage(page + 1)}>
              Next
            </button>
          </div>
        )}
      </main>

      {formOpen && (
        <DeploymentForm
          deployment={editing}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      )}
    </>
  );
}