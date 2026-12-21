const area = location.pathname.includes("/directory/") ? "directory" : location.pathname.includes("/cadres/") ? "cadres" : "atlas";
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const text = (node) => node?.innerText?.trim().replace(/\s+/g, " ") || "";
const short = (v, n) => Array.from(v).slice(0, n).join("").slice(0, n);
const visible = (node) => node.getClientRects().length > 0;
const root = document.createElement("div");
document.body.append(root);
const shadow = root.attachShadow({ mode: "open" });
shadow.innerHTML = `<style>
*{box-sizing:border-box}
dialog{margin:0 0 0 auto;width:min(478px,100%);max-width:100%;height:100dvh;max-height:100dvh;border:0;padding:26px;background:#fcfcf9;color:#193d35;box-shadow:-15px 0 60px #0a2d2726;font:15px/1.5 DM,system-ui,sans-serif;overflow:auto;overflow-wrap:anywhere}
dialog::backdrop{background:#102d2959}
header,nav{display:flex;align-items:center;gap:10px}header{justify-content:space-between}
h2{font:500 29px/1.15 Source,Georgia,serif;margin:18px 0 10px}
button,select,input,textarea{font:inherit;color:inherit;border:1px solid #bfcec6;border-radius:8px;background:white;padding:10px 12px}
button{cursor:pointer;font-size:14px;font-weight:650}button:hover{border-color:#12584c}
button:disabled{opacity:.6}header button{padding:3px 10px;font-size:21px}
button.primary{background:#12584c;color:white;width:100%;padding:13px}
nav{border-bottom:1px solid #cddad3;margin:17px 0;gap:20px}
nav button{border:0;background:none;border-radius:0;padding:8px 0}
nav button[aria-pressed=true]{border-bottom:3px solid #12584c}
label{display:block;font-size:14px;font-weight:600;margin:16px 0 6px}
input,select,textarea{display:block;width:100%}
textarea{min-height:116px;resize:vertical}
small,p{color:#51665f;font-size:14px}small{font-size:12px;letter-spacing:.04em}
blockquote,article{margin:14px 0;padding:15px;background:#eaf2ec;border-radius:10px;white-space:pre-wrap}
article{background:white;border:1px solid #d6e1da}article p{margin:6px 0}
a{color:#12584c}
[role=alert]{color:#923f24;margin:12px 0}
</style><dialog aria-labelledby="edit-title"><header><small>CIVIC ATLAS &nbsp; / &nbsp; ENHANCE</small><button aria-label="Close">×</button></header><h2 id="edit-title"></h2><nav><button>Suggest edit</button><button>Edits</button></nav><div id="body"></div><div role="alert"></div></dialog>`;
const $ = (s) => shadow.querySelector(s),
  dialog = $("dialog"),
  body = $("#body"),
  tabs = [...shadow.querySelectorAll("nav button")];
$("header button").onclick = () => dialog.close();
const storage = "atlas.edit.receipts.v1";
function receipts() {
  try {
    return JSON.parse(localStorage.getItem(storage) || "[]");
  } catch {
    return [];
  }
}
let context,
  serial = 0,
  form,
  receipt,
  pending = false;
