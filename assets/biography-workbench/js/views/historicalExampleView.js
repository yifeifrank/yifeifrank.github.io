import { api } from '../api.js';
import {
  escapeHtml,
  renderModeBadge,
  renderStatusBadge,
} from '../components/badges.js';
import { renderMarkdown } from '../components/markdown.js';

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString();
}

function formatCompactTokens(n) {
  const num = Number(n || 0);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}k`;
  return String(num);
}

function extractHost(rawUrl) {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function renderCellValue(val, fallback = 'NA') {
  const str = String(val ?? '').trim();
  if (!str || str === 'NA') {
    return `<span class="na-muted">${escapeHtml(str || fallback)}</span>`;
  }
  return escapeHtml(str);
}

function orgTypeBadgeClass(type) {
  const key = String(type || '').toLowerCase();
  if (key.includes('federal') || key.includes('national') || key.includes('central')) return 'badge-org-federal';
  if (key.includes('state') || key.includes('local') || key.includes('municipal')) return 'badge-org-state';
  if (key.includes('political') || key.includes('party') || key.includes('campaign')) return 'badge-org-political';
  if (key.includes('ngo') || key.includes('non-profit') || key.includes('nonprofit') || key.includes('advocacy')) return 'badge-org-ngo';
  if (key.includes('private') || key.includes('corporate') || key.includes('law') || key.includes('consult')) return 'badge-org-private';
  if (key.includes('academic') || key.includes('university') || key.includes('education')) return 'badge-org-academic';
  if (key.includes('unemployed') || key.includes('interim')) return 'badge-org-unemployed';
  return 'badge-neutral';
}

function agentBadgeClass(agent) {
  const key = String(agent || '').toLowerCase();
  if (key.includes('supervisor')) return 'badge-agent-supervisor';
  if (key.includes('searcher')) return 'badge-agent-searcher';
  if (key.includes('coder')) return 'badge-agent-coder';
  return 'badge-neutral';
}

/**
 * Splits dense single-line Grok v6 narrative syntheses into visual reading sections
 * on recorded headings without modifying or omitting a single character of the archived text.
 */
function segmentDenseNarrative(text) {
  const raw = String(text || '').trim();
  if (!raw || raw.includes('\n')) return null;

  const markers = [
    { label: 'Education', regex: /\bEducation:\s*/ },
    { label: 'Family & Relatives', regex: /\bFamily:\s*/ },
    { label: 'Career Timeline', regex: /\bCareer(?:\s+timeline)?(?:\s*\([^)]*\))?:\s*/i },
  ];

  const hits = [];
  for (const m of markers) {
    const match = m.regex.exec(raw);
    if (match && match.index > 0) {
      hits.push({ label: m.label, index: match.index });
    }
  }

  if (hits.length < 2) return null;
  hits.sort((a, b) => a.index - b.index);

  const segments = [];
  segments.push({
    label: 'Biographical Overview',
    text: raw.slice(0, hits[0].index).trim(),
  });

  for (let i = 0; i < hits.length; i += 1) {
    const start = hits[i].index;
    const end = i + 1 < hits.length ? hits[i + 1].index : raw.length;
    segments.push({
      label: hits[i].label,
      text: raw.slice(start, end).trim(),
    });
  }

  return segments;
}

function parseGapItems(gapsText) {
  const lines = String(gapsText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;

  const parsed = lines.map((line) => {
    const match = line.match(/^[-*]\s*\[(\d+)\]\s*(.+)$/);
    if (match) {
      return { priority: match[1], text: match[2] };
    }
    const bullet = line.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      return { priority: null, text: bullet[1] };
    }
    return null;
  });

  return parsed.every(Boolean) ? parsed : null;
}

export async function renderHistoricalExampleView(container, ctx, slug) {
  container.innerHTML = `<div class="loading-state">Loading archived historical dossier…</div>`;

  let item;
  let allHistorical = [];
  try {
    const [detailRes, listRes] = await Promise.all([
      api.getHistoricalExample(slug),
      api.getHistoricalExamples(),
    ]);
    item = detailRes.historical_example;
    allHistorical = listRes.historical_examples || [];
  } catch (err) {
    container.innerHTML = `
      <div class="card card-padded empty-state">
        <h2>Historical Example Not Found</h2>
        <p>${escapeHtml(err.message)}</p>
        <a class="btn btn-primary" href="/examples" data-nav="/examples">Return to Examples</a>
      </div>
    `;
    return;
  }

  document.title = `${item.subject_name} (${item.year}) · Historical Dossier · Research Workflow Workbench`;

  let activeTab = 'narrative';
  let showVerbatimNarrative = false;
  let showRawCodebookJson = false;
  let searchResultsFilter = '';
  let showAllSearchResults = false;

  const prov = item.archive_provenance;
  const counts = prov.counts;
  const result = item.result;
  const totals = item.token_totals || {};
  const cbSummary = result.codebook || {};
  const codebookTotalEntries =
    (cbSummary.occupation_experiences || []).length +
    (cbSummary.education_experiences || []).length +
    (cbSummary.party_experiences || []).length;

  const copyText = (text, msg) =>
    typeof ctx.copyText === 'function'
      ? ctx.copyText(text, msg)
      : navigator.clipboard?.writeText(text).then(() => ctx.toast(msg));

  function renderNarrativeTab() {
    const cb = result.codebook || {};
    const segments = segmentDenseNarrative(result.markdown_report);
    const gapItems = parseGapItems(result.search_gaps);

    let reportHtml = `<p class="muted">No markdown_report recorded in this archive.</p>`;
    if (result.markdown_report) {
      if (segments && !showVerbatimNarrative) {
        reportHtml = `
          <div class="narrative-reading-card">
            <div class="narrative-segments">
              ${segments
                .map(
                  (seg) => `
                  <div class="narrative-segment">
                    <div class="narrative-segment-label">${escapeHtml(seg.label)}</div>
                    <p class="narrative-segment-body">${escapeHtml(seg.text)}</p>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        `;
      } else if (showVerbatimNarrative) {
        reportHtml = `
          <div class="narrative-reading-card">
            <p class="narrative-verbatim-block">${escapeHtml(result.markdown_report)}</p>
          </div>
        `;
      } else {
        reportHtml = `<div class="narrative-reading-card">${renderMarkdown(result.markdown_report)}</div>`;
      }
    }

    return `
      <div class="panel-head-row">
        <div>
          <span class="meta-label">Recorded Narrative Report (<code class="mono">markdown_report</code>)</span>
          ${
            segments
              ? `<div class="muted" style="font-size:0.78rem; margin-top:0.12rem;">${
                  showVerbatimNarrative
                    ? 'Showing exact unsplit single-block archive string.'
                    : 'Segmented visually on recorded section markers; every archived word is verbatim.'
                }</div>`
              : ''
          }
        </div>
        <div class="badge-row">
          ${
            segments
              ? `<button type="button" class="btn btn-sm" id="btn-toggle-verbatim">
                  ${showVerbatimNarrative ? 'Structured Reading View' : 'Verbatim Single Block'}
                </button>`
              : ''
          }
          <button type="button" class="btn btn-sm" id="btn-copy-narrative">Copy Report</button>
        </div>
      </div>

      ${reportHtml}

      ${
        result.search_gaps
          ? `
          <div style="margin-top:1.5rem;">
            <div class="panel-head-row" style="margin-bottom:0.55rem;">
              <h3>Remaining Research Gaps (<code class="mono">search_gaps</code>)</h3>
              <span class="muted" style="font-size:0.78rem;">Recorded open items at run completion</span>
            </div>
            ${
              gapItems
                ? `
                <div class="gap-list">
                  ${gapItems
                    .map(
                      (g) => `
                      <div class="gap-item">
                        ${g.priority ? `<span class="gap-priority" title="Recorded priority level ${escapeHtml(g.priority)}">P${escapeHtml(g.priority)}</span>` : ''}
                        <span>${escapeHtml(g.text)}</span>
                      </div>
                    `
                    )
                    .join('')}
                </div>
              `
                : `<div class="gap-box">${escapeHtml(result.search_gaps)}</div>`
            }
          </div>
        `
          : ''
      }

      <div style="margin-top:1.55rem;">
        <h3 style="margin-bottom:0.65rem;">Recorded Archive Metadata &amp; Assessment</h3>
        <div class="workflow-meta-list" style="margin-top:0;">
          <div class="meta-box">
            <div class="meta-label">Agent Assessment</div>
            <div class="meta-value">${
              result.agent_assessment
                ? escapeHtml(JSON.stringify(result.agent_assessment))
                : '<span class="na-muted">Not recorded (null in Grok v6 archive)</span>'
            }</div>
          </div>
          <div class="meta-box">
            <div class="meta-label">Official Reference</div>
            <div class="meta-value">${escapeHtml(item.position)} · ${escapeHtml(item.year)} · ${escapeHtml(item.country)} (${escapeHtml(item.country_code)})</div>
          </div>
          <div class="meta-box">
            <div class="meta-label">Codebook Entries Recorded</div>
            <div class="meta-value">${(cb.occupation_experiences || []).length} career · ${(cb.education_experiences || []).length} education · ${(cb.party_experiences || []).length} party · ${(cb.relatives || []).length} relatives</div>
          </div>
          <div class="meta-box">
            <div class="meta-label">Recorded Token Log (${totals.call_count || 0} calls)</div>
            <div class="meta-value mono" style="font-size:0.83rem;">${formatNumber(totals.total_tokens)} total (${formatNumber(totals.input_tokens)} in / ${formatNumber(totals.output_tokens)} out / ${formatNumber(totals.reasoning_tokens)} reasoning)</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderCodebookTab() {
    const cb = result.codebook;
    if (!cb) {
      return `<div class="empty-state">No structured codebook recorded in this archived run.</div>`;
    }

    const eduRows = cb.education_experiences || [];
    const occRows = cb.occupation_experiences || [];
    const partyRows = cb.party_experiences || [];
    const relRows = cb.relatives || [];

    const extraArchiveKeys = [
      ['姓名', cb['姓名']],
      ['researched_occupation', cb.researched_occupation],
      ['researched_year', cb.researched_year],
      ['政治活动国家', cb['政治活动国家']],
      ['source_country_code', cb.source_country_code],
      ['source_country_name', cb.source_country_name],
    ].filter(([, v]) => v !== undefined && v !== null && v !== '');

    return `
      <div class="panel-head-row" style="margin-bottom:1rem;">
        <div>
          <h3>Consolidated Biographical Codebook</h3>
          <span class="muted" style="font-size:0.82rem;">Reproduced verbatim from <code class="mono">structured_output.codebook_results</code> in the archived Grok v6 output</span>
        </div>
        <div class="badge-row">
          <button type="button" class="btn btn-sm" id="btn-toggle-raw-json">
            ${showRawCodebookJson ? 'Show Visual Tables' : 'View Raw JSON'}
          </button>
          <button type="button" class="btn btn-sm" id="btn-copy-codebook">Copy JSON</button>
        </div>
      </div>

      ${
        showRawCodebookJson
          ? `<pre class="code-block">${escapeHtml(JSON.stringify(cb, null, 2))}</pre>`
          : `
          <div class="profile-grid">
            <div class="meta-box"><div class="meta-label">Full Name</div><div class="meta-value">${renderCellValue(cb.full_name)}</div></div>
            <div class="meta-box"><div class="meta-label">Birth Date</div><div class="meta-value mono">${renderCellValue(cb.birth_date)}</div></div>
            <div class="meta-box"><div class="meta-label">Place of Birth</div><div class="meta-value">${renderCellValue(cb.place_of_birth)}</div></div>
            <div class="meta-box"><div class="meta-label">Gender</div><div class="meta-value">${renderCellValue(cb.gender)}</div></div>
            <div class="meta-box"><div class="meta-label">Highest Education</div><div class="meta-value">${renderCellValue(cb.education_attainment)}</div></div>
            <div class="meta-box"><div class="meta-label">Retired / Deceased</div><div class="meta-value">Retired: ${renderCellValue(cb.retired)} · Deceased: ${renderCellValue(cb.deceased)}${cb.death_date && cb.death_date !== 'Not deceased' && cb.death_date !== 'NA' ? ` (${escapeHtml(cb.death_date)})` : ''}</div></div>
          </div>

          <h4 style="margin:1.2rem 0 0.55rem;">Occupation &amp; Career Timeline (${occRows.length})</h4>
          ${
            occRows.length === 0
              ? `<p class="muted">No occupation records populated.</p>`
              : `
              <div class="runs-table-wrap card-subtle">
                <table class="data-table">
                  <thead>
                    <tr><th>Time Range</th><th>Position</th><th>Organization</th><th>Type</th><th>Concurrent</th><th>Notes</th></tr>
                  </thead>
                  <tbody>
                    ${occRows
                      .map((o) => {
                        const isConcurrent = String(o.concurrent || '').toLowerCase() === 'yes';
                        return `
                        <tr>
                          <td class="mono" style="white-space:nowrap; font-size:0.81rem;">${escapeHtml(o.time_range)}</td>
                          <td><strong>${escapeHtml(o.position_title)}</strong></td>
                          <td>${renderCellValue(o.organization_name)}</td>
                          <td><span class="badge ${orgTypeBadgeClass(o.organization_type)}">${escapeHtml(o.organization_type || 'Other')}</span></td>
                          <td>${
                            isConcurrent
                              ? `<span class="badge badge-mode">Yes</span>`
                              : `<span class="muted">${escapeHtml(o.concurrent || 'No')}</span>`
                          }</td>
                          <td class="muted" style="font-size:0.83rem;">${escapeHtml(o.notes || '')}</td>
                        </tr>
                      `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
            `
          }

          <h4 style="margin:1.35rem 0 0.55rem;">Education Timeline (${eduRows.length})</h4>
          ${
            eduRows.length === 0
              ? `<p class="muted">No education records populated.</p>`
              : `
              <div class="runs-table-wrap card-subtle">
                <table class="data-table">
                  <thead>
                    <tr><th>Time Range</th><th>Institution</th><th>Level</th><th>Field / Major</th><th>Status</th><th>Notes</th></tr>
                  </thead>
                  <tbody>
                    ${eduRows
                      .map(
                        (e) => `
                        <tr>
                          <td class="mono" style="white-space:nowrap; font-size:0.81rem;">${escapeHtml(e.time_range)}</td>
                          <td><strong>${escapeHtml(e.organization_name)}</strong></td>
                          <td><span class="badge badge-org-academic">${escapeHtml(e.education_level)}</span></td>
                          <td>${renderCellValue(e.major_or_field)}</td>
                          <td>${escapeHtml(e.enrollment_status || '')}</td>
                          <td class="muted" style="font-size:0.83rem;">${escapeHtml(e.notes || '')}</td>
                        </tr>
                      `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            `
          }

          ${
            partyRows.length > 0
              ? `
              <h4 style="margin:1.35rem 0 0.55rem;">Party Affiliations (${partyRows.length})</h4>
              <div class="runs-table-wrap card-subtle">
                <table class="data-table">
                  <thead>
                    <tr><th>Time Range</th><th>Party</th><th>Position Title</th><th>Notes</th></tr>
                  </thead>
                  <tbody>
                    ${partyRows
                      .map(
                        (p) => `
                        <tr>
                          <td class="mono" style="white-space:nowrap; font-size:0.81rem;">${escapeHtml(p.time_range)}</td>
                          <td><strong>${escapeHtml(p.party_name)}</strong></td>
                          <td>${escapeHtml(p.position_title)}</td>
                          <td class="muted" style="font-size:0.83rem;">${escapeHtml(p.notes || '')}</td>
                        </tr>
                      `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            `
              : ''
          }

          ${
            relRows.length > 0
              ? `
              <h4 style="margin:1.35rem 0 0.55rem;">Recorded Relatives (${relRows.length})</h4>
              <div class="relatives-grid">
                ${relRows
                  .map(
                    (rel) => `
                    <div class="relative-chip">
                      <span class="relative-role">${escapeHtml(rel.relation)}</span>
                      <span class="relative-name">${renderCellValue(rel.full_name)}</span>
                    </div>
                  `
                  )
                  .join('')}
              </div>
            `
              : ''
          }

          ${
            extraArchiveKeys.length > 0
              ? `
              <h4 style="margin:1.35rem 0 0.55rem;">Additional Archive Codebook Fields</h4>
              <div class="profile-grid" style="margin-bottom:0;">
                ${extraArchiveKeys
                  .map(
                    ([k, v]) => `
                    <div class="meta-box">
                      <div class="meta-label mono">${escapeHtml(k)}</div>
                      <div class="meta-value">${escapeHtml(v)}</div>
                    </div>
                  `
                  )
                  .join('')}
              </div>
            `
              : ''
          }
        `
      }
    `;
  }

  function renderTraceTab() {
    const batches = result.search_agent_batch_overviews || [];
    const searchHistory = result.search_history || [];
    const tokenHistory = result.token_usage_history || [];
    const maxCallTokens = Math.max(
      1,
      ...tokenHistory.map((e) => Number(e?.usage?.total_tokens || 0))
    );

    return `
      <h3>Supervisor → Searcher Batch Rounds (${batches.length})</h3>
      <p class="muted" style="margin:0.2rem 0 0.9rem; font-size:0.85rem;">
        Actual instructions and batch overviews recorded in <code class="mono">search_agent_batch_overviews</code>.
      </p>
      <div class="trace-timeline">
        ${batches
          .map((b, idx) => {
            const intent = b.search_intent_summary || {};
            return `
              <div class="trace-batch-card">
                <div class="badge-row" style="margin-bottom:0.5rem;">
                  <span class="badge badge-mode">Batch ${idx + 1}</span>
                  <span class="badge badge-neutral">${(b.detailed_analysis || []).length} analyzed documents</span>
                  ${
                    (intent.search_languages || []).length
                      ? `<span class="badge badge-neutral">Lang: ${escapeHtml(intent.search_languages.join(', '))}</span>`
                      : ''
                  }
                </div>
                <div style="font-size:0.86rem; margin-bottom:0.6rem;">
                  <strong>Supervisor Task Instruction</strong>
                  <div class="muted" style="margin-top:0.22rem; line-height:1.55;">${escapeHtml(b.supervisor_task_instruction || '')}</div>
                </div>
                ${
                  (intent.good_any_of || []).length > 0
                    ? `
                    <div style="font-size:0.82rem; margin-bottom:0.55rem;">
                      <span class="meta-label">Recorded Search Intent Terms (<code class="mono">good_any_of</code>)</span>
                      <div class="badge-row" style="margin-top:0.32rem;">
                        ${intent.good_any_of.map((t) => `<span class="term-pill term-pill-any">${escapeHtml(t)}</span>`).join('')}
                      </div>
                    </div>
                  `
                    : ''
                }
                <details class="trace-details">
                  <summary>
                    Inspect Batch ${idx + 1} Availability Summary (${formatNumber((b.availability_summary || '').length)} chars)
                  </summary>
                  <div class="trace-details-body">
                    ${renderMarkdown(b.availability_summary || '')}
                  </div>
                </details>
              </div>
            `;
          })
          .join('')}
      </div>

      <h3 style="margin:1.5rem 0 0.45rem;">Recorded Search Specifications (${searchHistory.length})</h3>
      <p class="muted" style="margin:0 0 0.75rem; font-size:0.85rem;">
        Exact boolean query specs logged in <code class="mono">search_history</code>.
      </p>
      <div class="query-spec-grid">
        ${searchHistory
          .map(
            (spec, idx) => `
            <div class="query-spec-card">
              <div class="badge-row" style="margin-bottom:0.35rem;">
                <span class="badge badge-mode">Query Spec ${idx + 1}</span>
                <span class="badge badge-neutral">Language: ${escapeHtml(spec.language || 'auto')}</span>
              </div>
              <div class="term-row">
                <span class="term-group-label">Required (AND)</span>
                <div class="badge-row">
                  ${(spec.must_include || [])
                    .map((t) => `<span class="term-pill term-pill-req">${escapeHtml(t)}</span>`)
                    .join('') || '<span class="muted">—</span>'}
                </div>
              </div>
              <div class="term-row">
                <span class="term-group-label">Any of (OR)</span>
                <div class="badge-row">
                  ${(spec.any_of || [])
                    .map((t) => `<span class="term-pill term-pill-any">${escapeHtml(t)}</span>`)
                    .join('') || '<span class="muted">—</span>'}
                </div>
              </div>
            </div>
          `
          )
          .join('')}
      </div>

      <h3 style="margin:1.55rem 0 0.45rem;">Recorded Agent Call &amp; Token Log (${tokenHistory.length} entries)</h3>
      <p class="muted" style="margin:0 0 0.75rem; font-size:0.85rem;">
        Reproduced as recorded in <code class="mono">token_usage_history</code>.
      </p>
      <div class="token-summary-strip">
        <div class="meta-box">
          <div class="meta-label">Total Tokens</div>
          <div class="meta-value mono">${formatNumber(totals.total_tokens)}</div>
        </div>
        <div class="meta-box">
          <div class="meta-label">Input Tokens</div>
          <div class="meta-value mono">${formatNumber(totals.input_tokens)}</div>
        </div>
        <div class="meta-box">
          <div class="meta-label">Output Tokens</div>
          <div class="meta-value mono">${formatNumber(totals.output_tokens)}</div>
        </div>
        <div class="meta-box">
          <div class="meta-label">Reasoning Tokens</div>
          <div class="meta-value mono">${formatNumber(totals.reasoning_tokens)}</div>
        </div>
      </div>

      <div class="runs-table-wrap card-subtle">
        <table class="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Agent</th>
              <th>Tool Calls</th>
              <th class="num-col">Input</th>
              <th class="num-col">Output</th>
              <th class="num-col">Reasoning</th>
              <th class="num-col">Total</th>
            </tr>
          </thead>
          <tbody>
            ${tokenHistory
              .map((entry, idx) => {
                const u = entry.usage || {};
                const tools = entry.tool_calls || [];
                const total = Number(u.total_tokens || 0);
                const pct = Math.max(2, Math.round((total / maxCallTokens) * 100));
                return `
                  <tr>
                    <td class="mono muted">${idx + 1}</td>
                    <td><span class="badge ${agentBadgeClass(entry.agent)}">${escapeHtml(entry.agent || '—')}</span></td>
                    <td class="mono" style="font-size:0.78rem;">${tools.length ? escapeHtml(tools.join(', ')) : '<span class="muted">—</span>'}</td>
                    <td class="mono num-col">${formatNumber(u.input_tokens)}</td>
                    <td class="mono num-col">${formatNumber(u.output_tokens)}</td>
                    <td class="mono num-col">${formatNumber(u.output_token_details?.reasoning)}</td>
                    <td class="mono num-col">
                      <span class="token-bar-wrap">
                        <span class="token-bar-track" aria-hidden="true"><span class="token-bar-fill" style="width:${pct}%;"></span></span>
                        <strong>${formatNumber(total)}</strong>
                      </span>
                    </td>
                  </tr>
                `;
              })
              .join('')}
            <tr style="background:var(--surface-tint); font-weight:600;">
              <td colspan="3">Recorded Log Sum (${totals.call_count} entries)</td>
              <td class="mono num-col">${formatNumber(totals.input_tokens)}</td>
              <td class="mono num-col">${formatNumber(totals.output_tokens)}</td>
              <td class="mono num-col">${formatNumber(totals.reasoning_tokens)}</td>
              <td class="mono num-col">${formatNumber(totals.total_tokens)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  function renderSearchResultsRegionHtml() {
    const searchResults = result.search_results || [];
    const q = searchResultsFilter.trim().toLowerCase();
    const filteredResults = q
      ? searchResults.filter(
          (r) =>
            String(r.title || '').toLowerCase().includes(q) ||
            String(r.url || '').toLowerCase().includes(q) ||
            String(r.snippet || '').toLowerCase().includes(q)
        )
      : searchResults;
    const visibleResults = showAllSearchResults ? filteredResults : filteredResults.slice(0, 15);

    return `
      <div class="muted" style="font-size:0.81rem; margin-bottom:0.55rem;">
        Showing <strong>${visibleResults.length}</strong> of <strong>${filteredResults.length}</strong>${
          q ? ` matching results (${searchResults.length} total recorded)` : ' recorded search results'
        }
      </div>
      <div class="runs-table-wrap card-subtle">
        <table class="data-table">
          <thead>
            <tr><th>#</th><th>Title &amp; Source</th><th>Snippet</th></tr>
          </thead>
          <tbody>
            ${
              visibleResults.length === 0
                ? `<tr><td colspan="3" class="muted" style="text-align:center; padding:1.5rem;">No recorded search results match your filter.</td></tr>`
                : visibleResults
                    .map((sr, idx) => {
                      const host = extractHost(sr.url);
                      return `
                      <tr>
                        <td class="mono muted">${idx + 1}</td>
                        <td style="min-width:230px;">
                          <div>
                            <a href="${escapeHtml(sr.url)}" target="_blank" rel="noopener noreferrer" style="font-weight:600;">
                              ${escapeHtml(sr.title || sr.url)} ↗
                            </a>
                          </div>
                          ${host ? `<div style="margin-top:0.2rem;"><span class="host-pill">${escapeHtml(host)}</span></div>` : ''}
                          <div class="mono muted" style="font-size:0.72rem; margin-top:0.18rem; word-break:break-all;">${escapeHtml(sr.url)}</div>
                        </td>
                        <td class="muted" style="font-size:0.82rem; line-height:1.5;">${escapeHtml(sr.snippet || '')}</td>
                      </tr>
                    `;
                    })
                    .join('')
            }
          </tbody>
        </table>
      </div>
      ${
        filteredResults.length > 15
          ? `
          <div style="margin-top:0.75rem; display:flex; align-items:center; gap:0.5rem;">
            <button type="button" class="btn btn-sm" id="btn-toggle-all-sr">
              ${showAllSearchResults ? 'Show first 15 results' : `Show all ${filteredResults.length} recorded search results`}
            </button>
          </div>
        `
          : ''
      }
    `;
  }

  function renderEvidenceTab() {
    const batches = result.search_agent_batch_overviews || [];
    const retrievedUrls = result.retrieved_urls || [];
    const searchResults = result.search_results || [];

    return `
      <nav class="evidence-jump-bar" aria-label="Evidence sections">
        <span class="meta-label" style="margin-right:0.25rem;">Jump to</span>
        <a class="evidence-jump-link" href="#ev-analyzed">Analyzed Documents <span class="mono">(${counts.detailed_analyses})</span></a>
        <a class="evidence-jump-link" href="#ev-retrieved">Retrieved URLs <span class="mono">(${retrievedUrls.length})</span></a>
        <a class="evidence-jump-link" href="#ev-search-results">Search Results <span class="mono">(${searchResults.length})</span></a>
      </nav>

      <h3 id="ev-analyzed">Analyzed Documents by Batch (${counts.detailed_analyses} analyses across ${batches.length} batches)</h3>
      <p class="muted" style="margin:0.2rem 0 0.85rem; font-size:0.85rem;">
        Document-level summaries and chunk labels from <code class="mono">search_agent_batch_overviews[*].detailed_analysis</code>.
      </p>

      ${batches
        .map(
          (b, bIdx) => `
          <div style="margin-bottom:1.35rem;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.35rem;">
              <h4>Batch ${bIdx + 1} · ${(b.detailed_analysis || []).length} analyzed documents</h4>
            </div>
            ${(b.detailed_analysis || [])
              .map((doc) => {
                const host = extractHost(doc.url);
                return `
                <div class="evidence-doc">
                  <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:0.6rem; flex-wrap:wrap;">
                    <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
                      <a href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer" style="font-weight:600;">
                        ${escapeHtml(doc.title || doc.url)} ↗
                      </a>
                      ${host ? `<span class="host-pill">${escapeHtml(host)}</span>` : ''}
                    </div>
                    <div class="badge-row">
                      ${(doc.relevant_chunk_labels || [])
                        .map((lbl) => `<span class="badge badge-neutral mono">${escapeHtml(lbl)}</span>`)
                        .join('')}
                      ${
                        doc.relevant_paragraphs_char_count
                          ? `<span class="badge badge-neutral">${formatNumber(doc.relevant_paragraphs_char_count)} archived chars</span>`
                          : ''
                      }
                    </div>
                  </div>
                  <div class="mono muted" style="font-size:0.74rem; margin-top:0.2rem; word-break:break-all;">${escapeHtml(doc.url)}</div>
                  ${doc.task_summary ? `<p style="margin:0.5rem 0 0; font-size:0.86rem; line-height:1.55;">${escapeHtml(doc.task_summary)}</p>` : ''}
                </div>
              `;
              })
              .join('')}
          </div>
        `
        )
        .join('')}

      <h3 id="ev-retrieved" style="margin:1.55rem 0 0.45rem;">Retrieved URLs Log (${retrievedUrls.length} entries)</h3>
      <p class="muted" style="margin:0 0 0.7rem; font-size:0.85rem;">
        Complete retrieval log from <code class="mono">retrieved_urls</code> with recorded chunk counts.
      </p>
      <div class="runs-table-wrap card-subtle" style="margin-bottom:1.6rem;">
        <table class="data-table">
          <thead>
            <tr><th>#</th><th>Retrieved URL</th><th class="num-col">Chunks</th><th>Chunk Labels</th></tr>
          </thead>
          <tbody>
            ${retrievedUrls
              .map((u, idx) => {
                const host = extractHost(u.url);
                return `
                <tr>
                  <td class="mono muted">${idx + 1}</td>
                  <td style="word-break:break-all;">
                    ${host ? `<div style="margin-bottom:0.18rem;"><span class="host-pill">${escapeHtml(host)}</span></div>` : ''}
                    <a href="${escapeHtml(u.url)}" target="_blank" rel="noopener noreferrer" style="font-size:0.83rem;">${escapeHtml(u.url)} ↗</a>
                  </td>
                  <td class="mono num-col">${u.metadata?.total_chunks ?? '—'}</td>
                  <td class="mono muted" style="font-size:0.75rem;">${escapeHtml((u.metadata?.chunk_labels || []).join(', ') || '—')}</td>
                </tr>
              `;
              })
              .join('')}
          </tbody>
        </table>
      </div>

      <div id="ev-search-results" class="panel-head-row" style="margin:1.4rem 0 0.65rem;">
        <div>
          <h3>Recorded Search Results (${searchResults.length} entries)</h3>
          <span class="muted" style="font-size:0.82rem;">All URLs and snippets returned to the Searcher in <code class="mono">search_results</code></span>
        </div>
        <div class="search-filter-controls">
          <input
            type="search"
            id="evidence-search-filter"
            class="sub-search-input"
            value="${escapeHtml(searchResultsFilter)}"
            placeholder="Filter by title, domain, or snippet…"
            aria-label="Filter recorded search results"
          />
          <button
            type="button"
            class="btn btn-sm ${searchResultsFilter ? '' : 'hidden'}"
            id="btn-clear-sr-filter"
            style="${searchResultsFilter ? '' : 'display:none;'}"
          >Clear</button>
        </div>
      </div>

      <div id="search-results-region">
        ${renderSearchResultsRegionHtml()}
      </div>
    `;
  }

  function renderPayloadTab() {
    const recordedMetadata = {
      official_id_processed: item.official_id_processed,
      thread_id: item.thread_id,
      official_name: item.subject_name,
      official_position: item.position,
      official_year: item.year,
      source_country_code: item.country_code,
      source_country_name: item.country,
      status: item.status,
      archive_provenance: prov,
    };

    const metadataJson = JSON.stringify(recordedMetadata, null, 2);
    const searchHistoryJson = JSON.stringify(result.search_history || [], null, 2);
    const supervisorInstructions = (result.search_agent_batch_overviews || [])
      .map((b, i) => `[Batch ${i + 1}]\n${b.supervisor_task_instruction || ''}`)
      .join('\n\n');

    return `
      <div class="code-card">
        <div class="code-card-head">
          <div>
            <strong>Archive Provenance &amp; Recorded Input Metadata</strong>
            <span style="opacity:0.75; margin-left:0.4rem;">SHA-256 integrity reference &amp; identifiers</span>
          </div>
          <button type="button" class="btn btn-sm" id="btn-copy-metadata">Copy JSON</button>
        </div>
        <pre class="code-block">${escapeHtml(metadataJson)}</pre>
      </div>

      <div class="code-card">
        <div class="code-card-head">
          <div>
            <strong>Recorded Search Specifications</strong>
            <span class="mono" style="opacity:0.75; margin-left:0.4rem;">search_history</span>
          </div>
          <button type="button" class="btn btn-sm" id="btn-copy-search-history">Copy JSON</button>
        </div>
        <pre class="code-block">${escapeHtml(searchHistoryJson)}</pre>
      </div>

      <div class="code-card">
        <div class="code-card-head">
          <div>
            <strong>Recorded Supervisor Instructions</strong>
            <span class="mono" style="opacity:0.75; margin-left:0.4rem;">search_agent_batch_overviews</span>
          </div>
          <button type="button" class="btn btn-sm" id="btn-copy-instructions">Copy Text</button>
        </div>
        <pre class="code-block">${escapeHtml(supervisorInstructions)}</pre>
      </div>

      <div class="code-card">
        <div class="code-card-head">
          <div>
            <strong>Reconstructed Poli Searcher CLI Equivalent</strong>
            <span style="opacity:0.75; margin-left:0.4rem;">Reconstructed for re-running on current poli-searcher (not stored in Grok v6 JSON)</span>
          </div>
          <button type="button" class="btn btn-sm" id="btn-copy-cli">Copy CLI Command</button>
        </div>
        <pre class="code-block">${escapeHtml(item.reconstructed_cli_command || '')}</pre>
      </div>
    `;
  }

  function bindSearchResultsRegion() {
    container.querySelector('#btn-toggle-all-sr')?.addEventListener('click', () => {
      showAllSearchResults = !showAllSearchResults;
      updateSearchResultsRegion();
    });
  }

  function updateSearchResultsRegion() {
    const region = container.querySelector('#search-results-region');
    if (region) {
      region.innerHTML = renderSearchResultsRegionHtml();
      bindSearchResultsRegion();
    }
    const clearBtn = container.querySelector('#btn-clear-sr-filter');
    if (clearBtn) {
      clearBtn.style.display = searchResultsFilter ? '' : 'none';
    }
  }

  function render() {
    let tabBody = '';
    if (activeTab === 'narrative') tabBody = renderNarrativeTab();
    else if (activeTab === 'codebook') tabBody = renderCodebookTab();
    else if (activeTab === 'trace') tabBody = renderTraceTab();
    else if (activeTab === 'evidence') tabBody = renderEvidenceTab();
    else if (activeTab === 'payload') tabBody = renderPayloadTab();

    const caseSwitcherHtml =
      allHistorical.length > 1
        ? `
          <div class="case-switcher" aria-label="Archived historical cases">
            ${allHistorical
              .map(
                (h) => `
                <a
                  href="/examples/${encodeURIComponent(h.slug)}"
                  data-nav="/examples/${encodeURIComponent(h.slug)}"
                  class="case-pill ${h.slug === item.slug ? 'active' : ''}"
                  ${h.slug === item.slug ? 'aria-current="page"' : ''}
                >${escapeHtml(h.subject_name)} (${escapeHtml(h.year)})</a>
              `
              )
              .join('')}
          </div>
        `
        : '';

    container.innerHTML = `
      <div class="dossier-nav-bar">
        <a href="/examples" data-nav="/examples" class="dossier-back-link">← Back to Examples</a>
        ${caseSwitcherHtml}
      </div>

      <div class="provenance-banner archive">
        <div>
          <strong>ARCHIVED HISTORICAL RUN · ${escapeHtml(prov.project.toUpperCase())} · ${escapeHtml(prov.run_series.toUpperCase())} · SNAPSHOT ${escapeHtml(prov.snapshot)}</strong>
          <span>${escapeHtml(item.provenance_note)}</span>
        </div>
        <button type="button" class="sha-pill-btn" id="btn-copy-sha-banner" title="Click to copy full SHA-256: ${escapeHtml(prov.sha256)}">
          SHA-256 ${escapeHtml(prov.sha256.slice(0, 12))}…
        </button>
      </div>

      <div class="page-header" style="margin-bottom:1rem;">
        <div>
          <div class="badge-row" style="margin-bottom:0.45rem;">
            <span class="badge badge-archive">${escapeHtml(item.provenance_badge)}</span>
            ${renderModeBadge(item.mode)}
            ${renderStatusBadge(item.status)}
            <span class="badge badge-neutral">Snapshot ${escapeHtml(prov.snapshot)}</span>
          </div>
          <h1>${escapeHtml(item.title)}</h1>
          <p class="muted" style="margin:0.25rem 0 0; font-size:0.85rem;">
            Reference Year: ${escapeHtml(item.year)} · ${escapeHtml(prov.project)} (${escapeHtml(prov.run_series)}) · Thread <code class="mono">${escapeHtml(prov.original_thread_id)}</code>
          </p>
        </div>

        <div class="badge-row">
          <button type="button" class="btn btn-sm" id="btn-copy-link">Copy Link</button>
          <a class="btn btn-soft btn-sm" href="/history/${encodeURIComponent(item.slug)}.html">Static Sheet ↗</a>
        </div>
      </div>

      <section class="dossier-summary-strip" aria-label="Archived run key figures">
        <div class="summary-tile">
          <div class="summary-tile-label">Reference Year</div>
          <div class="summary-tile-value">${escapeHtml(item.year)}</div>
          <div class="summary-tile-sub">${escapeHtml(item.country)} (${escapeHtml(item.country_code)})</div>
        </div>
        <div class="summary-tile">
          <div class="summary-tile-label">Codebook Roles</div>
          <div class="summary-tile-value">${(cbSummary.occupation_experiences || []).length}</div>
          <div class="summary-tile-sub">${(cbSummary.education_experiences || []).length} edu · ${(cbSummary.party_experiences || []).length} party · ${(cbSummary.relatives || []).length} rel</div>
        </div>
        <div class="summary-tile">
          <div class="summary-tile-label">Batch Rounds</div>
          <div class="summary-tile-value">${counts.batch_overviews}</div>
          <div class="summary-tile-sub">${counts.detailed_analyses} analyzed docs</div>
        </div>
        <div class="summary-tile">
          <div class="summary-tile-label">Search Results</div>
          <div class="summary-tile-value">${counts.search_results}</div>
          <div class="summary-tile-sub">${counts.search_specifications} boolean specs</div>
        </div>
        <div class="summary-tile">
          <div class="summary-tile-label">Retrieved URLs</div>
          <div class="summary-tile-value">${counts.retrieved_urls}</div>
          <div class="summary-tile-sub">Full retrieval log</div>
        </div>
        <div class="summary-tile">
          <div class="summary-tile-label">LLM Calls</div>
          <div class="summary-tile-value">${counts.token_usage_records}</div>
          <div class="summary-tile-sub">${formatCompactTokens(totals.total_tokens)} recorded tokens</div>
        </div>
      </section>

      <div class="dossier-layout">
        <section class="card">
          <div class="tabs-bar" role="tablist" aria-label="Historical dossier sections">
            <button type="button" role="tab" aria-selected="${activeTab === 'narrative'}" class="tab-btn ${activeTab === 'narrative' ? 'active' : ''}" data-tab="narrative">
              Narrative &amp; Gaps
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'codebook'}" class="tab-btn ${activeTab === 'codebook' ? 'active' : ''}" data-tab="codebook">
              Structured Codebook
              <span class="tab-count">${codebookTotalEntries}</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'trace'}" class="tab-btn ${activeTab === 'trace' ? 'active' : ''}" data-tab="trace">
              Execution Trace
              <span class="tab-count">${counts.token_usage_records}</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'evidence'}" class="tab-btn ${activeTab === 'evidence' ? 'active' : ''}" data-tab="evidence">
              Evidence &amp; Sources
              <span class="tab-count">${counts.retrieved_urls}</span>
            </button>
            <button type="button" role="tab" aria-selected="${activeTab === 'payload'}" class="tab-btn ${activeTab === 'payload' ? 'active' : ''}" data-tab="payload">
              Reproducible Payload
            </button>
          </div>
          <div class="tab-panel" role="tabpanel">${tabBody}</div>
        </section>

        <aside class="sidebar-stack">
          <div class="card card-padded">
            <h3 style="margin-bottom:0.7rem;">Archive Provenance</h3>
            <div class="kv-stack">
              <div class="kv-item">
                <span class="meta-label">Source Collection</span>
                <span>${escapeHtml(prov.project)} · ${escapeHtml(prov.run_series)} · snapshot <code class="mono">${escapeHtml(prov.snapshot)}</code></span>
              </div>
              <div class="kv-item">
                <span class="meta-label">Original Thread ID</span>
                <span class="kv-code">${escapeHtml(prov.original_thread_id)}</span>
              </div>
              <div class="kv-item">
                <span class="meta-label">Archive-Relative File</span>
                <span class="kv-code">${escapeHtml(prov.archive_relative_file)}</span>
              </div>
              <div class="kv-item">
                <span class="meta-label">Original File SHA-256 (${formatBytes(prov.original_file_bytes)})</span>
                <span class="kv-code">${escapeHtml(prov.sha256)}</span>
              </div>
              <div>
                <button type="button" class="btn btn-sm" id="btn-copy-sha" style="width:100%;">Copy SHA-256 Checksum</button>
              </div>
            </div>
          </div>

          <div class="card card-padded">
            <h3 style="margin-bottom:0.55rem;">Export Archived Record</h3>
            <p class="muted" style="font-size:0.81rem; margin:0 0 0.75rem;">
              Exports include full Elite Search snapshot provenance and SHA-256 hash.
            </p>
            <div style="display:flex; flex-direction:column; gap:0.45rem;">
              <a class="export-btn" href="/api/historical-examples/${encodeURIComponent(item.slug)}/export?format=markdown">
                <span>Download Markdown</span>
                <span class="export-fmt">.MD</span>
              </a>
              <a class="export-btn" href="/api/historical-examples/${encodeURIComponent(item.slug)}/export?format=json">
                <span>Download Archived JSON</span>
                <span class="export-fmt">.JSON</span>
              </a>
              <a class="export-btn" href="/api/historical-examples/${encodeURIComponent(item.slug)}/export?format=csv">
                <span>Download Codebook CSV</span>
                <span class="export-fmt">.CSV</span>
              </a>
            </div>
          </div>
        </aside>
      </div>
    `;

    container.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        render();
      });
    });

    container.querySelector('#btn-toggle-verbatim')?.addEventListener('click', () => {
      showVerbatimNarrative = !showVerbatimNarrative;
      render();
    });

    container.querySelector('#btn-copy-narrative')?.addEventListener('click', () => {
      copyText(result.markdown_report || '', 'Copied recorded narrative report.');
    });

    container.querySelector('#btn-toggle-raw-json')?.addEventListener('click', () => {
      showRawCodebookJson = !showRawCodebookJson;
      render();
    });

    container.querySelector('#btn-copy-codebook')?.addEventListener('click', () => {
      copyText(JSON.stringify(result.codebook || {}, null, 2), 'Copied archived codebook JSON.');
    });

    container.querySelector('#btn-copy-metadata')?.addEventListener('click', () => {
      const recordedMetadata = {
        official_id_processed: item.official_id_processed,
        thread_id: item.thread_id,
        official_name: item.subject_name,
        official_position: item.position,
        official_year: item.year,
        source_country_code: item.country_code,
        source_country_name: item.country,
        status: item.status,
        archive_provenance: prov,
      };
      copyText(JSON.stringify(recordedMetadata, null, 2), 'Copied archive metadata JSON.');
    });

    container.querySelector('#btn-copy-search-history')?.addEventListener('click', () => {
      copyText(JSON.stringify(result.search_history || [], null, 2), 'Copied search specifications JSON.');
    });

    container.querySelector('#btn-copy-instructions')?.addEventListener('click', () => {
      const text = (result.search_agent_batch_overviews || [])
        .map((b, i) => `[Batch ${i + 1}]\n${b.supervisor_task_instruction || ''}`)
        .join('\n\n');
      copyText(text, 'Copied recorded supervisor instructions.');
    });

    container.querySelector('#btn-copy-cli')?.addEventListener('click', () => {
      copyText(item.reconstructed_cli_command || '', 'Copied reconstructed Poli Searcher CLI command.');
    });

    container.querySelector('#btn-copy-link')?.addEventListener('click', () => {
      copyText(window.location.href, 'Copied direct link to this historical dossier.');
    });

    container.querySelector('#btn-copy-sha')?.addEventListener('click', () => {
      copyText(prov.sha256, 'Copied original archive SHA-256 checksum.');
    });

    container.querySelector('#btn-copy-sha-banner')?.addEventListener('click', () => {
      copyText(prov.sha256, 'Copied original archive SHA-256 checksum.');
    });

    const filterInput = container.querySelector('#evidence-search-filter');
    if (filterInput) {
      filterInput.addEventListener('input', (e) => {
        searchResultsFilter = e.target.value;
        showAllSearchResults = false;
        updateSearchResultsRegion();
      });
    }

    container.querySelector('#btn-clear-sr-filter')?.addEventListener('click', () => {
      searchResultsFilter = '';
      showAllSearchResults = false;
      const input = container.querySelector('#evidence-search-filter');
      if (input) {
        input.value = '';
        input.focus();
      }
      updateSearchResultsRegion();
    });

    bindSearchResultsRegion();
  }

  render();
}
