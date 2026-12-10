async function requestJson(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getCapabilities() {
    return requestJson('/api/system/capabilities');
  },
  getWorkflows() {
    return requestJson('/api/workflows');
  },
  getExamples(mode = '') {
    const q = mode ? `?mode=${encodeURIComponent(mode)}` : '';
    return requestJson(`/api/examples${q}`);
  },
  getHistoricalExamples() {
    return requestJson('/api/historical-examples');
  },
  getHistoricalExample(slug) {
    return requestJson(`/api/historical-examples/${encodeURIComponent(slug)}`);
  },
  previewPayload(params) {
    return requestJson('/api/workflows/poli_searcher/preview', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },
  listRuns(filters = {}) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) {
      if (v !== undefined && v !== null && v !== '') {
        params.set(k, String(v));
      }
    }
    const qs = params.toString();
    return requestJson(`/api/runs${qs ? `?${qs}` : ''}`);
  },
  getRun(id) {
    return requestJson(`/api/runs/${encodeURIComponent(id)}`);
  },
  createRun(payload) {
    return requestJson('/api/runs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateRun(id, patch) {
    return requestJson(`/api/runs/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },
  deleteRun(id) {
    return requestJson(`/api/runs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
  listThreads() {
    return requestJson('/api/threads');
  },
  createThread(body = {}) {
    return requestJson('/api/threads', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  getThread(id) {
    return requestJson(`/api/threads/${encodeURIComponent(id)}`);
  },
  sendThreadMessage(threadId, content, options = {}) {
    return requestJson(`/api/threads/${encodeURIComponent(threadId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, ...options }),
    });
  },
  dispatchInThread(threadId, params) {
    return requestJson(`/api/threads/${encodeURIComponent(threadId)}/dispatch`, {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },
  subscribeToRun(runId, handlers = {}) {
    const source = new EventSource(`/api/runs/${encodeURIComponent(runId)}/events`);
    source.addEventListener('snapshot', (e) => {
      handlers.onSnapshot?.(JSON.parse(e.data));
    });
    source.addEventListener('phase_update', (e) => {
      handlers.onPhaseUpdate?.(JSON.parse(e.data));
    });
    source.addEventListener('completed', (e) => {
      handlers.onCompleted?.(JSON.parse(e.data));
      source.close();
    });
    source.addEventListener('failed', (e) => {
      handlers.onFailed?.(JSON.parse(e.data));
      source.close();
    });
    source.onerror = () => {
      source.close();
    };
    return () => source.close();
  },
};