const button = (label, fn, cls = "") => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "ae-btn " + cls;
  b.textContent = label;
  b.onclick = fn;
  return b;
};
function page() {
  let hash = location.hash.slice(1);
  if (!hash && area === "directory") hash = "US";
  if (area === "atlas") hash = /^record\/\d{4}-\d\d-\d\d$/.test(hash) ? hash : ["epa", "search"].includes(hash.split("/")[0]) ? "EPA" : "collections";
  if (area === "directory") hash = hash.replace(/^(WG|US)\/([a-f0-9]{16})\/[012]$/, "$1/$2");
  if (area === "cadres") hash = hash.split("?")[0] || "people";
  if (!hash || /invite|token|secret/i.test(hash) || hash.length > 360) return null;
  return area + ":" + hash;
}
function openEditor(section = "", current = "", history = false) {
  const key = page();
  if (!key || pending) return;
  const h =
    [...document.querySelectorAll(".ae-tools")].find(visible)?.previousElementSibling ||
    [...document.querySelectorAll("article h2, h1")].find(visible);
  const subject =
    key === "atlas:collections"
      ? "Civic Atlas collections"
      : area === "atlas" && key === "atlas:EPA"
        ? "Civic Atlas · EPA"
        : area === "directory" && key.match(/^directory:(WG|US)\/[a-f0-9]{16}$/)
          ? text(document.querySelector("#profile h1")) + " · " + text(document.querySelector("#profile .flag"))
          : text(h) || "Civic Atlas";
  context = { page: key, subject: short(subject, 240), section: short(section, 170), current: short(current, 1700) };
  $("#edit-title").textContent = context.subject;
  form = document.createElement("form");
  form.innerHTML =
    (section || current ? "<blockquote><b>" + esc(context.section) + "</b>\n" + esc(context.current) + "</blockquote>" : "") +
    '<label for="kind">What would you like to suggest?</label><select id="kind"><option>Correction</option><option>Missing information</option><option>New source</option><option>New variable</option></select>' +
    '<label for="suggestion">What should change and why?</label><textarea id="suggestion" required minlength="8" maxlength="2000" placeholder="Describe the issue or missing information."></textarea>' +
    '<label for="source">Public source URL · optional</label><input type="url" id="source" maxlength="700" placeholder="https://…" pattern="https?://.+">' +
    "<p>Send only public information. Leave out family details and private links. A maintainer screens suggestions before S² investigates. Only reviewed decisions are public.</p>" +
    '<button class="primary">Submit suggestion</button>';
  receipt = null;
  form.oninput = () => {
    receipt = null;
  };
  form.onsubmit = submit;
  dialog.showModal();
  show(history);
}
async function call(path, payload) {
  let base = "http://127.0.0.1:18765";
  if (!["http://localhost:4173", "http://127.0.0.1:4173"].includes(location.origin)) {
    const catalog = await fetch("/assets/biography-workbench/catalog.json", { cache: "no-store", signal: AbortSignal.timeout(9000) });
    base = (await catalog.json()).relay;
    if (!/^https:\/\/[a-z0-9-]+\.gradio\.live$/.test(base)) throw Error();
  }
  const response = await fetch(base + "/edits" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error || "Request failed");
  return data;
}
async function submit(e) {
  e.preventDefault();
  if (pending) return;
  const ctx = context;
  const issue = { ...ctx, kind: $("#kind").value, suggestion: $("#suggestion").value.trim(), source: $("#source").value.trim() };
  if (issue.suggestion.length < 8) {
    $("[role=alert]").textContent = "Please include at least eight characters.";
    return;
  }
  receipt ??= Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) => n.toString(16).padStart(2, "0")).join("");
  const token = receipt;
  const btn = $("form button");
  $("header button").disabled = true;
  pending = true;
  btn.disabled = true;
  btn.textContent = "Sending…";
  form.querySelectorAll("input,textarea,select").forEach((x) => (x.disabled = true));
  tabs.forEach((t) => (t.disabled = true));
  try {
    const data = await call("", { ...issue, receipt: token });
    let stored = false;
    try {
      localStorage.setItem(
        storage,
        JSON.stringify([{ page: ctx.page, receipt: token }, ...receipts().filter((x) => x.receipt !== token)].slice(0, 200))
      );
      stored = true;
    } catch {}
    if (dialog.open) {
      ++serial;
      tabs[0].setAttribute("aria-pressed", "false");
      tabs[1].setAttribute("aria-pressed", "true");
      body.innerHTML =
        "<article><b>Suggestion received</b><p>Reference " +
        esc(data.id) +
        "</p><p>" +
        esc(data.state) +
        " · Awaiting maintainer screening.</p><p>" +
        (stored
          ? "Open Edits on this page in the same browser to track your suggestion."
          : "Browser storage is unavailable. Keep the reference above.") +
        '</p></article><button class="primary">View edits</button>';
      $("article + button").onclick = () => show(true);
      receipt = null;
      form.reset();
      $("[role=alert]").textContent = "";
    }
  } catch (error) {
    $("[role=alert]").textContent =
      "Submission unconfirmed. " +
      (error.message === "Failed to fetch" ? "Check your connection." : error.message) +
      " Retry here with the same details.";
  } finally {
    $("header button").disabled = false;
    pending = false;
    btn.disabled = false;
    btn.textContent = "Submit suggestion";
    form.querySelectorAll("input,textarea,select").forEach((x) => (x.disabled = false));
    tabs.forEach((t) => (t.disabled = false));
  }
}
function card(r) {
  const v = r.review;
  return (
    "<article><b>" +
    esc(r.state) +
    "</b> · " +
    new Date(r.updated * 1000).toLocaleDateString() +
    (r.issue ? "<p>" + esc(r.issue.section || r.issue.kind) + "</p>" + esc(r.issue.suggestion) : "") +
    (v
      ? "<p><b>" +
        esc(v.section) +
        "</b></p>" +
        (v.before ? "<p>Previous · " + esc(v.before) + "</p>" : "") +
        (v.after ? "<p>Accepted · " + esc(v.after) + "</p>" : "") +
        "<p>" +
        esc(v.note) +
        "</p>" +
        (/^https?:\/\//.test(v.source) ? '<a href="' + esc(v.source) + '" rel="noopener noreferrer" target="_blank">Evidence ↗</a>' : "")
      : "") +
    "<p><small>" +
    esc(r.id) +
    "</small></p></article>"
  );
}
async function show(history) {
  const ticket = ++serial;
  tabs.forEach((t, i) => t.setAttribute("aria-pressed", String(i === Number(history))));
  $("[role=alert]").textContent = "";
  dialog.scrollTop = 0;
  if (!history) {
    body.replaceChildren(form);
    return;
  }
  body.textContent = "Checking edit history…";
  const { page } = context;
  try {
    const { edits } = await call("/history", { page });
    const mine = await Promise.allSettled(
      receipts()
        .filter((r) => r.page === page)
        .slice(0, 10)
        .map((r) => call("/status", r))
    );
    if (ticket !== serial) return;
    body.innerHTML =
      "<b>Your recent suggestions</b><p>Private to this browser. S² findings need maintainer review before publication.</p>" +
      (mine.map((x) => (x.status === "fulfilled" ? card(x.value) : "<p>Receipt unavailable.</p>")).join("") || "<p>No receipts on this device.</p>") +
      "<hr><b>Reviewed edits</b><p>Accepted corrections may precede the next dataset release.</p>" +
      (edits.map(card).join("") || "<p>No published decisions for this page.</p>");
  } catch {
    if (ticket !== serial) return;
    body.textContent = "History is temporarily unavailable.";
  }
  if (ticket === serial) {
    const refresh = document.createElement("button");
    refresh.textContent = "Refresh";
    refresh.onclick = () => show(true);
    body.append(refresh);
  }
}
tabs[0].onclick = () => show(false);
tabs[1].onclick = () => show(true);
window.addEventListener("hashchange", () => dialog.close());
dialog.addEventListener("cancel", (e) => {
  if (pending) e.preventDefault();
});
const style = document.createElement("style");
style.textContent = `
.ae-tools{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 17px}
button.ae-btn{display:inline-flex;align-items:center;justify-content:center;background:#fff;color:#12584c;border:1px solid #b8d0c5;border-radius:20px;padding:7px 14px;min-height:32px;width:auto;font:600 13px/1.25 DM,system-ui,sans-serif;cursor:pointer;box-shadow:none}
button.ae-btn:hover,button.ae-btn:focus-visible{background:#e1f0e8;border-color:#12584c}
button.ae-pencil{font-size:17px;padding:5px;min-width:32px;align-self:flex-start}
.ae-editable{position:relative;padding-right:42px!important}
.ae-editable>button.ae-pencil{position:absolute;right:2px;top:3px}
`;
document.head.append(style);
function attach() {
  const key = page();
  if (!key) return;
  const selector =
    area === "directory"
      ? "#profile h1,#browse h1,.frame h1"
      : area === "cadres"
        ? "article h2,#organizations h1,.intro h1"
        : key === "atlas:EPA"
          ? ".hero h1"
          : key === "atlas:collections"
            ? "#home-collections h2"
            : ".profile h1";
  const title = [...document.querySelectorAll(selector)].find(visible);
  if (!title) return;
  if (!title.nextElementSibling?.classList.contains("ae-tools")) {
    const bar = document.createElement("div");
    bar.className = "ae-tools";
    bar.append(
      button("✎  Suggest edit", () => openEditor()),
      button("Edits", () => openEditor("", "", true))
    );
    title.after(bar);
  }
  for (const link of document.querySelectorAll(".successionList .holder,#organizations .orgrows .entry")) {
    if (link.parentElement.classList.contains("ae-editable") || !visible(link)) continue;
    const wrap = document.createElement("div");
    wrap.className = "ae-editable";
    const office = text(link.closest(".successionList")?.querySelector("h2")) || "Roster entry";
    const selected = text(link).replace(/→$/, "").trim();
    const ref = link.getAttribute("href") || "";
    const edit = button("✎", () => openEditor(office, selected + (ref ? " · " + ref : "")), "ae-pencil");
    edit.setAttribute("aria-label", "Suggest edit · " + short(selected, 100));
    edit.title = "Suggest edit";
    link.before(wrap);
    wrap.append(link, edit);
  }
  const rows =
    area === "directory"
      ? "#profile .entry,#profile .post"
      : area === "cadres"
        ? "article .fact"
        : ".reading .field,.reading .prose,main .split .field";
  if (area === "atlas" && key === "atlas:EPA") return;
  for (const row of document.querySelectorAll(rows)) {
    if (row.classList.contains("ae-editable") || !visible(row)) continue;
    const value = text(row);
    const section =
      text(row.closest(".block,section")?.querySelector("h2,h3")) ||
      text(row.parentElement.previousElementSibling?.matches("h2,h3") ? row.parentElement.previousElementSibling : null) ||
      "Record";
    const b = button("✎", () => openEditor(section, value), "ae-pencil");
    b.title = "Suggest edit";
    b.setAttribute("aria-label", "Suggest edit · " + short(value, 100));
    row.classList.add("ae-editable");
    row.append(b);
  }
}
let frame;
function schedule() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(attach);
}
new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
window.addEventListener("hashchange", schedule);
schedule();
