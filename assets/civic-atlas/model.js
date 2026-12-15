export const chronology = "https://www.epa.gov/history/chronology-epa-administrators";
export const bios = "https://www.epa.gov/history/epas-administrators";
export const columns = {
  role: "Office",
  start: "Start date",
  end: "End date",
  prior: "Previous listed role",
  education: "Education level",
};
export const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export function enrich(term, archive) {
  const roles = archive?.result.codebook.occupation_experiences || [];
  const i = roles.findIndex((x) => x.position_title === "Administrator" && x.organization_name.includes("Environmental Protection Agency"));
  const before = roles[i - 1];
  return {
    ...term,
    profile: archive?.result.paragraphs ? archive.result : null,
    role: term.acting ? "Acting EPA Administrator" : "EPA Administrator",
    end: term.end || "Present (snapshot)",
    prior: before ? before.position_title + " · " + before.organization_name : "",
    education: archive?.result.codebook.education_attainment || "",
    roles,
    hash: archive?.archive_provenance.sha256,
  };
}
export function lookup(data, q) {
  const clean = normalize(q),
    words = clean.split(" ").filter(Boolean);
  const years = words.filter((w) => /^(19|20)\d\d$/.test(w));
  const names = data.filter((t) => {
    const parts = normalize(t.name).split(" ");
    return (
      parts.filter((w) => w.length > 2).some((w) => words.includes(w)) &&
      (words.length === 1 || words.includes(parts.at(-1)) || words.includes("gorsuch"))
    );
  });
  const full = names.filter((t) => words.includes(normalize(t.name).split(" ")[0]));
  const filtered = full.length
    ? full
    : names.length
      ? names
      : data.filter(
          (t) =>
            normalize(t.name).includes(clean) ||
            !clean ||
            ((years.length || words.some((w) => ["epa", "administrators", "administrator"].includes(w))) &&
              words.every(
                (w) =>
                  "who which served as in the acting head led was is of from to administrators epa administrator us all during and between ran"
                    .split(" ")
                    .includes(w) || years.includes(w)
              ))
        );
  return filtered.filter(
    (t) =>
      (!words.includes("acting") || t.acting) &&
      (!years.length || (+t.start.slice(0, 4) <= Math.max(...years) && +(parseInt(t.end) || 2026) >= Math.min(...years)))
  );
}
// CSV input is stricter than interactive search. Never guess an identity by surname.
export function match(data, name, start) {
  const key = normalize(name);
  return data.filter((t) => {
    const parts = normalize(t.name).split(" ");
    const aliases = [normalize(t.name), parts[0] + " " + parts.at(-1)];
    if (t.section === "gorsuch") aliases.push("anne gorsuch", "anne burford");
    return aliases.includes(key) && (!start || t.start === start);
  });
}
export function parseRows(input) {
  const rows = [];
  let row = [],
    field = "",
    quote = false;
  input = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i <= input.length; i++) {
    const c = input[i] ?? "\n";
    if (c === '"') {
      if (quote && input[i + 1] === '"') {
        field += '"';
        i++;
      } else quote = !quote;
    } else if (!quote && (c === "," || c === "\t" || c === "\n")) {
      row.push(field.trim());
      field = "";
      if (c === "\n") {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else field += c;
  }
  if (quote) throw Error("A quoted field is missing its closing quote.");
  if (!rows.length) throw Error("Add names or upload a CSV first.");
  const h = rows[0].map(normalize),
    col = h.findIndex((v) => ["name", "full name", "person", "officeholder"].includes(v));
  if (col !== -1) rows.shift();
  if (!rows.length || rows.length > 1000) throw Error("Use 1–1,000 data rows.");
  if (col === -1 && rows.some((r) => r.length > 1)) throw Error("Include a name header for multi-column input.");
  return rows.map((r, i) => {
    const name = r[Math.max(col, 0)] || "";
    if (!name || name.length > 120) throw Error("Check the name in data row " + (i + 1) + ".");
    return {
      name,
      id: (col >= 0 && r[h.indexOf("id")]) || String(i + 1),
      start: col >= 0 ? r[h.indexOf("start")] || "" : "",
    };
  });
}
export function csv(rows) {
  return rows
    .map((r) =>
      r
        .map((v) => {
          let s = String(v ?? "");
          if (/^\s*[=+@-]/.test(s)) s = "'" + s;
          return '"' + s.replaceAll('"', '""') + '"';
        })
        .join(",")
    )
    .join("\r\n");
}
