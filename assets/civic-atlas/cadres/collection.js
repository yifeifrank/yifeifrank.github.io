import { arrangeCareer, careerDates } from "./timeline.js";
import { icon } from "../icons.js";
const $ = (s) => document.querySelector(s),
  a = $("article"),
  search = $("input"),
  filter = $("select"),
  size = 25;
$(".logo").insertAdjacentHTML("afterbegin", icon("globe", 30));
$(".primary").insertAdjacentHTML("afterbegin", icon("down"));
search.parentElement.style.minWidth = 0;
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const fmt = (n) => n.toLocaleString("en-US"),
  groups = { both: "Both collections", cadre_only: "Cadre only", committee_only: "Committee only" };
const read = async (file) => {
  const r = await fetch(file + (file === "profiles" ? ".txt?v=3" : ".txt"));
  if (!r.ok) throw Error(r.status);
  return r.json();
};
let all = [],
  page = 0,
  scroll = 0;
function draw() {
  const q = search.value.trim().toLowerCase(),
    v = filter.value;
  const rows = all.filter(
    ([id, name, aliases, g, psc, m, , , , , members, careers]) =>
      (v === "all" ||
        (v === "cadres" && g !== "committee_only") ||
        (v === "membership" && members > 0) ||
        (v === "career" && careers > 0) ||
        g === v ||
        (v === "psc" && psc) ||
        (v === "mg" && m)) &&
      (!q || name.toLowerCase().includes(q) || aliases.toLowerCase().includes(q) || id.includes(q))
  );
  const n = rows.length,
    max = Math.ceil(n / size);
  $(".results").textContent = n
    ? fmt(n) + (n === 1 ? " profile" : " profiles") + " · Showing " + fmt(page * size + 1) + "–" + fmt(Math.min((page + 1) * size, n))
    : "No matching profiles. Try a shorter name or clear the filter.";
  $("#rows").innerHTML = rows
    .slice(page * size, page * size + size)
    .map(
      ([id, name, , g, , m, , office, , year, members, careers]) =>
        '<a class="entry" href="#' +
        encodeURIComponent(id) +
        '"><span><b>' +
        esc(name) +
        '</b><span class="sub">' +
        groups[g] +
        (year ? " · b. " + esc(year) : "") +
        "</span></span><span>" +
        esc(office || "No extracted career records") +
        '</span><span class="sub">' +
        ([members ? members + " membership" + (members === 1 ? "" : "s") : "", careers ? careers + " career record" + (careers === 1 ? "" : "s") : ""]
          .filter(Boolean)
          .join(" · ") || "No linked records") +
        (m ? "<span> Dated status evidence</span>" : "") +
        "</span>" +
        icon("right") +
        "</a>"
    )
    .join("");
  $("#list .pager").style.display = max > 1 ? "flex" : "none";
  $("#list .pager span").textContent = fmt(page + 1) + " / " + fmt(max);
  $("#prev").disabled = !page;
  $("#next").disabled = page + 1 >= max;
}
search.oninput = filter.onchange = () => {
  page = 0;
  draw();
};
for (const [id, step] of [
  ["prev", -1],
  ["next", 1],
])
  $("#" + id).onclick = () => {
    page += step;
    draw();
    $(".tools").scrollIntoView();
  };
