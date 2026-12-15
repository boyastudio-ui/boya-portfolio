import { PAGE_SPECS, TAGS, applyPageTexts, applyProject, parsePage, parseScript, readPageTexts } from "./core.js";

const $ = id => document.getElementById(id);
const grid = $("grid");
const msg = $("msg");
const countEl = $("count");
const publishBtn = $("publish");
const resetBtn = $("reset");
const ROLE = { kicker: "כיתוב קטן", title: "כותרת", text: "טקסט" };

let scriptText = "";
let parsed = null;
let projects = [];     // { entry, html, page, original, state }
let pages = [];        // { url, spec, html, original, state } for the home and about pages
let icons = {};

const say = (text, isError = false) => { msg.textContent = text; msg.classList.toggle("err", isError); };

async function api(path, init) {
  const res = await fetch(path, { cache: "no-store", ...init });
  if (res.status === 401) throw new Error("אין הרשאה. צריך להתחבר מחדש דרך דף הכניסה של האתר.");
  if (!res.ok) {
    let detail = "";
    try { detail = (await res.json()).error; } catch { /* not json */ }
    throw new Error(`שגיאה ${res.status}${detail ? ": " + detail : ""}`);
  }
  return res;
}
const readText = async path => (await api("/api/file?path=" + encodeURIComponent(path))).text();

const fresh = (entry, page) => ({
  title: entry.title, client: entry.client, tags: [...entry.tags], hidden: entry.hidden, lead: page.lead,
  tiles: page.tiles.map(t => t.items.map(i => i.text)), logo: entry.logo || null, clientLogo: entry.clientLogo || null,
});
const clone = o => JSON.parse(JSON.stringify(o));
const isChanged = p => JSON.stringify(p.state) !== JSON.stringify(p.original);
const isPageChanged = pg => JSON.stringify(pg.state) !== JSON.stringify(pg.original);
const changedCount = () => projects.filter(isChanged).length + pages.filter(isPageChanged).length;

function refreshBar() {
  const n = changedCount();
  countEl.textContent = n ? `${n} פריטים שונו` : "אין שינויים";
  publishBtn.disabled = !n;
  resetBtn.disabled = !n;
  if (typeof renderList === "function" && sideList) renderList();
}

function field(labelText, value, onInput, multiline) {
  const wrap = document.createElement("label");
  wrap.className = "f";
  wrap.append(labelText);
  const el = document.createElement(multiline ? "textarea" : "input");
  if (!multiline) el.type = "text";
  el.value = value;
  if (multiline) {
    const fit = () => { el.style.height = "auto"; el.style.height = el.scrollHeight + 2 + "px"; };
    el.addEventListener("input", () => { fit(); onInput(el.value); });
    requestAnimationFrame(fit);
  } else {
    el.addEventListener("input", () => onInput(el.value));
  }
  wrap.append(el);
  return wrap;
}

