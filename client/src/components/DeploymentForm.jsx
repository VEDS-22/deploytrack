import { useState } from 'react';
import api, { getErrorMessage } from '../api';
import { ENVIRONMENTS, STATUSES } from '../constants';

// Convert a date to the format required by <input type="datetime-local">
const toLocalInput = (date) => {
  const d = date ? new Date(date) : new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

export default function DeploymentForm({ deployment, onClose, onSaved }) {
  const isEdit = Boolean(deployment);

  const [form, setForm] = useState({
    serviceName: deployment?.serviceName || '',
    version: deployment?.version || '',
    environment: deployment?.environment || 'development',
    status: deployment?.status || 'in_progress',
    deployedAt: toLocalInput(deployment?.deployedAt),
    notes: deployment?.notes || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    if (!form.serviceName.trim()) return 'Service name is required';
    if (form.serviceName.length > 80) return 'Service name cannot exceed 80 characters';
    if (!form.version.trim()) return 'Version is required';
    if (form.version.length > 30) return 'Version cannot exceed 30 characters';
    if (form.notes.length > 500) return 'Notes cannot exceed 500 characters';
    if (!form.deployedAt) return 'Deployment date is required';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);

    setSaving(true);
    setError('');
    try {
      const payload = { ...form, deployedAt: new Date(form.deployedAt).toISOString() };
      if (isEdit) {
        await api.put(`/deployments/${deployment._id}`, payload);
      } else {
        await api.post('/deployments', payload);
      }
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{isEdit ? 'Edit Deployment' : 'Add Deployment'}</h2>
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label>
            Service name
            <input name="serviceName" value={form.serviceName} onChange={handleChange} placeholder="e.g. payment-api" />
          </label>

          <label>
            Version
            <input name="version" value={form.version} onChange={handleChange} placeholder="e.g. v1.2.0" />
          </label>

          <div className="row">
            <label>
              Environment
              <select name="environment" value={form.environment} onChange={handleChange}>
                {ENVIRONMENTS.map((env) => (
                  <option key={env.value} value={env.value}>{env.label}</option>
                ))}
              </select>
            </label>

            <label>
              Status
              <select name="status" value={form.status} onChange={handleChange}>
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>
          </div>

          <label>
            Deployed at
            <input type="datetime-local" name="deployedAt" value={form.deployedAt} onChange={handleChange} />
          </label>

          <label>
            Notes (optional)
            <textarea name="notes" rows="3" value={form.notes} onChange={handleChange} />
          </label>

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}