export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderProvenanceBadge(run) {
  if (!run) return '';
  if (run.is_demonstration) {
    const label = run.demonstration_label || 'Demonstration · Public Input';
    return `<span class="badge badge-demo" title="Labeled demonstration record">${escapeHtml(label)}</span>`;
  }
  return `<span class="badge badge-live" title="Executed via live Poli Searcher runtime">Live Run</span>`;
}

export function renderModeBadge(mode) {
  const label = mode === 'simple_search' ? 'Simple Search' : 'Deep Research';
  return `<span class="badge badge-mode">${escapeHtml(label)}</span>`;
}

export function renderStatusBadge(status) {
  const normalized = status || 'unknown';
  const label = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  return `<span class="badge badge-status-${escapeHtml(normalized)}">${escapeHtml(label)}</span>`;
}

export function renderReviewBadge(reviewStatus) {
  const labels = {
    unreviewed: 'Unreviewed',
    needs_review: 'Needs Review',
    verified: 'Verified',
    follow_up: 'Follow-up Needed',
  };
  const key = reviewStatus || 'unreviewed';
  const cls = key === 'unreviewed' ? 'badge-neutral' : `badge-review-${key}`;
  return `<span class="badge ${cls}">${escapeHtml(labels[key] || key)}</span>`;
}

export function formatShortDate(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}
