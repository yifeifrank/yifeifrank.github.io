/**
 * Crisp inline SVG LangGraph diagram for Poli Searcher's two execution graphs:
 * - deep_research (create_research_graph): START -> Supervisor <-> Searcher <-> action -> Coder -> END
 * - simple_search (create_search_only_graph): START -> Searcher <-> action -> END
 */

export function renderPoliSearcherGraph(mode = 'deep_research') {
  if (mode === 'simple_search') {
    return `
      <svg viewBox="0 0 560 150" width="100%" height="145" role="img" aria-label="Poli Searcher Simple Search graph: START to Searcher to action tools and END">
        <defs>
          <marker id="arrow-s" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#4a5d75" />
          </marker>
        </defs>
        <rect x="16" y="54" width="76" height="36" rx="18" fill="#eaf0f7" stroke="#1d3c63" stroke-width="1.5" />
        <text x="54" y="76" text-anchor="middle" font-size="11.5" font-weight="600" fill="#1d3c63">START</text>

        <line x1="92" y1="72" x2="144" y2="72" stroke="#4a5d75" stroke-width="1.5" marker-end="url(#arrow-s)" />

        <rect x="148" y="44" width="128" height="56" rx="10" fill="#ffffff" stroke="#1d3c63" stroke-width="1.8" />
        <text x="212" y="68" text-anchor="middle" font-size="12.5" font-weight="700" fill="#1a1b1f">Searcher</text>
        <text x="212" y="85" text-anchor="middle" font-size="10" fill="#6f7480">Query + Batch Overview</text>

        <path d="M 276 62 L 332 62" stroke="#4a5d75" stroke-width="1.5" marker-end="url(#arrow-s)" />
        <path d="M 332 82 L 276 82" stroke="#4a5d75" stroke-width="1.5" marker-end="url(#arrow-s)" />

        <rect x="336" y="44" width="118" height="56" rx="10" fill="#fef6e4" stroke="#d49f3f" stroke-width="1.5" />
        <text x="395" y="68" text-anchor="middle" font-size="12" font-weight="700" fill="#8a5209">action (Tools)</text>
        <text x="395" y="85" text-anchor="middle" font-size="9.5" fill="#8a5209">web_search · retrieve</text>

        <path d="M 212 100 L 212 128 L 502 128 L 502 92" fill="none" stroke="#4a5d75" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#arrow-s)" />
        <text x="357" y="122" text-anchor="middle" font-size="9.5" fill="#6f7480">handoff → optional standalone Coder pass</text>

        <rect x="472" y="54" width="72" height="36" rx="18" fill="#eaf7ef" stroke="#146c38" stroke-width="1.5" />
        <text x="508" y="76" text-anchor="middle" font-size="11.5" font-weight="600" fill="#146c38">END</text>
      </svg>
    `;
  }

  return `
    <svg viewBox="0 0 560 170" width="100%" height="165" role="img" aria-label="Poli Searcher Deep Research graph: START to Supervisor, Searcher, action tools, Coder, and END">
      <defs>
        <marker id="arrow-d" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#4a5d75" />
        </marker>
      </defs>

      <rect x="10" y="54" width="66" height="34" rx="17" fill="#eaf0f7" stroke="#1d3c63" stroke-width="1.5" />
      <text x="43" y="75" text-anchor="middle" font-size="11" font-weight="600" fill="#1d3c63">START</text>

      <line x1="76" y1="71" x2="108" y2="71" stroke="#4a5d75" stroke-width="1.5" marker-end="url(#arrow-d)" />

      <rect x="112" y="42" width="124" height="58" rx="10" fill="#1d3c63" />
      <text x="174" y="66" text-anchor="middle" font-size="12.5" font-weight="700" fill="#ffffff">Supervisor</text>
      <text x="174" y="83" text-anchor="middle" font-size="9.5" fill="#d9e6f6">Plan · Gaps · Synthesis</text>

      <!-- Supervisor <-> Searcher -->
      <path d="M 236 60 L 280 60" stroke="#4a5d75" stroke-width="1.5" marker-end="url(#arrow-d)" />
      <path d="M 280 80 L 236 80" stroke="#4a5d75" stroke-width="1.5" marker-end="url(#arrow-d)" />

      <rect x="284" y="42" width="112" height="58" rx="10" fill="#ffffff" stroke="#1d3c63" stroke-width="1.7" />
      <text x="340" y="66" text-anchor="middle" font-size="12" font-weight="700" fill="#1a1b1f">Searcher</text>
      <text x="340" y="83" text-anchor="middle" font-size="9.5" fill="#6f7480">Iterative Retrieval</text>

      <!-- Searcher <-> action -->
      <path d="M 396 60 L 434 60" stroke="#4a5d75" stroke-width="1.5" marker-end="url(#arrow-d)" />
      <path d="M 434 80 L 396 80" stroke="#4a5d75" stroke-width="1.5" marker-end="url(#arrow-d)" />

      <rect x="438" y="42" width="112" height="58" rx="10" fill="#fef6e4" stroke="#d49f3f" stroke-width="1.5" />
      <text x="494" y="66" text-anchor="middle" font-size="11.5" font-weight="700" fill="#8a5209">action</text>
      <text x="494" y="83" text-anchor="middle" font-size="9.5" fill="#8a5209">web_search · store</text>

      <!-- Supervisor -> Coder -> END -->
      <path d="M 174 100 L 174 138 L 280 138" fill="none" stroke="#4a5d75" stroke-width="1.5" marker-end="url(#arrow-d)" />
      <text x="225" y="131" text-anchor="middle" font-size="9.5" fill="#6f7480">complete + codebook</text>

      <rect x="284" y="116" width="112" height="44" rx="10" fill="#ffffff" stroke="#146c38" stroke-width="1.6" />
      <text x="340" y="136" text-anchor="middle" font-size="12" font-weight="700" fill="#146c38">Coder</text>
      <text x="340" y="150" text-anchor="middle" font-size="9.5" fill="#6f7480">JSON Codebook</text>

      <line x1="396" y1="138" x2="452" y2="138" stroke="#4a5d75" stroke-width="1.5" marker-end="url(#arrow-d)" />

      <rect x="456" y="121" width="76" height="34" rx="17" fill="#eaf7ef" stroke="#146c38" stroke-width="1.5" />
      <text x="494" y="142" text-anchor="middle" font-size="11" font-weight="600" fill="#146c38">END</text>
    </svg>
  `;
}