function shrink(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      if (file.type === "image/svg+xml") return resolve(reader.result);
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const k = Math.min(1, 480 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/png"));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const logoSrc = v => (v && v.startsWith("data:") ? v : "/" + v);

function logoBox(titleText, s, prop, touch) {
  const root = document.createElement("div");
  root.className = "logo";
  const box = document.createElement("div");
  box.className = "box";
  const side = document.createElement("div");
  const t = document.createElement("div");
  t.className = "t";
  t.textContent = titleText;
  const pick = document.createElement("button");
  pick.type = "button";
  pick.textContent = "בחירת לוגו";
  const clear = document.createElement("button");
  clear.type = "button";
  clear.textContent = "הסרה";
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  const draw = () => {
    box.replaceChildren();
    if (s[prop]) { const i = document.createElement("img"); i.src = logoSrc(s[prop]); box.append(i); } else box.textContent = "אין לוגו";
    clear.hidden = !s[prop];
  };
  pick.addEventListener("click", () => input.click());
  clear.addEventListener("click", () => { s[prop] = null; draw(); touch(); });
  input.addEventListener("change", async () => {
    if (!input.files[0]) return;
    try { s[prop] = await shrink(input.files[0]); } catch { say("לא הצלחתי לקרוא את הקובץ הזה.", true); return; }
    draw(); touch();
  });
  side.append(t, pick, clear);
  root.append(box, side, input);
  draw();
  return root;
}

const cards = new Map();
const open = new Set();
const sideList = $("sideList");

function buildCard(p) {
  {
    const s = p.state;
    const card = document.createElement("article");
    card.className = "card";
    const touch = () => { card.classList.toggle("changed", isChanged(p)); card.classList.toggle("off", s.hidden); refreshBar(); };
    const onEdit = k => v => { s[k] = v; touch(); };

    const head = document.createElement("div");
    head.className = "head";
    const img = document.createElement("img");
    img.className = "thumb";
    img.src = "/" + p.entry.image;
    img.alt = "";
    const fields = document.createElement("div");
    fields.className = "fields";
    const hide = document.createElement("label");
    hide.className = "switch";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = s.hidden;
    cb.addEventListener("change", () => { s.hidden = cb.checked; touch(); });
    hide.append(cb, "הסתרה מהאתר");
    fields.append(field("שם הפרוייקט", s.title, onEdit("title")), field("שם הלקוח", s.client, onEdit("client")), hide);
    head.append(img, fields);

    const logos = document.createElement("div");
    logos.className = "logos";
    logos.append(logoBox("לוגו הפרוייקט", s, "logo", touch), logoBox("לוגו הלקוח", s, "clientLogo", touch));

    const chips = document.createElement("div");
    chips.className = "chips";
    TAGS.forEach(tag => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.setAttribute("aria-pressed", String(s.tags.includes(tag)));
      b.innerHTML = (icons[tag] || "") + "<span></span>";
      b.querySelector("span").textContent = tag;
      b.addEventListener("click", () => {
        const i = s.tags.indexOf(tag);
        if (i >= 0) s.tags.splice(i, 1); else s.tags.push(tag);
        b.setAttribute("aria-pressed", String(i < 0));
        touch();
      });
      chips.append(b);
    });

    const lead = field("טקסט פתיח", s.lead, onEdit("lead"), true);
    const tilesTitle = document.createElement("h4");
    tilesTitle.textContent = "טקסט לקוביות הצבעוניות";
    const tiles = document.createElement("div");
    tiles.style.display = "grid";
    tiles.style.gap = "8px";
    if (!p.page.tiles.length) {
      const e = document.createElement("div");
      e.className = "empty";
      e.textContent = "אין קוביות צבעוניות בפרוייקט הזה.";
      tiles.append(e);
    }
    p.page.tiles.forEach((tile, ti) => {
      const box = document.createElement("div");
      box.className = "tile";
      const lbl = document.createElement("div");
      lbl.className = "lbl";
      lbl.textContent = "קוביה " + (ti + 1) + (tile.color ? " (" + tile.color + ")" : "");
      box.append(lbl);
      tile.items.forEach((item, ii) => box.append(field(ROLE[item.role], s.tiles[ti][ii], v => { s.tiles[ti][ii] = v; touch(); }, true)));
      tiles.append(box);
    });

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "close-card";
    closeBtn.textContent = "סגירת הכרטיס ✕";
    closeBtn.addEventListener("click", () => { open.delete(p.entry.url); renderOpen(); });
    card.append(closeBtn, head, logos, chips, lead, tilesTitle, tiles);
    return card;
  }
}

function buildPageCard(pg) {
  const card = document.createElement("article");
  card.className = "card";
  const touch = () => { card.classList.toggle("changed", isPageChanged(pg)); refreshBar(); };
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "close-card";
  closeBtn.textContent = "סגירת הכרטיס ✕";
  closeBtn.addEventListener("click", () => { open.delete(pg.url); renderOpen(); });
  const h = document.createElement("h4");
  h.textContent = pg.spec.label;
  card.append(closeBtn, h);
  pg.spec.slots.forEach((slot, i) => {
    if (pg.state[i] == null) return;
    const long = slot.kind === "metaDesc" || pg.state[i].length > 60 || pg.state[i].includes("\n");
    card.append(field(slot.label, pg.state[i], v => { pg.state[i] = v; touch(); }, long));
  });
  touch();
  return card;
}

function renderOpen() {
  grid.replaceChildren();
  [...pages, ...projects].filter(x => open.has(x.url || x.entry.url)).forEach(x => {
    const key = x.url || x.entry.url;
    if (!cards.has(key)) cards.set(key, x.entry ? buildCard(x) : buildPageCard(x));
    grid.append(cards.get(key));
  });
  if (!open.size) {
    const n = document.createElement("div");
    n.className = "notice";
    n.textContent = "בוחרים פרוייקט מהרשימה כדי לערוך אותו. אפשר לסמן כמה פרוייקטים כדי לפתוח אותם במקביל.";
    grid.append(n);
  }
  renderList();
}

function renderList() {
  const q = $("search").value.trim().toLowerCase();
  sideList.replaceChildren();
  const heading = text => { const h = document.createElement("div"); h.className = "side-h"; h.textContent = text; sideList.append(h); };
  const pageRows = pages.filter(pg => !q || pg.spec.label.toLowerCase().includes(q));
  if (pageRows.length) heading("דפי האתר");
  pageRows.forEach(pg => {
    const url = pg.url;
    const row = document.createElement("div");
    row.className = "row" + (open.has(url) ? " open" : "") + (isPageChanged(pg) ? " changed" : "");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = open.has(url);
    cb.title = "פתיחה במקביל";
    cb.setAttribute("aria-label", "פתיחה במקביל: " + pg.spec.label);
    cb.addEventListener("change", () => { if (cb.checked) open.add(url); else open.delete(url); renderOpen(); });
    const b = document.createElement("button");
    b.type = "button";
    const t = document.createElement("span");
    t.className = "t";
    t.textContent = pg.spec.label;
    b.append(t);
    b.addEventListener("click", () => { open.clear(); open.add(url); renderOpen(); window.scrollTo({ top: 0 }); });
    row.append(cb, b);
    sideList.append(row);
  });
  if (projects.length) heading("פרוייקטים");
  projects.forEach(p => {
    const url = p.entry.url;
    const text = (p.state.title + " " + p.state.client).toLowerCase();
    if (q && !text.includes(q)) return;
    const row = document.createElement("div");
    row.className = "row" + (open.has(url) ? " open" : "") + (isChanged(p) ? " changed" : "") + (p.state.hidden ? " off" : "");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = open.has(url);
    cb.title = "פתיחה במקביל";
    cb.setAttribute("aria-label", "פתיחה במקביל: " + p.state.title);
    cb.addEventListener("change", () => { if (cb.checked) open.add(url); else open.delete(url); renderOpen(); });
    const b = document.createElement("button");
    b.type = "button";
    const t = document.createElement("span");
    t.className = "t";
    t.textContent = p.state.title;
    const c = document.createElement("span");
    c.className = "c";
    c.textContent = p.state.client + (p.state.hidden ? " · מוסתר" : "");
    b.append(t, c);
    b.addEventListener("click", () => { open.clear(); open.add(url); renderOpen(); window.scrollTo({ top: 0 }); });
    row.append(cb, b);
    sideList.append(row);
  });
}

function render() {
  cards.clear();
  const keep = [...open].filter(u => projects.some(p => p.entry.url === u) || pages.some(pg => pg.url === u));
  open.clear();
  keep.forEach(u => open.add(u));
  if (!open.size && projects.length) open.add(projects[0].entry.url);
  renderOpen();
}

async function load() {
  say("טוען את האתר…");
  scriptText = await readText("script.js");
  parsed = parseScript(scriptText);
  const m = /const tagIcons = (\{.*?\n\});/s.exec(scriptText);
  icons = m ? JSON.parse(m[1]) : {};
  const loaded = await Promise.all(parsed.entries.map(async entry => {
    try {
      const html = await readText(entry.url);
      const page = parsePage(html);
      return { entry, html, page, original: fresh(entry, page), state: clone(fresh(entry, page)) };
    } catch (e) {
      if (/404/.test(e.message)) return null; // hidden projects whose page is not part of the site
      throw e;
    }
  }));
  projects = loaded.filter(Boolean);
  pages = await Promise.all(Object.entries(PAGE_SPECS).map(async ([url, spec]) => {
    const html = await readText(url);
    const texts = readPageTexts(html, spec);
    return { url, spec, html, original: texts, state: clone(texts) };
  }));
  render();
  say("");
}

async function publish() {
  publishBtn.disabled = true;
  say("בודקת שאין שינויים חדשים באתר…");
  try {
    const latest = await readText("script.js");
    if (latest !== scriptText) throw new Error("האתר השתנה מאז שפתחת את העמוד. תרענני את העמוד ותנסי שוב (השינויים שלך עדיין לא נשמרו).");
    const lines = [...parsed.lines];
    const files = [];
    const notes = [];
    for (const p of projects.filter(isChanged)) {
      const r = applyProject({ line: lines[p.entry.index], page: p.html, current: p.entry, edit: p.state, stem: p.entry.url.replace(/\.html$/, "") });
      lines[p.entry.index] = r.line;
      if (r.changedPage) files.push({ path: p.entry.url, text: r.page });
      files.push(...r.files);
      notes.push(`${p.state.title}: ${r.notes.join(", ") || "עדכון"}`);
    }
    for (const pg of pages.filter(isPageChanged)) {
      const r = applyPageTexts(pg.html, pg.spec, pg.state);
      if (r.html !== pg.html) files.push({ path: pg.url, text: r.html });
      notes.push(`${pg.spec.label}: ${r.notes.join(", ") || "עדכון"}`);
    }
    files.push({ path: "script.js", text: lines.join(parsed.eol) });
    say("מפרסמת…");
    await api("/api/commit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "Admin: " + notes.join(" | ").slice(0, 150), files }),
    });
    say("נשמר ופורסם. האתר יתעדכן תוך כשתיים-שלוש דקות.");
    await load();
    say("נשמר ופורסם. האתר יתעדכן תוך כשתיים-שלוש דקות.");
  } catch (e) {
    say(e.message, true);
    refreshBar();
  }
}

publishBtn.addEventListener("click", publish);
$("search").addEventListener("input", renderList);
$("closeAll").addEventListener("click", () => { open.clear(); renderOpen(); });
resetBtn.addEventListener("click", () => {
  if (!confirm("לבטל את כל השינויים שלא פורסמו?")) return;
  projects.forEach(p => { p.state = clone(p.original); });
  pages.forEach(pg => { pg.state = clone(pg.original); });
  render();
});
window.addEventListener("beforeunload", e => { if (changedCount()) { e.preventDefault(); e.returnValue = ""; } });

(async () => {
  try {
    const me = await (await api("/api/me")).json();
    $("who").innerHTML = "";
    $("who").append("מחוברת כ־" + me.email + " · ");
    const out = document.createElement("a");
    out.href = "/cdn-cgi/access/logout";
    out.textContent = "יציאה";
    $("who").append(out);
    await load();
  } catch (e) {
    grid.innerHTML = "";
    const n = document.createElement("div");
    n.className = "notice";
    n.textContent = e.message;
    grid.append(n);
    say("");
  }
})();
