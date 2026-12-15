import { PAGE_SPECS, TAGS, applyPageTexts, applyProject, parsePage, parseScript, readPageTexts, toHtml } from "./core.js";
import { LAYOUTS, PALETTE, addBlock, applyModel, applyTileTexts, blockSummary, blocksOf, insertBlockAfter, makeLayoutBlock, makeModel, markBlocks, mediaIn, mediaInfo, moveBlock, moveBlockTo, newTilesIn, removeBlock, removeMedia, replaceMedia, setAlt, setTileColor, storyToText, textToStory } from "./gallery.js";
import { blobToBase64, processImage, processVideo, uid } from "./media.js";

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
  tiles: page.tiles.map(t => t.items.map(i => i.text)), logo: entry.logo || null, clientLogo: entry.clientLogo || null, galleryRev: 0,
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

// ---- Live preview of the page being edited ----
const layoutEl = $("layout");
const frame = $("pvFrame");
const stage = $("pvStage");
let activeKey = null;
let lastRendered = null;
let previewTimer = 0;
let deviceW = 1280;

function previewHtmlFor(key) {
  const p = projects.find(x => x.entry.url === key);
  let html;
  if (p) {
    applyTileTexts(p.model, p.state.tiles, p.original.tiles);
    const r = applyProject({ line: parsed.lines[p.entry.index], page: p.html, current: p.entry, edit: { ...p.state, tiles: p.original.tiles }, stem: "preview" });
    markBlocks(p.model, true);
    html = applyModel(r.page, p.model);
    markBlocks(p.model, false);
    for (const [path, item] of p.pending) html = html.split(path).join(item.url);
  } else {
    const pg = pages.find(x => x.url === key);
    html = applyPageTexts(pg.html, pg.spec, pg.state).html;
  }
  return html.replace("<head>", `<head><base href="${location.origin}/"><style>[data-blk].pv-hl{outline:4px solid #f05171!important;outline-offset:-4px}</style>`);
}

function fitPreview() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w) return;
  const k = w / deviceW;
  frame.style.width = deviceW + "px";
  frame.style.height = h / k + "px";
  frame.style.transform = `scale(${k})`;
}
new ResizeObserver(fitPreview).observe(stage);

function renderPreviewNow() {
  if (!layoutEl.classList.contains("with-preview") || !activeKey) return;
  let y = 0;
  if (lastRendered === activeKey) { try { y = frame.contentWindow.scrollY || 0; } catch { y = 0; } }
  lastRendered = activeKey;
  const p = projects.find(x => x.entry.url === activeKey);
  $("pvTitle").textContent = p ? p.state.title : (pages.find(x => x.url === activeKey)?.spec.label || "");
  frame.onload = () => {
    try {
      const w = frame.contentWindow;
      const restore = () => w.scrollTo(0, y);
      restore();
      setTimeout(restore, 300);
      w.document.addEventListener("click", e => {
        e.preventDefault();
        const b = e.target.closest("[data-blk]");
        if (b) focusEditorBlock(Number(b.getAttribute("data-blk")));
      }, true);
    } catch { /* preview is best effort */ }
  };
  if (frame.dataset.blob) URL.revokeObjectURL(frame.dataset.blob);
  const blobUrl = URL.createObjectURL(new Blob([previewHtmlFor(activeKey)], { type: "text/html" }));
  frame.dataset.blob = blobUrl;
  frame.src = blobUrl;
  fitPreview();
}

function schedulePreview() { clearTimeout(previewTimer); previewTimer = setTimeout(renderPreviewNow, 700); }

function setActive(key) {
  if (activeKey === key) return;
  activeKey = key;
  renderPreviewNow();
}

function highlightBlock(key, i, scroll) {
  if (key !== activeKey) return;
  try {
    const d = frame.contentDocument;
    d.querySelectorAll(".pv-hl").forEach(e => e.classList.remove("pv-hl"));
    const el = d.querySelector(`[data-blk="${i}"]`);
    if (!el) return;
    el.classList.add("pv-hl");
    if (scroll) el.scrollIntoView({ block: "center", behavior: "smooth" });
  } catch { /* not loaded yet */ }
}

function focusEditorBlock(i) {
  const box = cards.get(activeKey)?.querySelector(`.blk[data-i="${i}"]`);
  if (!box) return;
  box.scrollIntoView({ block: "center", behavior: "smooth" });
  box.classList.remove("flash");
  void box.offsetWidth;
  box.classList.add("flash");
}

$("pvToggle").addEventListener("click", () => { layoutEl.classList.toggle("with-preview"); renderPreviewNow(); });
$("pvDesktop").addEventListener("click", () => { deviceW = 1280; $("pvDesktop").classList.add("on"); $("pvMobile").classList.remove("on"); fitPreview(); });
$("pvMobile").addEventListener("click", () => { deviceW = 390; $("pvMobile").classList.add("on"); $("pvDesktop").classList.remove("on"); fitPreview(); });
if (window.innerWidth < 1250) layoutEl.classList.remove("with-preview");

