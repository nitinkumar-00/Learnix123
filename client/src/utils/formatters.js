export function formatDate(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function difficultyBadgeVariant(difficulty) {
  if (difficulty === 'Easy' || difficulty === 'Beginner') return 'success';
  if (difficulty === 'Medium' || difficulty === 'Intermediate') return 'warning';
  if (difficulty === 'Hard' || difficulty === 'Advanced') return 'danger';
  return 'neutral';
}

export function statusBadgeVariant(status) {
  if (status === 'Accepted' || status === 'completed' || status === 'Excellent' || status === 'Good') {
    return 'success';
  }
  if (status === 'in_progress' || status === 'Fair' || status === 'registered') return 'info';
  if (status === 'Wrong Answer' || status === 'Time Limit Exceeded') return 'warning';
  if (status === 'Compilation Error' || status === 'Runtime Error' || status === 'Poor' || status === 'cancelled') {
    return 'danger';
  }
  return 'neutral';
}
