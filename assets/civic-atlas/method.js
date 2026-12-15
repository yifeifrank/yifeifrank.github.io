// A fixed example for explaining the two evidence policies. No job is launched.
export function showMethod({ main, icon, link, chronology, bios, term }) {
  main.innerHTML = `
    <section class="method wrap page">
      <div class="kicker"><span></span>S² Searcher</div>
      <h1>How the agent works</h1>
      <p class="lead">Start with the fields you want to collect. The choice is whether to work from existing material alone or let S² Searcher look for missing evidence.</p>
      <div class="modes" role="group" aria-label="Compare research modes">
        <button data-mode="api" aria-pressed="true">
          ${icon("source", 24)} <span><strong>API extraction only</strong>Use the supplied sources. Leave unsupported fields empty.</span>
        </button>
        <button data-mode="search" aria-pressed="false">
          ${icon("search", 24)} <span><strong>Search + extraction</strong>Let one agent check gaps, search the web and extract the results.</span>
        </button>
      </div>
      <div class="walk panel">
        <div class="row example-head">
          <a href="#record/${term.id}"><img src="${term.photo}" alt="">Gina McCarthy</a>
          <span class="muted">Interactive example · No live requests</span>
        </div>
        <div id="walkthrough" aria-live="polite"></div>
      </div>
      <div class="method-foot">
        <section>
          <h2>What happens in a batch?</h2>
          <p>A codebook defines the fields and how to record them. For online research, S² Searcher runs a separate session for each person. The same agent plans the search, checks identities, compares conflicting accounts and writes the structured record.</p>
          <p>The launcher records search activity and cited URLs, then checks the output format and evidence references. Review the sources before using the values in a dataset.</p>
          <a href="#batch">Open batch research ${icon("right")}</a>
        </section>
        <aside class="panel pad">
          <div class="kicker">Research background</div>
          <h3>${link("https://arxiv.org/abs/2603.18010", "Agentic Framework for Political Biography Extraction")}</h3>
          <p>Yifei Zhu, Songpo Yang, Jiangnan Zhu and Junyan Jiang · 2026</p>
          <p>The paper examines how the evidence available to a model affects the biographies it extracts.</p>
          ${link("https://github.com/yifeifrank/s2-searcher", "S² Searcher on GitHub")}
        </aside>
      </div>
    </section>`;
  const buttons = main.querySelectorAll("[data-mode]");
  function illustrate(mode) {
    const online = mode === "search";
    for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
    const steps = [
      ["Read the record", "The " + link(chronology, "EPA chronology") + " lists McCarthy’s dates as administrator. It omits her earlier position."],
      online
        ? [
            "Check a second source",
            "The agent looks for her earlier office. The " + link(bios + "#mccarthy", "EPA profile") + " identifies her role in air and radiation.",
          ]
        : ["Use the supplied text", "The model receives the chronology and field definitions through the API. It makes no web searches."],
      [
        "Extract the fields",
        online
          ? "The agent records the earlier role alongside the dates. Any gaps that remain stay marked for review."
          : "The model records both dates and leaves the earlier role blank. An empty field means the source did not establish the answer.",
      ],
    ];
    main.querySelector("#walkthrough").innerHTML = `
      <ol class="flow">${steps.map(([title, detail], i) => `<li><span>0${i + 1}</span><h3>${title}</h3><p>${detail}</p></li>`).join("")}</ol>
      <dl class="example-output">
        <div><dt>Term start</dt><dd>${term.start}</dd></div>
        <div><dt>Term end</dt><dd>${term.end}</dd></div>
        <div class="${online ? "supported" : "gap"}"><dt>Earlier EPA role</dt><dd>${online ? "Assistant Administrator for Air and Radiation" : "Missing from source"}</dd></div>
      </dl>
      <div class="walk-caption">${icon(online ? "search" : "source", 16)} ${online ? "Two sources · All three fields supported" : "One source · Two of three fields supported"}</div>`;
  }
  for (const b of buttons) b.onclick = () => illustrate(b.dataset.mode);
  illustrate("api");
  main
    .querySelector(".walk")
    .insertAdjacentHTML(
      "afterend",
      '<p class="muted">This example illustrates both modes. The current batch preview matches names against saved records in your browser. Invited users can start live S² searches separately.</p>'
    );
}
