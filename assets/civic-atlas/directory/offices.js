// Annual observations are grouped only within the same profile and original office.
export function spans(years) {
  const runs = [];
  for (const y of years) {
    const last = runs.at(-1);
    if (last && y === last[1] + 1) last[1] = y;
    else runs.push([y, y]);
  }
  return runs.map(([a, b]) => (a === b ? a : a + "–" + b)).join(", ");
}
const cache = new Map();
async function get(file) {
  if (!cache.has(file)) {
    const res = await fetch(file + ".txt");
    if (!res.ok) throw Error();
    cache.set(file, await res.json());
  }
  return cache.get(file);
}
const path = (code, topic = "", year = "", title = "") =>
  "#WG/" + code + "/" + encodeURIComponent(topic) + "/" + year + "/" + encodeURIComponent(title);
const catalog = () => get("offices");
const country = (code) => get("office-" + code);
export async function positions(person, esc) {
  const [code] = (await catalog()).find((c) => c[1] === person[3]);
  const jobs = new Map();
  for (const [topic, list] of Object.entries(await country(code))) {
    for (const [key, title, years] of list) {
      if (key !== person[0]) continue;
      const job = jobs.get(title) || { years: new Set(), links: [] };
      years.forEach((y) => job.years.add(y));
      job.links.push('<a href="' + path(code, topic, "", title) + '">' + esc(topic) + " →</a>");
      jobs.set(title, job);
    }
  }
  return (
    '<div class="appointments"><b>WhoGov · Years observed</b>' +
    [...jobs]
      .map(
        ([title, j]) =>
          '<div class="post"><time>' +
          spans([...j.years].sort()) +
          "</time><div>" +
          esc(title) +
          "<small>" +
          j.links.join(" · ") +
          "</small></div></div>"
      )
      .join("") +
    "</div>"
  );
}
export async function showOffices(host, rows, esc, active) {
  const [, requested, encoded = "", year = "", office = ""] = location.hash.split("/");
  const all = (await catalog()).slice().sort((a, b) => a[1].localeCompare(b[1]));
  const [code, name] = all.find((c) => c[0] === requested) || [];
  const data = code ? await country(code) : {};
  if (!active()) return;
  const topic = decodeURIComponent(encoded),
    title = decodeURIComponent(office);
  const names = new Map(rows.map((r) => [r[0], r[1]]));
  const select = (id, label, options, pick) =>
    '<select id="' +
    id +
    '" aria-label="' +
    label +
    '"><option value="">' +
    label +
    "</option>" +
    options.map(([v, s]) => '<option value="' + esc(v) + '" ' + (v === pick ? "selected" : "") + ">" + esc(s) + "</option>").join("") +
    "</select>";
  const years = [...new Set(Object.values(data).flatMap((list) => list.flatMap((r) => r[2])))].sort().reverse();
  const topics = Object.keys(data);
  const list = data[topic] || [];
  const titles = [...new Set(list.map((r) => r[1]))].sort();
  const heading = topic || name || "WhoGov offices";
  document.title = heading + " · Civic Atlas";
  host.innerHTML =
    '<div class="tabs"><a href="#US">American political elites</a><a href="#WG" aria-current>WhoGov</a></div>' +
    '<div class="switch"><b>Offices</b><a href="#WG/people">People</a></div>' +
    (code ? '<div class="crumb"><a href="#WG">All countries</a> / <a href="' + path(code, "", year) + '">' + esc(name) + "</a></div>" : "") +
    "<h1>" +
    esc(heading) +
    "</h1><p>" +
    (code
      ? "Years show when WhoGov listed each official. Gaps are preserved. Coverage varies, and one office can span several portfolios."
      : "Browse cabinet portfolios and offices in " + all.length + " countries and territories. Select a country to see officeholders by year.") +
    "</p>" +
    '<div class="filters officeFilters">' +
    select(
      "country",
      "All countries",
      all.map(([k, v]) => [k, v]),
      code
    ) +
    (code
      ? select(
          "topic",
          "All portfolios and offices",
          topics.map((t) => [t, t]),
          topic
        ) +
        select(
          "year",
          "All years",
          years.map((y) => [String(y), y]),
          year
        )
      : "") +
    (topic
      ? select(
          "title",
          "All job titles",
          titles.map((t) => [t, t]),
          title
        )
      : "") +
    '<input type="search" id="find" aria-label="Search offices" placeholder="' +
    (topic ? "Search by official or job title…" : code ? "Search portfolios or job titles…" : "Search by country or portfolio…") +
    '"></div><div id="matches" aria-live="polite"></div><div id="roster"></div>';
  const $ = (s) => host.querySelector(s);
  $("#country").onchange = (e) => (location.hash = e.target.value ? path(e.target.value) : "#WG");
  if (code) {
    $("#topic").onchange = (e) => (location.hash = path(code, e.target.value, year));
    $("#year").onchange = (e) => (location.hash = path(code, topic, e.target.value, title));
  }
  if (topic) $("#title").onchange = (e) => (location.hash = path(code, topic, year, e.target.value));
  const fold = (t) => t.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  const inYear = (r) => !year || r[2].includes(+year);
  function draw() {
    const term = fold($("#find").value.trim());
    const card = (href, h, sub) => '<a class="unit" href="' + href + '"><strong>' + esc(h) + "</strong><span>" + esc(sub) + " →</span></a>";
    let items;
    if (!code) items = all.filter((r) => fold(r.join(" ")).includes(term)).map(([k, v, ts]) => card(path(k), v, ts.length + " groups"));
    else if (!topic)
      items = topics.flatMap((t) => {
        const entries = data[t].filter(inYear);
        if (!entries.length || !fold(t + " " + entries.map((r) => r[1]).join(" ")).includes(term)) return [];
        return [card(path(code, t, year), t, new Set(entries.map((r) => r[0])).size + " profiles")];
      });
    else {
      const grouped = new Map();
      const filtered = list.filter((r) => inYear(r) && (!title || r[1] === title) && fold(names.get(r[0]) + " " + r[1]).includes(term));
      for (const [id, job, ys] of filtered) {
        if (!grouped.has(job)) grouped.set(job, []);
        grouped
          .get(job)
          .push('<a href="#WG/' + id + '" class="holder"><time>' + spans(ys) + "</time><div><strong>" + esc(names.get(id)) + "</strong></div>→</a>");
      }
      items = [...grouped].map(
        ([job, entries]) =>
          '<section class="successionList"><h2><a href="' +
          path(code, topic, year, job) +
          '">' +
          esc(job) +
          "</a></h2>" +
          entries.join("") +
          "</section>"
      );
    }
    $("#matches").textContent = items.length
      ? items.length +
        (topic ? (items.length === 1 ? " office" : " offices") + " · Years observed" : code ? " groups" : " countries and territories") +
        (year ? " · Listed in " + year : "")
      : "No matches. Try another year or clear the filters.";
    $("#roster").className = topic ? "" : "units";
    $("#roster").innerHTML = items.join("");
  }
  $("#find").oninput = draw;
  draw();
}
