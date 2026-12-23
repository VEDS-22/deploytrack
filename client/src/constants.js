export const ENVIRONMENTS = [
  { value: 'development', label: 'Development' },
  { value: 'staging', label: 'Staging' },
  { value: 'production', label: 'Production' },
];

export const STATUSES = [
  { value: 'in_progress', label: 'In Progress' },
  { value: 'success', label: 'Success' },
  { value: 'failed', label: 'Failed' },
  { value: 'rolled_back', label: 'Rolled Back' },
];

export const statusLabel = (value) =>
  STATUSES.find((s) => s.value === value)?.label || value;

export const environmentLabel = (value) =>
  ENVIRONMENTS.find((e) => e.value === value)?.label || value;