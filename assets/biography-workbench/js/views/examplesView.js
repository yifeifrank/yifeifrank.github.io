import { api } from '../api.js';
import {
  escapeHtml,
  renderProvenanceBadge,
  renderModeBadge,
  renderStatusBadge,
  renderReviewBadge,
} from '../components/badges.js';
import { renderPoliSearcherGraph } from '../components/graphDiagram.js';

export async function renderExamplesView(container, ctx) {
  container.innerHTML = `<div class="loading-state">Loading Poli Searcher workflow, historical runs &amp; demonstrations…</div>`;

  const [{ workflows }, { examples }, { historical_examples: historicalExamples }] =
    await Promise.all([
      api.getWorkflows(),
      api.getExamples(),
      api.getHistoricalExamples(),
    ]);

  const poli = workflows.find((w) => w.id === 'poli_searcher') || workflows[0];
  let selectedGraphMode = 'deep_research';
  let exampleFilter = 'archive';

  function countSources(run) {
    return (run.result?.evidence_batches || []).reduce(
      (sum, b) => sum + (b.processed_documents_analysis?.length || 0),
      0
    );
  }

  function stripMarkdownPreview(md) {
    return String(md || '')
      .replace(/^#+\s+.*$/gm, '')
      .replace(/[*`>]/g, '')
      .replace(/(^|\s)_([^_]+)_(?=\s|[.,!?:;)]|$)/g, '$1$2')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function formatCleanExcerpt(text, maxLen = 250) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    if (clean.length <= maxLen && !/[(\[;:,—-]$/.test(clean)) {
      return clean.endsWith('.') ? clean : `${clean}…`;
    }
    const sliced = clean.slice(0, maxLen);
    const trimmed = sliced.replace(/\s+\S*$/, '').replace(/[(\[;:,—-]+$/, '').trim();
    return `${trimmed || sliced.trim()}…`;
  }

  function renderHistoricalCards() {
    return historicalExamples
      .map((item) => {
        const s = item.summary_counts || {};
        const tokenCalls = item.token_totals?.call_count ?? s.token_usage_records ?? 0;
        const batches = s.batch_overviews ?? item.archive_provenance?.counts?.batch_overviews ?? 0;
        return `
          <article class="card example-card example-card--historical" data-historical-slug="${escapeHtml(item.slug)}">
            <div>
              <div class="badge-row">
                <span class="badge badge-archive">${escapeHtml(item.provenance_badge)}</span>
                ${renderModeBadge(item.mode)}
                ${renderStatusBadge(item.status)}
                <span class="badge badge-neutral">Snapshot ${escapeHtml(item.archive_provenance.snapshot)}</span>
              </div>
              <h3 class="example-card-title">
                <a href="/examples/${encodeURIComponent(item.slug)}" data-nav="/examples/${encodeURIComponent(item.slug)}" style="color:inherit;">
                  ${escapeHtml(item.subject_name)}
                </a>
              </h3>
              <div class="example-card-sub">
                ${escapeHtml(item.position)} · ${escapeHtml(item.country)} · ${escapeHtml(item.year)}
              </div>
              <p class="example-excerpt">${escapeHtml(formatCleanExcerpt(item.excerpt))}</p>
            </div>

            <div>
              <div class="example-metrics" aria-label="Archived run summary counts">
                <div class="example-metric">
                  <span class="example-metric-val">${s.occupation_experiences ?? 0}</span>
                  <span class="example-metric-lbl">Career roles</span>
                </div>
                <div class="example-metric">
                  <span class="example-metric-val">${s.education_experiences ?? 0}</span>
                  <span class="example-metric-lbl">Education</span>
                </div>
                <div class="example-metric">
                  <span class="example-metric-val">${s.retrieved_urls ?? 0}</span>
                  <span class="example-metric-lbl">Retrieved URLs</span>
                </div>
                <div class="example-metric">
                  <span class="example-metric-val">${s.search_results ?? 0}</span>
                  <span class="example-metric-lbl">Search results</span>
                </div>
              </div>
              <div class="example-provenance-meta">
                <span>${batches} batches · ${tokenCalls} LLM calls · ${escapeHtml(item.archive_provenance.project)}</span>
                <span class="mono" title="Verified archive SHA-256: ${escapeHtml(item.archive_provenance.sha256)}">
                  SHA-256 ${escapeHtml(item.archive_provenance.sha256.slice(0, 10))}…
                </span>
              </div>
              <div class="card-actions" style="margin-top:0.75rem;">
                <a class="btn btn-primary btn-sm" href="/examples/${encodeURIComponent(item.slug)}" data-nav="/examples/${encodeURIComponent(item.slug)}">
                  Inspect Historical Dossier →
                </a>
                <a class="btn btn-ghost btn-sm" href="/history/${encodeURIComponent(item.slug)}.html">
                  Static sheet ↗
                </a>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderDemonstrationCards() {
    return examples
      .map((ex) => {
        const occCount = ex.result?.codebook?.occupation_experiences?.length ?? 0;
        const eduCount = ex.result?.codebook?.education_experiences?.length ?? 0;
        const srcCount = countSources(ex);
        const excerpt = formatCleanExcerpt(stripMarkdownPreview(ex.result?.markdown_report));

        return `
          <article class="card example-card example-card--demo" data-example-id="${escapeHtml(ex.id)}">
            <div>
              <div class="badge-row">
                ${renderProvenanceBadge(ex)}
                ${renderModeBadge(ex.mode)}
                ${renderReviewBadge(ex.review_status)}
              </div>
              <h3 class="example-card-title">
                <a href="/runs/${encodeURIComponent(ex.id)}" data-nav="/runs/${encodeURIComponent(ex.id)}" style="color:inherit;">
                  ${escapeHtml(ex.subject_name)}
                </a>
              </h3>
              <div class="example-card-sub">
                ${escapeHtml(ex.position || 'Public Figure')}${ex.country ? ` · ${escapeHtml(ex.country)}` : ''}${ex.year ? ` (${escapeHtml(ex.year)})` : ''}
              </div>
              <p class="example-excerpt">${escapeHtml(excerpt)}</p>
            </div>

            <div>
              <div class="example-metrics" aria-label="Demonstration summary counts">
                <div class="example-metric">
                  <span class="example-metric-val">${occCount}</span>
                  <span class="example-metric-lbl">Career roles</span>
                </div>
                <div class="example-metric">
                  <span class="example-metric-val">${eduCount}</span>
                  <span class="example-metric-lbl">Education</span>
                </div>
                <div class="example-metric">
                  <span class="example-metric-val">${srcCount}</span>
                  <span class="example-metric-lbl">Public sources</span>
                </div>
                <div class="example-metric">
                  <span class="example-metric-val">${ex.payload?.autoplan ? 'On' : 'Off'}</span>
                  <span class="example-metric-lbl">Autoplan</span>
                </div>
              </div>
              <div class="card-actions" style="margin-top:0.8rem;">
                <a class="btn btn-primary btn-sm" href="/runs/${encodeURIComponent(ex.id)}" data-nav="/runs/${encodeURIComponent(ex.id)}">
                  Inspect Result Dossier →
                </a>
                <button
                  type="button"
                  class="btn btn-soft btn-sm"
                  data-fork-run="${escapeHtml(ex.id)}"
                >
                  Continue in Chat
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function render() {
    const activeModeMeta =
      poli.modes.find((m) => m.id === selectedGraphMode) || poli.modes[0];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-eyebrow">Supervisor Preview · ${escapeHtml(poli.name)}</div>
          <h1>Explore Research Workflows &amp; Examples</h1>
          <p class="page-lead">
            Inspect how <strong>${escapeHtml(poli.name)}</strong> structures iterative biographical research,
            explore archived historical runs and labeled demonstrations, or call the workflow conversationally and return to saved results anytime.
          </p>
        </div>
        <div class="badge-row">
          <button class="btn btn-primary" id="btn-start-chat">Call Poli Searcher in Chat →</button>
          <a class="btn" href="/runs" data-nav="/runs">Open Results Archive</a>
        </div>
      </div>

      <div class="section-header" style="margin-top:0.6rem;">
        <div>
          <h2>Examples</h2>
          <p class="muted" style="margin:0.15rem 0 0; font-size:0.86rem;">
            ${
              exampleFilter === 'archive'
                ? 'Verified historical outputs from Elite Search with verbatim fields and integrity checksums.'
                : 'Curated public-input demonstrations modeled on Poli Searcher’s Deep Research and Simple Search modes.'
            }
          </p>
        </div>
        <div class="mode-tabs" role="tablist" aria-label="Example collection">
          <button type="button" role="tab" aria-selected="${exampleFilter === 'archive'}" class="mode-tab ${exampleFilter === 'archive' ? 'active' : ''}" data-filter="archive">Historical runs (${historicalExamples.length})</button>
          <button type="button" role="tab" aria-selected="${exampleFilter === 'all'}" class="mode-tab ${exampleFilter === 'all' ? 'active' : ''}" data-filter="all">Demonstrations (${examples.length})</button>
        </div>
      </div>

      <div class="collection-note ${exampleFilter === 'archive' ? 'collection-note--archive' : 'collection-note--demo'}">
        ${
          exampleFilter === 'archive'
            ? `<span><strong>Archived Historical Runs · Elite Search (Grok v6)</strong> — Snapshot <code class="mono">20261107</code>. Every dossier preserves the original narrative report, structured codebook, search specifications, retrieval logs, token history, and SHA-256 hash.</span>`
            : `<span><strong>Labeled Demonstrations</strong> — Public-input demonstration dossiers saved in local SQLite for exploring review states, exports, and conversational follow-ups.</span>`
        }
      </div>

      <section class="examples-grid" aria-label="Examples">
        ${exampleFilter === 'archive' ? renderHistoricalCards() : renderDemonstrationCards()}
      </section>

      <div class="section-header">
        <div>
          <h2>Workflow Overview</h2>
          <p class="muted" style="margin:0.15rem 0 0; font-size:0.86rem;">
            Architecture and modes for the registered research workflow.
          </p>
        </div>
      </div>

      <section class="card card-padded workflow-panel" aria-label="Poli Searcher Workflow Overview">
        <div>
          <div class="badge-row" style="margin-bottom: 0.55rem;">
            <span class="badge badge-mode">Active Workflow</span>
            <span class="badge badge-neutral">MIT License</span>
            <a class="badge badge-neutral" href="${escapeHtml(poli.source_repo)}" target="_blank" rel="noopener noreferrer">
              GitHub: yifeifrank/poli_searcher ↗
            </a>
          </div>
          <h2>${escapeHtml(poli.name)}</h2>
          <p style="margin: 0.45rem 0 0.7rem; color: var(--ink-secondary);">
            ${escapeHtml(poli.tagline)}. Designed for reproducible multi-phase search, chronological gap auditing (age 18–65), and structured codebook extraction from public sources.
          </p>

          <div class="workflow-meta-list">
            <div class="meta-box">
              <div class="meta-label">Graph Engine</div>
              <div class="meta-value">LangGraph (Supervisor ↔ Searcher → Coder)</div>
            </div>
            <div class="meta-box">
              <div class="meta-label">Primary Inputs</div>
              <div class="meta-value">Public figure, role, country, year, optional codebook</div>
            </div>
            <div class="meta-box">
              <div class="meta-label">Outputs Saved Locally</div>
              <div class="meta-value">Narrative report, JSON/CSV codebook, gaps, citations</div>
            </div>
            <div class="meta-box">
              <div class="meta-label">Search Backends</div>
              <div class="meta-value">Google Serper · Exa · Tavily · SearXNG</div>
            </div>
          </div>
        </div>

        <div class="diagram-wrap">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem; flex-wrap:wrap;">
            <span class="meta-label">Execution Graph</span>
            <div class="mode-tabs" role="tablist" aria-label="Execution graph mode">
              <button
                type="button"
                role="tab"
                aria-selected="${selectedGraphMode === 'deep_research'}"
                class="mode-tab ${selectedGraphMode === 'deep_research' ? 'active' : ''}"
                data-graph-mode="deep_research"
              >Deep Research</button>
              <button
                type="button"
                role="tab"
                aria-selected="${selectedGraphMode === 'simple_search'}"
                class="mode-tab ${selectedGraphMode === 'simple_search' ? 'active' : ''}"
                data-graph-mode="simple_search"
              >Simple Search</button>
            </div>
          </div>
          <div id="graph-slot">${renderPoliSearcherGraph(selectedGraphMode)}</div>
          <div class="diagram-caption">
            <strong>${escapeHtml(activeModeMeta.label)}</strong> (<code class="mono">${escapeHtml(activeModeMeta.api_fn)}</code>):
            ${escapeHtml(activeModeMeta.description)}
          </div>
        </div>
      </section>
    `;

    container.querySelector('#btn-start-chat')?.addEventListener('click', () => {
      ctx.navigate('/chat');
    });

    container.querySelectorAll('[data-graph-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedGraphMode = btn.getAttribute('data-graph-mode');
        render();
      });
    });

    container.querySelectorAll('[data-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        exampleFilter = btn.getAttribute('data-filter');
        render();
      });
    });

    container.querySelectorAll('[data-fork-run]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const runId = btn.getAttribute('data-fork-run');
        btn.disabled = true;
        try {
          const { thread } = await api.createThread({ anchorRunId: runId });
          ctx.toast('Opened conversation anchored to demonstration run.');
          ctx.navigate(`/chat/${encodeURIComponent(thread.id)}`);
        } catch (err) {
          ctx.toast(err.message);
          btn.disabled = false;
        }
      });
    });
  }

  render();
}
