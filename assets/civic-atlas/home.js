const fold = (value) =>
  value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const catalogs = [
  [
    "WhoGov",
    "International",
    "Cabinet members across 177 countries and territories. Browse offices by portfolio and year.",
    "58,584",
    "directory/index.html#WG",
    "globe",
    "directory/WG",
  ],
  [
    "American political elites",
    "United States",
    "Explore Congress, governors, cabinet officials, Supreme Court justices and presidents.",
    "16,788",
    "directory/index.html#US",
    "source",
    "directory/US",
  ],
  [
    "Chinese political elites",
    "China · 中管干部",
    "Trace political careers and committee memberships across provincial and national party bodies.",
    "26,209",
    "cadres/index.html",
    "layers",
    "cadres/profiles",
  ],
];
const indexes = new Map();
async function indexFor(path) {
  if (!indexes.has(path)) {
    const suffix = path.startsWith("directory/") && location.pathname.startsWith("/atlas/") ? ".json" : ".txt";
    const res = await fetch(path + suffix);
    if (!res.ok) throw Error();
    const rows = await res.json();
    indexes.set(
      path,
      rows.map(([id, name, alias, info]) => [id, name, info, fold(name + " " + (path.startsWith("cadres/") ? alias : ""))])
    );
  }
  return indexes.get(path);
}
export function home(main, I, esc, includeDirectory) {
  const groups = catalogs.filter((c) => includeDirectory || c[6].startsWith("cadres/"));
  main.innerHTML = `<section class="hero landing"><div class="wrap"><div class="kicker"><span></span>Political biographies</div>
 <h1>Explore public office</h1><p>Find an official or follow the history of an office.</p>
 <form id="search">${I("search", 23)}<input type="search" aria-label="Search profiles by name" placeholder="Search profiles by name…" maxlength="100" autocomplete="off"><button aria-label="Search">${I("right", 22)}</button></form>
 <div class="chips">${(includeDirectory ? ["Maria Cantwell", "Mario Flamarique", "周江勇"] : ["周江勇"]).map((n) => '<button class="chip">' + n + "</button>").join("")}</div>
 </div></section>
 <div class="wrap atlas-home"><section id="found" hidden></section>
 <div class="row" id="home-collections"><h2>Collections</h2></div>
 <div class="catalogs">${groups.map(([name, region, description, count, url, icon]) => `<a class="catalog" href="${url}"><div class="kicker">${I(icon, 21)}${region}</div><h3>${name}</h3><p>${description}</p><div class="row"><strong>${count} profiles</strong>${I("right", 20)}</div></a>`).join("")}</div>
 <p class="scope">Profile counts reflect source records. An official may appear more than once.</p></div>`;
  const form = main.querySelector("#search"),
    input = form.querySelector("input"),
    out = main.querySelector("#found");
  let ticket = 0,
    delay;
  async function find() {
    clearTimeout(delay);
    const id = ++ticket,
      terms = fold(input.value).split(" ").filter(Boolean);
    out.hidden = !terms.length;
    if (!terms.length) {
      out.replaceChildren();
      return;
    }
    out.innerHTML = '<p role="status">Searching collections…</p>';
    const sets = await Promise.allSettled(groups.map((g) => indexFor(g[6])));
    if (ticket !== id || !form.isConnected) return;
    const hits = [],
      missing = [];
    sets.forEach((set, i) => {
      const [label, , , , route] = groups[i];
      if (set.status === "rejected") {
        missing.push(label);
        return;
      }
      for (const [key, name, where, search] of set.value) {
        if (terms.every((t) => search.includes(t))) {
          const href = route.endsWith(".html") ? route + "#" + encodeURIComponent(key) : route + "/" + encodeURIComponent(key);
          hits.push({
            href,
            name,
            detail: label + (route.endsWith(".html") ? "" : " · " + where),
            rank: search === terms.join(" ") ? 0 : search.startsWith(terms[0]) ? 1 : 2,
          });
        }
      }
    });
    hits.sort((a, b) => a.rank - b.rank);
    out.innerHTML =
      '<div class="row"><h2 role="status">' +
      hits.length.toLocaleString("en-US") +
      ' matching profiles</h2><button class="plain">Clear search</button></div>' +
      (missing.length ? "<p>Unavailable collections · " + missing.join(", ") + "</p>" : "") +
      (!hits.length ? "<p>Try a shorter name or browse a collection below.</p>" : "") +
      "<div></div>";
    const list = out.lastElementChild;
    let start = 0;
    function more() {
      list.querySelector("button")?.remove();
      list.insertAdjacentHTML(
        "beforeend",
        hits
          .slice(start, start + 12)
          .map(
            (h) =>
              '<a class="row match-link" href="' +
              esc(h.href) +
              '"><b>' +
              esc(h.name) +
              "</b><span>" +
              esc(h.detail) +
              "</span>" +
              I("right") +
              "</a>"
          )
          .join("")
      );
      start += 12;
      if (start < hits.length) {
        list.insertAdjacentHTML("beforeend", '<button class="outline">Show more</button>');
        list.querySelector("button").onclick = more;
      }
    }
    more();
    out.querySelector("button").onclick = () => {
      input.value = "";
      find();
      input.focus();
    };
  }
  input.oninput = () => {
    ticket++;
    clearTimeout(delay);
    delay = setTimeout(find, 300);
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    find();
  };
  main.querySelectorAll(".chip").forEach(
    (b) =>
      (b.onclick = () => {
        input.value = b.textContent;
        find();
      })
  );
}