const sources = (s) =>
  s
    ? "<div>" +
      s
        .split(" ")
        .map((u) => '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(new URL(u).hostname) + " ↗</a>")
        .join("") +
      "</div>"
    : "";
const bounds = (a, b) => (a === b ? a : [a, b].filter(Boolean).join(" to "));
const fact = (date, org, title, note = "", urls = "") =>
  '<div class="fact"><div class="when">' +
  esc(date || "Date unavailable") +
  "</div><div><b>" +
  esc([org, title].filter(Boolean).join(" · ")) +
  '</b><div class="sub">' +
  esc(note) +
  "</div>" +
  sources(urls) +
  "</div></div>";
let newestFirst = false;
function showCareer(records) {
  const section = $("#career");
  section.innerHTML = '<div class="career-heading"><h3>Extracted career records · ' + records.length + "</h3></div>";
  if (!records.length) {
    section.insertAdjacentHTML("beforeend", "<p>No extracted career records are available for this profile.</p>");
    return;
  }
  const { dated, undated, conflicts } = arrangeCareer(records, newestFirst);
  const item = (row) => fact(careerDates(row), row[0], row[1], "", row[6]);
  if (dated.length) {
    if (dated.length > 1) {
      const order = document.createElement("select");
      order.setAttribute("aria-label", "Career order");
      order.add(new Option("Earliest first", "asc"));
      order.add(new Option("Latest first", "desc"));
      order.value = newestFirst ? "desc" : "asc";
      order.onchange = () => {
        newestFirst = order.value === "desc";
        section.querySelector(".chronology").innerHTML = arrangeCareer(records, newestFirst).dated.map(item).join("");
      };
      section.querySelector(".career-heading").append(order);
    }
    const note = [];
    if (dated.some((r) => !r[2])) note.push("Roles are sorted by start date, or by end date when the start is unknown.");
    if (dated.some((r) => careerDates(r).includes("(est.)"))) note.push("Estimated dates are marked (est.).");
    if (note.length) section.insertAdjacentHTML("beforeend", '<p class="sub">' + note.join(" ") + "</p>");
    section.insertAdjacentHTML("beforeend", '<div class="chronology">' + dated.map(item).join("") + "</div>");
  }
  if (conflicts.length)
    section.insertAdjacentHTML(
      "beforeend",
      '<div class="conflicts"><h4>Dates to check · ' +
        conflicts.length +
        '</h4><p class="sub">The reported end precedes the start. These records are excluded from the timeline.</p>' +
        conflicts.map(item).join("") +
        "</div>"
    );
  if (undated.length)
    section.insertAdjacentHTML(
      "beforeend",
      '<div class="undated"><h4>Undated roles · ' +
        undated.length +
        "</h4>" +
        undated
          .map(([g, r, , , , , u]) => '<div class="fact"><div><b>' + esc([g, r].filter(Boolean).join(" · ")) + "</b>" + sources(u) + "</div></div>")
          .join("") +
        "</div>"
    );
}
const org = $("#organizations");
let returnHash = "",
  rosterScroll = 0;
org.addEventListener("click", (e) => {
  if (e.target.closest("a[data-profile]")) {
    returnHash = location.hash;
    rosterScroll = window.scrollY;
  }
});
$("#list").addEventListener("click", () => {
  returnHash = "";
});

async function route() {
  const hash = location.hash;
  const isOrg = /^#organizations(?:[/?]|$)/.test(hash);
  document.body.classList.toggle("org-view", isOrg);
  org.hidden = !isOrg;
  if (!isOrg) org.replaceChildren();
  $("#org-tab").setAttribute("aria-current", isOrg ? "page" : "false");
  $("#people-tab").setAttribute("aria-current", isOrg ? "false" : "page");
  if (isOrg) {
    document.body.classList.remove("detail");
    a.hidden = true;
    window.scrollTo(0, 0);
    try {
      const { showOrganizations } = await import("./organizations.js?v=2");
      if (location.hash !== hash) return;
      await showOrganizations(org, hash, { read, esc, fmt, icon });
      if (hash === returnHash && hash === location.hash) window.scrollTo(0, rosterScroll);
    } catch (error) {
      if (location.hash === hash)
        org.innerHTML = '<p>Unable to load the roster. Reload to try again or <a href="#organizations">browse organizations</a>.</p>';
    }
    return;
  }
  const back = returnHash ? '<a href="' + esc(returnHash) + '">← Back to roster</a>' : '<a href="#">← All results</a>';
  if (!hash) {
    returnHash = "";
    document.body.classList.remove("detail");
    a.hidden = true;
    $("#list").hidden = false;
    document.title = "中管干部 + PSC · Civic Atlas";
    draw();
    window.scrollTo(0, scroll);
    return;
  }
  if (a.hidden) scroll = window.scrollY;
  document.body.classList.add("detail");
  $("#list").hidden = true;
  a.hidden = false;
  window.scrollTo(0, 0);
  a.innerHTML = back + "<p>Loading profile…</p>";
  try {
    const id = decodeURIComponent(hash.slice(1)),
      row = all.find((x) => x[0] === id);
    if (!row) {
      a.innerHTML = back + "<p>Profile ID not found.</p>";
      return;
    }
    const [p, o, m, w, c] = (await read("profiles-" + row[8]))[id];
    if (hash !== location.hash) return;
    document.title = p.name + " · Civic Atlas";
    const memberships = o.filter((r) => r[12] !== "cadre");
    const review = w.some((x) => x[1] === "review");
    a.innerHTML =
      back +
      "<h2>" +
      esc(p.name) +
      '</h2><p class="meta">' +
      groups[p.source_group] +
      " · " +
      esc(id) +
      "</p>" +
      (review ? '<p class="note">Identity under review. The committee record remains separate from potential cadre matches.</p>' : "") +
      ["cadre", "psc"]
        .map((key, j) => {
          const info = [
            j ? p.psc_names : "",
            p[key + "_gender"],
            p[key + "_birth_year"] ? "Birth year " + p[key + "_birth_year"] : "",
            j ? "" : p.highest_education,
          ].filter(Boolean);
          return info.length ? "<p><b>" + (j ? "Committee" : "Cadre") + " profile</b> &nbsp; " + esc(info.join(" · ")) + "</p>" : "";
        })
        .join("") +
      '<section id="career"></section>' +
      "<h3>中管干部 status evidence</h3>" +
      (m.length
        ? '<p class="sub">Evidence dates may reflect retrospective reports. They do not establish when management began.</p>' +
          m
            .map(([d, t, g, r, u]) => fact(d, g, r, t === "个人身份明文" ? "Explicit individual evidence" : "Office and contemporaneous rule", u))
            .join("")
        : "<p>No dated status record is linked to this profile. Membership alone does not establish status.</p>") +
      '<section id="memberships"><h3>Committee memberships · ' +
      memberships.length +
      "</h3>" +
      (memberships.length
        ? memberships
            .map(([g, r, t, , , , sl, sh, el, eh, proxy, fallback]) =>
              fact(
                t,
                g,
                r,
                [
                  sl ? "Start " + bounds(sl, sh) : "",
                  el ? "End " + bounds(el, eh) : "",
                  proxy === "True" ? "Proxy start" : "",
                  fallback === "True" ? "Term-end fallback" : "",
                ]
                  .filter(Boolean)
                  .join(" · ")
              )
            )
            .join("")
        : "<p>No roster memberships linked to this profile.</p>") +
      "</section>" +
      "<p>" +
      back +
      "</p>";
    showCareer(c);
  } catch {
    a.innerHTML = back + "<p>Unable to open this record. Reload to try again.</p>";
  }
}
async function loadProfiles() {
  try {
    all = await read("profiles");
    window.addEventListener("hashchange", route);
    route();
  } catch {
    $(".results").textContent = "Unable to load profiles. Reload or use the CSV download.";
  }
}
loadProfiles();
