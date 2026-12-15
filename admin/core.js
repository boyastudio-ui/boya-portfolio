// Pure functions shared by the admin page and the local tests (no DOM access).

export const TAGS = ["מיתוג", "מיתוג אירוע", "קמפיין", "דיגיטל", "אתר", "אפליקציה", "דפוס", "AI", "שירותי מיתוג לחברות הפקה"];
const TILE_COLORS = { yellow: "צהובה", purple: "סגולה", green: "ירוקה", orange: "כתומה", black: "שחורה", pink: "ורודה", brown: "חומה", red: "אדומה", cyan: "תכלת", sand: "חולית", blue: "כחולה" };

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return ENTITIES[e.toLowerCase()] ?? m;
});
const escapeHtml = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const toText = inner => decode(inner.replace(/<br\s*\/?>/gi, "\n")).trim();
export const toHtml = text => escapeHtml(text.trim()).replace(/\r?\n/g, "<br>");
const escJs = s => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
const unescJs = s => s.replace(/\\(["\\])/g, "$1");

const STR = '"((?:[^"\\\\]|\\\\.)*)"';
const field = (line, key) => {
  const m = new RegExp("(?:^|[\\s,{])" + key + ": " + STR).exec(line);
  return m ? unescJs(m[1]) : "";
};

export function parseScript(text) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(eol);
  const entries = [];
  lines.forEach((line, index) => {
    if (!/^\s*\{\s*title:\s*"/.test(line)) return;
    const tags = JSON.parse(/tags: (\[.*?\])/.exec(line)[1]);
    entries.push({
      index, url: field(line, "url"), title: field(line, "title"), client: field(line, "client"),
      image: field(line, "image"), logo: field(line, "logo"), clientLogo: field(line, "clientLogo"),
      hidden: /(?:^|[\s,])hidden: true/.test(line), tags,
    });
  });
  return { eol, lines, entries };
}

export function parsePage(html) {
  const lead = /<p class="case-lead">(.*?)<\/p>/s.exec(html);
  const tiles = [];
  const blockRe = /<div class="case-text-content"[^>]*>(.*?)<\/div>/gs;
  let m;
  while ((m = blockRe.exec(html))) {
    const before = html.slice(Math.max(0, m.index - 400), m.index);
    const cls = [...before.matchAll(/class="([^"]*tile[^"]*)"/g)].pop();
    const mod = cls && /--(\w+)/.exec(cls[1]);
    const items = [];
    for (const e of m[1].matchAll(/<(h2|h3|p)([^>]*)>(.*?)<\/\1>/gs)) {
      items.push({ role: /kicker/.test(e[2]) ? "kicker" : e[1] === "p" ? "text" : "title", text: toText(e[3]) });
    }
    tiles.push({ color: mod ? TILE_COLORS[mod[1]] || null : null, items });
  }
  return { lead: lead ? toText(lead[1]) : "", tiles };
}

// Returns the new script line and page html for one project. Pure: nothing is written here.
export function applyProject({ line, page, current, edit, stem }) {
  const notes = [];
  const files = [];
  let outPage = page;

  const title = edit.title.trim();
  if (title !== current.title) {
    notes.push(`שם: ${current.title} ← ${title}`);
    line = line.replace(new RegExp("title: " + STR), () => `title: "${escJs(title)}"`);
    outPage = outPage.replace(/(<h1 class="case-title"[^>]*>)<bdi>.*?<\/bdi>/s, (_, a) => `${a}<bdi>${escapeHtml(title)}</bdi>`);
    outPage = outPage.replace(/(<title>).*?( \| BOYA Studio<\/title>)/s, (_, a, b) => `${a}${escapeHtml(title)}${b}`);
  }

  const client = edit.client.trim();
  if (client !== current.client) {
    notes.push(`לקוח: ${current.client} ← ${client}`);
    if (new RegExp("client: " + STR).test(line)) line = line.replace(new RegExp("client: " + STR), () => `client: "${escJs(client)}"`);
    else line = line.replace(new RegExp("title: " + STR), m => `${m}, client: "${escJs(client)}"`);
    outPage = outPage.replace(/(<dt>לקוח<\/dt><dd>)(<bdi>)?.*?(<\/bdi>)?(<\/dd>)/s, (_, a, b, c, d) => `${a}${b || ""}${escapeHtml(client)}${c || ""}${d}`);
  }

  const tags = TAGS.filter(t => edit.tags.includes(t));
  if ([...tags].sort().join("|") !== [...current.tags].sort().join("|")) {
    notes.push("שיוכים עודכנו");
    line = line.replace(/tags: \[.*?\]/, () => "tags: [" + tags.map(t => `"${escJs(t)}"`).join(", ") + "]");
  }

  if (edit.hidden !== current.hidden) {
    notes.push(edit.hidden ? "הוסתר מהאתר" : "הוצג באתר");
    line = line.replace(/,\s*hidden: true/, "");
    if (edit.hidden) line = line.replace(/, tags:/, ", hidden: true, tags:");
  }

  const lead = /(<p class="case-lead">)(.*?)(<\/p>)/s.exec(outPage);
  if (lead && edit.lead.trim() !== toText(lead[2])) {
    notes.push("טקסט פתיח עודכן");
    const start = lead.index + lead[1].length;
    outPage = outPage.slice(0, start) + toHtml(edit.lead) + outPage.slice(start + lead[2].length);
  }

  let bi = 0;
  outPage = outPage.replace(/(<div class="case-text-content"[^>]*>)(.*?)(<\/div>)/gs, (whole, open, inner, close) => {
    const i = bi++;
    const texts = edit.tiles[i];
    if (!texts) return whole;
    let ei = 0;
    const next = inner.replace(/<(h2|h3|p)([^>]*)>(.*?)<\/\1>/gs, (el, tag, attrs, body) => {
      const j = ei++;
      if (j >= texts.length || texts[j].trim() === toText(body)) return el;
      notes.push(`קוביה ${i + 1}, אלמנט ${j + 1} עודכן`);
      return `<${tag}${attrs}>${toHtml(texts[j])}</${tag}>`;
    });
    return open + next + close;
  });

  for (const [prop, suffix, label] of [["logo", "project", "הפרוייקט"], ["clientLogo", "client", "הלקוח"]]) {
    const val = edit[prop];
    const has = new RegExp(prop + ": " + STR).exec(line);
    if (val && val.startsWith("data:")) {
      const [, mime, b64] = /^data:([^;]+);base64,(.*)$/s.exec(val);
      const ext = { "image/png": "png", "image/jpeg": "jpg", "image/svg+xml": "svg", "image/webp": "webp" }[mime] || "png";
      const rel = `assets/project-logos/${stem}-${suffix}-${Date.now().toString(36)}.${ext}`;
      files.push({ path: rel, base64: b64 });
      notes.push(`לוגו ${label} הועלה`);
      line = has ? line.replace(has[0], () => `${prop}: "${rel}"`) : line.replace(", tags:", () => `, ${prop}: "${rel}", tags:`);
    } else if (!val && has) {
      notes.push(`לוגו ${label} הוסר`);
      line = line.replace(new RegExp(",\\s*" + prop + ": " + STR), "");
    }
  }

  return { line, page: outPage, files, notes, changedPage: outPage !== page };
}

// ---- Editable texts of the general pages (home, about) ----

const R = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LATIN = /([A-Za-z][A-Za-z0-9]*(?:[ .&'+\-][A-Za-z0-9]+)*|;\))/g;

export const PAGE_SPECS = {
  "index.html": {
    label: "עמוד הבית",
    slots: [
      { label: "כותרת הדף בלשונית הדפדפן", kind: "title" },
      { label: "תיאור לגוגל", kind: "metaDesc" },
      { label: "כותרת פתיחה (מילה בסוגריים מסולסלים תופיע בצבע)", tag: "h2", attr: null, nth: 0, marks: true },
      { label: "טקסט פתיחה", tag: "p", attr: 'class="intro-copy"', nth: 0 },
      { label: "כיתוב מעל העבודות", tag: "p", attr: 'class="eyebrow"', nth: 0 },
      { label: "כיתוב מעל טופס יצירת הקשר", tag: "p", attr: 'class="eyebrow"', nth: 1 },
      { label: "כותרת טופס יצירת הקשר", tag: "a", attr: 'class="contact-title"', nth: 0, marks: true },
      { label: "כותרת חלון התודה", tag: "h2", attr: 'id="thanksTitle"', nth: 0 },
      { label: "טקסט חלון התודה", tag: "p", attr: null, nth: 0 },
    ],
  },
  "about.html": {
    label: "אודות",
    slots: [
      { label: "כותרת הדף בלשונית הדפדפן", kind: "title" },
      { label: "תיאור לגוגל", kind: "metaDesc" },
      { label: "כיתוב קטן מעל הכותרת", tag: "p", attr: 'class="case-kicker"', nth: 0 },
      { label: "כותרת", tag: "h1", attr: 'class="case-title"', nth: 0 },
      { label: "פסקת פתיחה", tag: "p", attr: 'class="about-lead"', nth: 0 },
      ...[0, 1, 2, 3, 4].map(i => ({ label: "תגית " + (i + 1), tag: "li", attr: null, nth: i })),
      ...[0, 1, 2, 3].flatMap(i => [
        { label: "כותרת חלק " + (i + 1), tag: "h2", attr: 'class="about-heading"', nth: i },
        { label: "טקסט חלק " + (i + 1), tag: "p", attr: null, nth: i },
      ]),
      { label: "כותרת הקריאה לפעולה", tag: "h2", attr: 'id="about-cta-title"', nth: 0 },
      { label: "טקסט הקריאה לפעולה", tag: "p", attr: 'class="about-cta-text"', nth: 0 },
    ],
  },
};

export function richToText(inner, marks) {
  let s = inner.replace(/<span dir="ltr">(.*?)<\/span>/gs, "$1").replace(/<br\s*\/?>/gi, "\n");
  if (marks) s = s.replace(/<span>(.*?)<\/span>/gs, "{$1}");
  return decode(s).trim();
}

export function textToRich(text, marks) {
  let out = "";
  text.trim().split(LATIN).forEach((part, i) => { out += i % 2 ? `<span dir="ltr">${escapeHtml(part)}</span>` : escapeHtml(part); });
  out = out.replace(/\r?\n/g, "<br>");
  if (marks) out = out.replace(/\{(.*?)\}/gs, "<span>$1</span>");
  return out;
}

function locate(html, slot) {
  if (slot.kind === "title") {
    const m = /<title>(.*?)<\/title>/s.exec(html);
    return m && { start: m.index + 7, end: m.index + 7 + m[1].length, inner: m[1] };
  }
  if (slot.kind === "metaDesc") {
    const m = /<meta name="description" content="(.*?)">/s.exec(html);
    return m && { start: m.index + m[0].indexOf('content="') + 9, end: m.index + m[0].indexOf('content="') + 9 + m[1].length, inner: m[1] };
  }
  const open = slot.attr ? `<${slot.tag}\\s[^>]*${R(slot.attr)}[^>]*>` : `<${slot.tag}>`;
  const re = new RegExp(`(${open})(.*?)</${slot.tag}>`, "gs");
  let m, i = 0;
  while ((m = re.exec(html))) {
    if (i++ === slot.nth) return { start: m.index + m[1].length, end: m.index + m[1].length + m[2].length, inner: m[2] };
  }
  return null;
}

export function readPageTexts(html, spec) {
  return spec.slots.map(slot => {
    const f = locate(html, slot);
    if (!f) return null;
    return slot.kind ? decode(f.inner).trim() : richToText(f.inner, slot.marks);
  });
}

export function applyPageTexts(html, spec, texts) {
  const notes = [];
  let out = html;
  spec.slots.forEach((slot, i) => {
    if (texts[i] == null) return;
    const f = locate(out, slot);
    if (!f) return;
    const current = slot.kind ? decode(f.inner).trim() : richToText(f.inner, slot.marks);
    if (texts[i].trim() === current) return;
    const rich = slot.kind === "title" ? escapeHtml(texts[i].trim()) : slot.kind === "metaDesc" ? escapeHtml(texts[i].trim()).replace(/"/g, "&quot;") : textToRich(texts[i], slot.marks);
    out = out.slice(0, f.start) + rich + out.slice(f.end);
    notes.push(slot.label);
  });
  return { html: out, notes };
}
