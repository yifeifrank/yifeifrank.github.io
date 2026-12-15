const bodies = {
  psc: ["PSC", "Provincial Party standing committees", "地方党委常委会", "5,922 memberships", "31 provincial-level regions"],
  cc: ["CC", "Central Committee", "中央委员会", "3,178 memberships", "Full and alternate members"],
  ccdi: ["CCDI", "Central Commission for Discipline Inspection", "中央纪律检查委员会", "1,066 memberships", "Members and leadership"],
  politburo: ["Politburo", "Politburo and Standing Committee", "中央政治局及其常委会", "191 memberships", "Includes Standing Committee roles"],
  managed: ["中管干部", "Centrally managed officials", "中管干部研究名录", "23,756 profiles", "385 dated status records · 322 linked profiles"],
};
const terms = "一 二 三 四 五 六 七 八 九 十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十".split(" ").map((n) => "第" + n + "届");
const cn = new Intl.Collator("zh-CN");
const cache = new Map();
const kind = (r) => (r.evidence_class === "个人身份明文" ? "Explicit evidence" : "Office and rule");
const role = (r) => (r.role === "standing" ? "政治局常委" : r.title);
const perPage = 25;
function download(rows, cols, name) {
  const csv = [cols, ...rows.map((r) => cols.map((k) => r[k]))]
    .map((row) => row.map((x) => '"' + x.replaceAll('"', '""') + '"').join(","))
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\uFEFF" + csv + "\r\n"], { type: "text/csv;charset=utf-8" }));
  link.download = name + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
export async function showOrganizations(root, hash, { read, esc, fmt, icon }) {
  const [path, query] = hash.slice(1).split("?"),
    id = path.split("/")[1],
    param = new URLSearchParams(query),
    isCadre = id === "managed",
    legacyEvidence = ["year", "evidence", "link"].some((k) => param.has(k)),
    view = param.get("view") || (legacyEvidence ? "evidence" : "profiles"),
    managed = isCadre && view === "evidence",
    unlinked = isCadre && view === "unlinked",
    directory = isCadre && !managed && !unlinked,
    key = directory ? "directory" : unlinked ? "unlinked" : id;
  const card = (key) => {
    const [abbr, name, zh, count, note] = bodies[key];
    return (
      '<a class="orgcard" href="#organizations/' +
      key +
      '"><div class="orgline"><strong>' +
      abbr +
      "</strong>" +
      icon("right", 22) +
      "</div><h3>" +
      name +
      '</h3><div lang="zh">' +
      (key === "managed" ? "中管干部研究名录 · 按单位、姓名和证据浏览" : zh) +
      '</div><div class="orgfoot"><b>' +
      count +
      "</b><span>" +
      note +
      "</span></div></a>"
    );
  };
  if (!Object.hasOwn(bodies, id)) {
    document.title = "Organizations · Civic Atlas";
    root.innerHTML =
      '<div class="kicker">China &nbsp; / &nbsp; 中管干部 + PSC</div><h1>Organizations</h1><p>Browse committee rosters, the full cadre collection and dated evidence of central management.</p><h2>Party committees</h2><div class="orggrid">' +
      ["psc", "cc", "ccdi", "politburo"].map(card).join("") +
      "</div><h2>Cadre collection</h2>" +
      card("managed") +
      '<p class="sub">The collection includes officeholders whose 中管干部 status is still unverified.</p>';
    return;
  }
  const [, name, zh] = bodies[id];
  document.title = name + " · Civic Atlas";
  root.innerHTML =
    '<a href="#organizations">← Organizations</a><h1>' +
    name +
    '</h1><div class="orgzh" lang="zh">' +
    zh +
    "</div>" +
    (isCadre
      ? '<div role="navigation" class="cadre-tabs" aria-label="Cadre collection">' +
        [
          ["profiles", "Profiles", "23,756"],
          ["evidence", "Status records", "385"],
          ["unlinked", "Unlinked appointments", "12,241"],
        ]
          .map(
            ([value, label, n]) =>
              '<a href="#organizations/managed' +
              (value === "profiles" ? "" : "?view=" + value) +
              '"' +
              (value === (directory ? "profiles" : view) ? ' aria-current="page"' : "") +
              ">" +
              label +
              " <b>" +
              n +
              "</b></a>"
          )
          .join("") +
        "</div>"
      : "") +
    '<div id="roster"><p>Loading records…</p></div>';
  if (!cache.has(key)) {
    const [cols, rows, roles] = await read("roster-" + key);
    const records = rows.map((values) => Object.fromEntries(cols.map((k, i) => [k, values[i]])));
    if (directory) for (const r of records) r.jobs = r.position_ids ? r.position_ids.split("|").map((k) => roles[k]) : [];
    cache.set(key, { cols, records });
  }
  if (location.hash !== hash) return;
  const { cols, records } = cache.get(key);
  const panel = root.querySelector("#roster");
  const info = directory
    ? "All profiles in the 中管干部 research collection, including 2,566 also in committee rosters. Only 322 have linked, dated evidence of central management. Each row shows one matching appointment when available. Evidence applies to the person and may concern a different role."
    : unlinked
      ? "These appointment records have no assigned profile. The same name can appear more than once. Dates refer to the reported appointment or observation."
      : managed
        ? "These dates describe evidence, including retrospective reports. Explicit evidence names the official. Office-based assessments combine a contemporaneous rule with a position held at the time. The 41 unlinked records have no assigned profile."
        : id === "psc"
          ? "Choose a province or municipality to browse its terms. Term numbers refer to each region’s own congresses."
          : "Choose a term to see its roster. A person who served multiple terms can appear more than once.";
  const keys = directory
    ? ["organization", "status", "collection"]
    : unlinked
      ? ["organization"]
      : managed
        ? ["organization", "year", "evidence", "link"]
        : id === "psc"
          ? ["province", "term"]
          : ["term", "role"];
  const labels = {
    organization: "All organizations",
    status: "All evidence levels",
    collection: "All cadre profiles",
    province: "All regions",
    year: "All evidence years",
    term: "All terms",
    evidence: "All evidence types",
    link: "All profile links",
    role: "All roles",
  };

  panel.innerHTML =
    '<p class="orginfo">' +
    info +
    '</p><div class="orgtools"><input type="search" maxlength="120" aria-label="Search roster" placeholder="Search name, organization or role">' +
    keys.map((k) => '<select data-key="' + k + '" aria-label="' + labels[k] + '"></select>').join("") +
    '<button class="reset">Reset</button></div><div class="orgline totals"><div aria-live="polite"></div><button class="export">' +
    icon("down") +
    ' Export CSV</button></div><div class="orgrows"></div><div class="pager"><button>← Previous</button><span></span><button>Next →</button></div>';
  const el = (s) => panel.querySelector(s),
    input = el("input"),
    select = (k) => el('[data-key="' + k + '"]');
  input.value = (param.get("q") || "").slice(0, 120);
  const get = (r, k) =>
    k === "collection"
      ? r.source_group === "both"
        ? "Also on committee rosters"
        : "Cadre collection only"
      : k === "status"
        ? Number(r.management_records)
          ? "Dated status evidence"
          : "No linked status evidence"
        : k === "year"
          ? r.as_of.slice(0, 4)
          : k === "link"
            ? r.integrated_id
              ? "Linked"
              : "Unlinked"
            : k === "role"
              ? role(r)
              : k === "evidence"
                ? kind(r)
                : r[k];
  function options(k, selected) {
    const base = k === "term" && id === "psc" && select("province").value ? records.filter((r) => r.province === select("province").value) : records;
    const values = [...new Set(directory && k === "organization" ? base.flatMap((r) => r.jobs.map((j) => j[0])) : base.map((r) => get(r, k)))].sort(
      k === "term" ? (a, b) => terms.indexOf(b) - terms.indexOf(a) : k === "year" ? (a, b) => b.localeCompare(a) : cn.compare
    );
    select(k).replaceChildren(new Option(labels[k], ""), ...values.map((v) => new Option(v, v)));
    select(k).value = values.includes(selected) ? selected : "";
  }
  keys.forEach((k) => options(k, param.get(k)));
  const sorted = [...records].sort(
    (a, b) =>
      (directory
        ? Number(!!Number(b.management_records)) - Number(!!Number(a.management_records))
        : unlinked
          ? cn.compare(a.organization, b.organization)
          : managed
            ? b.as_of.localeCompare(a.as_of)
            : terms.indexOf(b.term) - terms.indexOf(a.term) || cn.compare(a.province, b.province)) || cn.compare(a.name, b.name)
  );
  let page = Math.max(1, parseInt(param.get("page"), 10) || 1),
    filtered;
  const profileMatches = new Map();
  function row(r) {
    if (directory) {
      const job = profileMatches.get(r.integrated_id);
      const year = r.cadre_birth_year || r.psc_birth_year;
      const badge = Number(r.management_records) ? "Dated evidence" : "No linked evidence";
      return (
        '<a class="entry" data-profile href="#' +
        encodeURIComponent(r.integrated_id) +
        '"><span><b>' +
        esc(r.name) +
        '</b><span class="sub">' +
        (year ? "b. " + esc(year) + " · " : "") +
        (r.source_group === "both" ? "Both collections" : "Cadre only") +
        "</span></span><span>" +
        (job ? esc(job[0]) + '<span class="sub">' + esc(job[1]) + "</span>" : '<span class="sub">No linked appointment</span>') +
        '</span><span class="sub">' +
        badge +
        "</span>" +
        icon("right") +
        "</a>"
      );
    }
    if (unlinked) {
      const dates = [r.start_date, r.end_date].filter(Boolean).join(" – ");
      return (
        '<div class="entry unlinked"><span><b>' +
        esc(r.name) +
        '</b><span class="sub">Unlinked</span></span><span>' +
        esc(r.organization) +
        '<span class="sub">' +
        esc(r.title) +
        "</span></span><span>" +
        esc(
          r.start_date && r.end_date
            ? dates
            : r.start_date
              ? "Start " + r.start_date
              : r.end_date
                ? "End " + r.end_date
                : r.observation_date || "Undated"
        ) +
        "</span></div>"
      );
    }
    const main =
      "<span><b>" +
      esc(r.name) +
      '</b><span class="sub">' +
      esc(managed ? kind(r) : r.term) +
      "</span></span><span>" +
      esc(r.organization) +
      '<span class="sub">' +
      esc(r.title) +
      "</span></span>";
    const extra = managed ? r.as_of : id === "psc" ? r.province : "View profile";
    if (!r.integrated_id) {
      const url = r.urls.split(" ")[0];
      return (
        '<div class="entry unlinked">' +
        main +
        "<span>" +
        esc(extra) +
        '<span class="sub">Unlinked</span></span>' +
        (url ? '<a target="_blank" rel="noopener noreferrer" href="' + esc(url) + '">Source ↗</a>' : "") +
        "</div>"
      );
    }
    return (
      '<a data-profile class="entry" href="#' +
      encodeURIComponent(r.integrated_id) +
      '">' +
      main +
      "<span>" +
      esc(extra) +
      "</span>" +
      icon("right") +
      "</a>"
    );
  }
  function draw() {
    const q = input.value.trim().toLowerCase(),
      params = new URLSearchParams();
    if (managed || unlinked) params.set("view", managed ? "evidence" : "unlinked");
    if (q) params.set("q", input.value);
    for (const k of keys) if (select(k).value) params.set(k, select(k).value);
    profileMatches.clear();
    filtered = directory
      ? sorted.filter((r) => {
          if (["status", "collection"].some((k) => params.has(k) && get(r, k) !== params.get(k))) return false;
          const byName = !q || [r.name, r.integrated_id, r.psc_names].join(" ").toLowerCase().includes(q);
          const org = params.get("organization");
          const match = r.jobs.find(([g, t]) => (!org || org === g) && (byName || (g + " " + t).toLowerCase().includes(q)));
          if (!match && (org || !byName)) return false;
          profileMatches.set(r.integrated_id, match);
          return true;
        })
      : sorted.filter(
          (r) =>
            keys.every((k) => !params.has(k) || get(r, k) === params.get(k)) &&
            (!q || [r.name, r.organization, r.title, r.integrated_id, r.province].join(" ").toLowerCase().includes(q))
        );
    const total = filtered.length,
      last = Math.max(1, Math.ceil(total / perPage));
    page = Math.min(page, last);
    if (page > 1) params.set("page", page);
    const href = "#organizations/" + id + (params.size ? "?" + params : "");
    if (location.hash !== href) history.replaceState(null, "", href);
    const ids = new Set(filtered.map((r) => r.integrated_id).filter(Boolean));
    el(".totals div").textContent = directory
      ? fmt(total) +
        (total === 1 ? " profile" : " profiles") +
        " · " +
        fmt(filtered.filter((r) => Number(r.management_records)).length) +
        " with dated evidence"
      : unlinked
        ? fmt(total) + (total === 1 ? " unlinked appointment" : " unlinked appointments")
        : fmt(total) +
          (managed ? (total === 1 ? " status record" : " status records") : total === 1 ? " membership" : " memberships") +
          " · " +
          fmt(ids.size) +
          (ids.size === 1 ? " linked profile" : " linked profiles");
    el(".export").disabled = !total;
    el(".orgrows").innerHTML = total
      ? filtered
          .slice((page - 1) * perPage, page * perPage)
          .map(row)
          .join("")
      : "<p>No matching records. Try a different filter or reset.</p>";
    el(".pager").style.display = last === 1 ? "none" : "flex";
    el(".pager span").textContent = page + " / " + last;
    el(".pager button").disabled = page === 1;
    el(".pager button:last-child").disabled = page === last;
  }
  input.oninput = () => {
    page = 1;
    draw();
  };
  for (const k of keys)
    select(k).onchange = () => {
      if (k === "province") options("term", "");
      page = 1;
      draw();
    };
  el(".reset").onclick = () => {
    input.value = "";
    keys.forEach((k) => options(k, ""));
    page = 1;
    draw();
  };
  el(".export").onclick = () => download(filtered, cols, directory ? "cadre-profiles" : unlinked ? "unlinked-appointments" : id + "-records");
  panel.querySelectorAll(".pager button").forEach(
    (b, i) =>
      (b.onclick = () => {
        page += i ? 1 : -1;
        draw();
        el(".totals").scrollIntoView();
      })
  );
  draw();
}
