import { showOffices, positions } from "./offices.js";
let back = "WG/people",
  officeScroll = 0;
const officeHost = document.createElement("div");
document.querySelector("#browse").before(officeHost);
officeHost.onclick = (e) => {
  if (e.target.closest(".holder")) {
    back = location.hash.slice(1);
    officeScroll = window.scrollY;
  }
};
const $ = (s) => document.querySelector(s),
  q = $("#browse input"),
  group = $("#group"),
  fields = $("#fields");
const esc = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const fold = (s) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const labels = { US: "American political elites", WG: "WhoGov" };
const format = (n) => n.toLocaleString("en-US");
let rows,
  source,
  page = 0,
  version = 0,
  scroll = 0;
async function load(id) {
  const res = await fetch(id + ".txt");
  if (!res.ok) throw Error();
  return res.json();
}
function filter() {
  const terms = fold(q.value).split(" "),
    field = +fields.value;
  const matches = rows.filter(
    (r) =>
      (!group.value || group.value === r[3]) && (!field || (field === 7 ? r[4] && r[5] && r[6] : r[field])) && terms.every((t) => r[7].includes(t))
  );
  const count = matches.length,
    start = page * 25;
  $("#totals").textContent = count
    ? format(start + 1) + "–" + format(Math.min(start + 25, count)) + " of " + format(count) + " profiles"
    : "No matching profiles. Try fewer words or clear a filter.";
  $("#list").innerHTML = matches
    .slice(start, start + 25)
    .map(
      ([id, name, g, where, e, p, c]) =>
        '<a class="result" href="#' +
        g +
        "/" +
        id +
        '"><strong>' +
        esc(name) +
        "</strong><span>" +
        esc(where) +
        "</span><small>" +
        [e && "Education", p && "Party", c && c + " career " + (c === 1 ? "entry" : "entries")].filter(Boolean).join(" · ") +
        "</small>→</a>"
    )
    .join("");
  $("#pages").innerHTML =
    count > 25
      ? "<button " +
        (page ? "" : "disabled") +
        ">Previous</button> Page " +
        (page + 1) +
        " of " +
        Math.ceil(count / 25) +
        " <button " +
        (start + 25 >= count ? "disabled" : "") +
        ">Next</button>"
      : "";
}
$("#pages").onclick = (e) => {
  if (e.target.tagName !== "BUTTON") return;
  page += e.target.textContent === "Next" ? 1 : -1;
  filter();
  $("#totals").scrollIntoView();
};
for (const el of [q, group, fields])
  el.oninput = () => {
    page = 0;
    if (rows) filter();
  };