function buildCard(p) {
  {
    const s = p.state;
    const card = document.createElement("article");
    card.className = "card";
    const touch = () => { card.classList.toggle("changed", isChanged(p)); card.classList.toggle("off", s.hidden); refreshBar(); if (activeKey === p.entry.url) schedulePreview(); };
    card.addEventListener("pointerdown", () => setActive(p.entry.url));
    card.addEventListener("focusin", () => setActive(p.entry.url));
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
    card.append(closeBtn, head, logos, chips, lead, tilesTitle, tiles, buildGallery(p, touch));
    return card;
  }
}

function pickFile(accept, onFile) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = accept;
  input.addEventListener("change", () => { if (input.files[0]) onFile(input.files[0]); });
  input.click();
}

function buildGallery(p, touch) {
  const wrap = document.createElement("section");
  wrap.className = "gal";
  const mediaDir = (() => {
    const first = [...mediaIn(p.model.root), ...mediaIn(p.model.cover)].map(el => mediaInfo(el).src).find(s => /\//.test(s) && !/^(https?:)?\/\//.test(s));
    const dir = first ? first.slice(0, first.lastIndexOf("/")) : "";
    return dir && !dir.includes("__") ? dir : "assets/uploads/" + p.entry.url.replace(/\.html$/, "");
  })();
  const thumbSrc = path => p.pending.get(path)?.url || "/" + path;
  const changed = () => { p.state.galleryRev++; touch(); draw(); };

  // Prepares a chosen file: resize/recompress, remember it for the next publish, return the info the markup needs.
  async function ingest(file) {
    say("מעבדת את הקובץ…");
    try {
      const isVideo = file.type.startsWith("video/");
      if (isVideo) {
        const v = await processVideo(file);
        const name = "up-" + uid();
        const path = `${mediaDir}/${name}.mp4`;
        const posterPath = `${mediaDir}/${name}-poster.jpg`;
        p.pending.set(path, { blob: file, commitPath: `incoming/${mediaDir.replaceAll("/", "__")}__${name}.${v.ext}`, url: URL.createObjectURL(file) });
        p.pending.set(posterPath, { blob: v.poster, commitPath: posterPath, url: URL.createObjectURL(v.poster) });
        say("");
        return { kind: "video", path, poster: posterPath, width: v.width, height: v.height };
      }
      const img = await processImage(file);
      const path = `${mediaDir}/up-${uid()}.${img.ext}`;
      p.pending.set(path, { blob: img.blob, commitPath: path, url: URL.createObjectURL(img.blob) });
      say(`התמונה הוקטנה ל־${img.width}×${img.height} (${(img.blob.size / 1024).toFixed(0)}KB).`);
      return { kind: "image", path, width: img.width, height: img.height };
    } catch (e) {
      say(e.message, true);
      return null;
    }
  }

  function mediaRow(root, el, canRemove) {
    const info = mediaInfo(el);
    const row = document.createElement("div");
    row.className = "m";
    const th = document.createElement(info.kind === "video" ? "video" : "img");
    th.className = "mt";
    if (info.kind === "video") {
      th.muted = true;
      th.preload = "metadata";
      th.src = thumbSrc(info.src);
      if (info.poster) th.poster = thumbSrc(info.poster);
    } else {
      th.src = thumbSrc(info.src);
      th.alt = "";
    }
    const side = document.createElement("div");
    side.className = "ms";
    const alt = document.createElement("input");
    alt.type = "text";
    alt.value = info.alt;
    alt.placeholder = info.kind === "video" ? "תיאור הוידאו (לנגישות)" : "תיאור התמונה (לנגישות)";
    alt.addEventListener("input", () => { setAlt(el, alt.value); p.state.galleryRev++; touch(); });
    const btns = document.createElement("div");
    btns.className = "mb";
    const rep = document.createElement("button");
    rep.type = "button";
    rep.textContent = "החלפה";
    rep.addEventListener("click", () => pickFile("image/*,video/mp4,video/quicktime,video/webm", async f => {
      const r = await ingest(f);
      if (r) { replaceMedia(el, r); changed(); }
    }));
    btns.append(rep);
    if (canRemove) {
      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "הסרה";
      del.addEventListener("click", () => { removeMedia(root, el); changed(); });
      btns.append(del);
    }
    side.append(alt, btns);
    row.append(th, side);
    return row;
  }

  function addButton(label, index) {
    const wrapAdd = document.createElement("div");
    wrapAdd.className = "addrow";
    const sel = document.createElement("select");
    LAYOUTS.forEach(l => { const o = document.createElement("option"); o.value = l.id; o.textContent = l.label; sel.append(o); });
    const b = document.createElement("button");
    b.type = "button";
    b.className = "add";
    b.textContent = label;
    b.addEventListener("click", () => {
      const layout = LAYOUTS.find(l => l.id === sel.value);
      const place = infos => { insertBlockAfter(p.model, index, makeLayoutBlock(p.model.root.ownerDocument, layout.id, infos)); changed(); };
      if (!layout.media) { place([]); return; }
      const input = document.createElement("input");
      input.type = "file";
      input.multiple = layout.media > 1;
      input.accept = layout.imagesOnly ? "image/*" : "image/*,video/mp4,video/quicktime,video/webm";
      input.addEventListener("change", async () => {
        const files = [...input.files];
        if (files.length !== layout.media) { say(`הסידור "${layout.label}" דורש בדיוק ${layout.media} קבצים. נבחרו ${files.length}.`, true); return; }
        const infos = [];
        for (const f of files) { const r = await ingest(f); if (!r) return; infos.push(r); }
        place(infos);
      });
      input.click();
    });
    wrapAdd.append(sel, b);
    return wrapAdd;
  }

  function draw() {
    wrap.replaceChildren();
    const h = document.createElement("h4");
    h.textContent = "גלריית הפרוייקט (תמונות וסרטונים)";
    const note = document.createElement("div");
    note.className = "gnote";
    note.textContent = "אפשר להחליף ולהסיר תמונות וסרטונים, לשנות את סדר הבלוקים בגרירה או בחיצים, ולהוסיף תמונה או וידאו חדשים כבלוק ברוחב מלא. תמונות מוקטנות אוטומטית. סרטונים עד 20MB מכווצים אוטומטית אחרי הפרסום. כדאי לבדוק את הדף באתר אחרי שינוי מבנה.";
    wrap.append(h, note);
    if (p.model.hasCover && mediaIn(p.model.cover).length) {
      const cov = document.createElement("div");
      cov.className = "blk";
      const t = document.createElement("div");
      t.className = "bt";
      t.textContent = "תמונת הכיסוי";
      cov.append(t);
      mediaIn(p.model.cover).forEach(el => cov.append(mediaRow(p.model.cover, el, false)));
      wrap.append(cov);
    }
    const kids = blocksOf(p.model);
    kids.forEach((blk, i) => {
      const box = document.createElement("div");
      box.className = "blk";
      box.dataset.i = String(i);
      box.addEventListener("mouseenter", () => highlightBlock(p.entry.url, i, false));
      const top = document.createElement("div");
      top.className = "bt";
      const handle = document.createElement("span");
      handle.className = "handle";
      handle.textContent = "⠿";
      handle.title = "גרירה לשינוי סדר";
      handle.draggable = true;
      handle.addEventListener("dragstart", e => { e.dataTransfer.setData("text/plain", String(i)); e.dataTransfer.setDragImage(box, 10, 10); });
      box.addEventListener("dragover", e => { e.preventDefault(); box.classList.add("over"); });
      box.addEventListener("dragleave", () => box.classList.remove("over"));
      box.addEventListener("drop", e => {
        e.preventDefault();
        box.classList.remove("over");
        const from = Number(e.dataTransfer.getData("text/plain"));
        if (Number.isInteger(from) && from !== i) { moveBlockTo(p.model, from, i); changed(); }
      });
      const label = document.createElement("span");
      label.textContent = `בלוק ${i + 1}: ${blockSummary(blk)}`;
      label.style.cursor = "pointer";
      label.title = "הצגה בתצוגה המקדימה";
      label.addEventListener("click", () => highlightBlock(p.entry.url, i, true));
      const ctr = document.createElement("span");
      ctr.className = "bc";
      const mk = (text, fn, disabled) => { const b = document.createElement("button"); b.type = "button"; b.textContent = text; b.disabled = !!disabled; b.addEventListener("click", fn); return b; };
      ctr.append(
        mk("↑", () => { if (moveBlock(p.model, i, -1)) changed(); }, i === 0),
        mk("↓", () => { if (moveBlock(p.model, i, 1)) changed(); }, i === kids.length - 1),
        mk("מחיקת בלוק", () => { if (confirm("למחוק את כל הבלוק הזה מהדף?")) { removeBlock(p.model, i); changed(); } }),
      );
      top.append(handle, label, ctr);
      box.append(top);
      const media = mediaIn(blk);
      media.forEach(el => box.append(mediaRow(p.model.root, el, true)));
      newTilesIn(p.model, blk).forEach(tile => {
        const tbox = document.createElement("div");
        tbox.className = "tile";
        const lbl = document.createElement("div");
        lbl.className = "lbl";
        lbl.textContent = "קובייה חדשה";
        const colors = document.createElement("select");
        PALETTE.forEach((c, ci) => { const o = document.createElement("option"); o.value = ci; o.textContent = "צבע: " + c.name; colors.append(o); });
        const cur = Number(blk.querySelector("[data-new-tile]")?.getAttribute("data-pal") ?? 0);
        colors.value = String(cur);
        colors.addEventListener("change", () => { setTileColor(blk, Number(colors.value)); changed(); });
        tbox.append(lbl, colors);
        tile.querySelectorAll("h2,h3,p").forEach(el => tbox.append(field(el.tagName === "P" ? "טקסט" : "כותרת", el.textContent, v => { el.innerHTML = toHtml(v); p.state.galleryRev++; touch(); })));
        box.append(tbox);
      });
      if (blk.matches("p.case-story")) {
        box.append(field("טקסט (**מודגש** בין כוכביות כפולות)", storyToText(blk.innerHTML), v => { blk.innerHTML = textToStory(v); p.state.galleryRev++; touch(); }, true));
      }
      if (!media.length) {
        const e = document.createElement("div");
        e.className = "empty";
        e.textContent = "בלוק טקסט בלבד (הטקסט נערך למעלה).";
        box.append(e);
      }
      box.append(addButton("הוספת בלוק אחרי הבלוק הזה", i));
      wrap.append(box);
    });
    if (!kids.length) wrap.append(addButton("הוספת בלוק", -1));
  }
  draw();
  return wrap;
}

function buildPageCard(pg) {
  const card = document.createElement("article");
  card.className = "card";
  const touch = () => { card.classList.toggle("changed", isPageChanged(pg)); refreshBar(); if (activeKey === pg.url) schedulePreview(); };
  card.addEventListener("pointerdown", () => setActive(pg.url));
  card.addEventListener("focusin", () => setActive(pg.url));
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
  const keys = [...open];
  if (!keys.includes(activeKey)) activeKey = null;
  if (!activeKey && keys.length) activeKey = keys[0];
  renderPreviewNow();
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
      return { entry, html, page, original: fresh(entry, page), state: clone(fresh(entry, page)), model: makeModel(html), pending: new Map() };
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
    const uploads = [];
    const notes = [];
    for (const p of projects.filter(isChanged)) {
      let edit = p.state;
      if (p.state.galleryRev) {
        applyTileTexts(p.model, p.state.tiles, p.original.tiles);
        edit = { ...p.state, tiles: p.original.tiles };
      }
      const r = applyProject({ line: lines[p.entry.index], page: p.html, current: p.entry, edit, stem: p.entry.url.replace(/\.html$/, "") });
      lines[p.entry.index] = r.line;
      let outPage = r.page;
      if (p.state.galleryRev) {
        outPage = applyModel(outPage, p.model);
        for (const [path, item] of p.pending) {
          if (outPage.includes(path)) uploads.push(item);
        }
      }
      if (outPage !== p.html) files.push({ path: p.entry.url, text: outPage });
      files.push(...r.files);
      notes.push(`${p.state.title}: ${r.notes.join(", ") || (p.state.galleryRev ? "עדכון גלריה" : "עדכון")}`);
    }
    for (const pg of pages.filter(isPageChanged)) {
      const r = applyPageTexts(pg.html, pg.spec, pg.state);
      if (r.html !== pg.html) files.push({ path: pg.url, text: r.html });
      notes.push(`${pg.spec.label}: ${r.notes.join(", ") || "עדכון"}`);
    }
    files.push({ path: "script.js", text: lines.join(parsed.eol) });
    const post = body => api("/api/commit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    // large videos go one per request so the server never holds several at once
    const videos = uploads.filter(u => u.commitPath.startsWith("incoming/"));
    const small = uploads.filter(u => !u.commitPath.startsWith("incoming/"));
    for (const [i, v] of videos.entries()) {
      say(`מעלה וידאו ${i + 1} מתוך ${videos.length}…`);
      await post({ message: "Admin: upload video", files: [{ path: v.commitPath, base64: await blobToBase64(v.blob) }] });
    }
    for (const u of small) files.push({ path: u.commitPath, base64: await blobToBase64(u.blob) });
    say("מפרסמת…");
    await post({ message: "Admin: " + notes.join(" | ").slice(0, 150), files });
    say(videos.length ? "נשמר ופורסם. סרטונים חדשים מכווצים אוטומטית, ולכן יופיעו באתר אחרי כחמש דקות." : "נשמר ופורסם. האתר יתעדכן תוך כשתיים-שלוש דקות.");
    const keepMsg = msg.textContent;
    await load();
    say(keepMsg);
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
  projects.forEach(p => { p.state = clone(p.original); p.model = makeModel(p.html); p.pending.clear(); });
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