$("#list").onclick = () => (scroll = window.scrollY);
function dates(t) {
  if (!t) return "Undated";
  const [a, b] = t.split("-");
  if (a === "NA") return b === "Present" ? "Ongoing at extraction" : "End " + esc(b);
  if (b === "NA") return "Start " + esc(a);
  return esc(a === b ? a : t.replace("-", " – ").replace("Present", "at extraction"));
}
function profile(r, [edition, level, ...sections]) {
  const titles = ["Education", "Party experience", "Career"];
  document.title = r[1] + " · Civic Atlas";
  $("#profile").innerHTML =
    '<a href="#' +
    (source === "WG" ? esc(back) : source) +
    '">← Back to results</a><div class="flag">' +
    labels[source] +
    " &nbsp; / &nbsp; " +
    esc(r[3]) +
    "</div><h1>" +
    esc(r[1]) +
    "</h1><p>" +
    esc(edition) +
    ' · Automated extraction. Entries may be incomplete or disputed. Party roles do not necessarily indicate membership.</p><div class="band">' +
    sections.map((s, i) => '<a href="#' + source + "/" + r[0] + "/" + i + '">' + titles[i] + " · " + s.length + "</a>").join("") +
    "</div>" +
    sections
      .map(
        (s, i) =>
          '<div class="block" id="section' +
          i +
          '"><h2>' +
          titles[i] +
          "</h2><div>" +
          (!i && level ? "<p>Recorded level · " + esc(level) + "</p>" : "") +
          (s.length
            ? s
                .map(([time, org, role, major]) => {
                  const values = (i === 2 ? [role, org] : [org, role, major]).filter(Boolean).map(esc);
                  return (
                    '<div class="entry"><time>' +
                    dates(time) +
                    "</time><div><b>" +
                    values.shift() +
                    "</b><span>" +
                    values.join(" · ") +
                    "</span></div></div>"
                  );
                })
                .join("")
            : "<p>No entries recorded.</p>") +
          "</div></div>"
      )
      .join("") +
    '<a href="#' +
    (source === "WG" ? esc(back) : source) +
    '">← Back to results</a>';
}
let current = "";
async function route() {
  const token = ++version;
  const offices = /^#WG(?:$|\/[A-Z]{3}(?:\/|$))/.test(location.hash);
  const [, g, id, section] = (offices || location.hash === "#WG/people" ? "#WG" : location.hash).match(
    /^#(US|WG)(?:\/([0-9a-f]{16})(?:\/([012]))?)?$/
  ) || [null, "US"];
  if (id && current === id && source === g) {
    if (section) $("#section" + section).scrollIntoView();
    else window.scrollTo(0, 0);
    return;
  }
  current = "";
  officeHost.hidden = true;
  $("#status").textContent = "Loading profiles…";
  $("#browse").hidden = $("#profile").hidden = true;
  try {
    if (source !== g) {
      const data = await load(g);
      if (token !== version) return;
      source = g;
      rows = data;
      page = scroll = 0;
      q.value = "";
      fields.value = "0";
      for (const r of rows) r.push(fold(r[1]));
      group.innerHTML =
        '<option value="">' +
        (g === "US" ? "All offices" : "All countries") +
        "</option>" +
        [...new Set(rows.map((r) => r[3]))]
          .sort()
          .map((x) => "<option>" + esc(x) + "</option>")
          .join("");
      for (const a of document.querySelectorAll("#browse .tabs a")) a.toggleAttribute("aria-current", a.hash === "#" + g);
      $("#browse h1").textContent = g === "US" ? "American political elites" : "WhoGov cabinet members";
      $("#intro").textContent =
        (g === "US"
          ? "Congress, governors, cabinet officials, justices and a subset of presidents."
          : "Available cabinet biographies across " +
            (group.options.length - 1) +
            " countries and territories. Earlier collections have partial coverage.") +
        " Profiles follow source records. One person may appear more than once.";
    }
    if (offices) {
      const returning = officeHost.dataset.route === location.hash && officeHost.childElementCount > 0;
      if (!returning) {
        await showOffices(officeHost, rows, esc, () => token === version);
        if (token !== version) return;
        officeHost.dataset.route = location.hash;
      }
      officeHost.hidden = false;
      window.scrollTo(0, returning ? officeScroll : 0);
    } else if (id) {
      const r = rows.find((r) => r[0] === id);
      if (!r) throw Error();
      const shard = await load(id.slice(0, 2));
      if (token !== version) return;
      profile(r, shard[id]);
      if (g === "WG") {
        const html = await positions(r, esc);
        if (token !== version) return;
        $("#profile .band").insertAdjacentHTML("beforebegin", html);
      }
      current = id;
      $("#profile").hidden = false;
      window.scrollTo(0, 0);
      if (section) $("#section" + section).scrollIntoView();
    } else {
      if (g === "WG") back = "WG/people";
      $("#mode").hidden = g !== "WG";
      document.title = labels[g] + " · Civic Atlas";
      filter();
      $("#browse").hidden = false;
      window.scrollTo(0, scroll);
    }
    $("#status").textContent = "";
  } catch {
    if (token === version)
      $("#status").innerHTML = 'Profile data unavailable. <a href="index.html#' + g + '">Return to collection</a> or reload this page.';
  }
}
history.scrollRestoration = "manual";
window.onhashchange = route;
route();
