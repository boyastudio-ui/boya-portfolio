// Gallery model: the gallery (and cover) of a project page parsed into an inert DOM that can be edited,
// then serialized back into the page. Only used in the browser.

import { toHtml, toText } from "./core.js";

function balancedInner(html, openRe, tag) {
  const m = openRe.exec(html);
  if (!m) return null;
  const innerStart = m.index + m[0].length;
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, "g");
  re.lastIndex = innerStart;
  let depth = 1, t;
  while ((t = re.exec(html))) {
    depth += t[1] ? -1 : 1;
    if (depth === 0) return { innerStart, innerEnd: t.index };
  }
  return null;
}

export const galleryRange = html => balancedInner(html, /<section class="case-gallery[^"]*"[^>]*>/, "section");
export const coverRange = html => balancedInner(html, /<div class="case-cover[^"]*"[^>]*>/, "div");

const inertRoot = inner => {
  const doc = document.implementation.createHTMLDocument("");
  const root = doc.createElement("div");
  root.innerHTML = inner;
  return root;
};

export function makeModel(html) {
  const g = galleryRange(html);
  const c = coverRange(html);
  const root = inertRoot(g ? html.slice(g.innerStart, g.innerEnd) : "");
  const cover = inertRoot(c ? html.slice(c.innerStart, c.innerEnd) : "");
  return { root, cover, hasGallery: !!g, hasCover: !!c, tileEls: [...root.querySelectorAll(".case-text-content")] };
}

export const blocksOf = model => [...model.root.children];
export const mediaIn = el => [...(el.matches("img,video") ? [el] : []), ...el.querySelectorAll("img,video")];

export function mediaInfo(el) {
  if (el.tagName === "IMG") return { kind: "image", src: el.getAttribute("src") || "", alt: el.getAttribute("alt") || "", poster: "" };
  const s = el.querySelector("source");
  return { kind: "video", src: (s && s.getAttribute("src")) || el.getAttribute("src") || "", alt: el.getAttribute("aria-label") || "", poster: el.getAttribute("poster") || "" };
}

export function blockSummary(el) {
  if (el.matches("p.case-story")) return "פסקת טקסט";
  const media = mediaIn(el);
  const imgs = media.filter(m => m.tagName === "IMG").length;
  const vids = media.length - imgs;
  const tiles = el.matches(".case-text-content") || el.querySelector(".case-text-content") ? 1 : 0;
  const parts = [];
  if (imgs) parts.push(imgs === 1 ? "תמונה" : imgs + " תמונות");
  if (vids) parts.push(vids === 1 ? "וידאו" : vids + " סרטונים");
  if (tiles) parts.push("קובייה עם טקסט");
  return parts.join(" + ") || "בלוק";
}

export function setAlt(el, text) {
  if (el.tagName === "IMG") el.setAttribute("alt", text);
  else el.setAttribute("aria-label", text);
}

export function moveBlock(model, index, dir) {
  const kids = blocksOf(model);
  const other = kids[index + dir];
  if (!other) return false;
  if (dir < 0) model.root.insertBefore(kids[index], other);
  else model.root.insertBefore(other, kids[index]);
  return true;
}

export function moveBlockTo(model, from, to) {
  const kids = blocksOf(model);
  if (from === to || !kids[from] || !kids[to]) return;
  if (from < to) model.root.insertBefore(kids[from], kids[to].nextSibling);
  else model.root.insertBefore(kids[from], kids[to]);
}

export const removeBlock = (model, index) => blocksOf(model)[index]?.remove();

export function removeMedia(root, el) {
  let parent = el.parentElement;
  el.remove();
  while (parent && parent !== root && !parent.children.length) {
    const up = parent.parentElement;
    parent.remove();
    parent = up;
  }
}

const doc = el => el.ownerDocument;

export function makeMedia(d, info, alt, className) {
  if (info.kind === "image") {
    const img = d.createElement("img");
    if (className) img.className = className;
    img.setAttribute("src", info.path);
    img.setAttribute("width", info.width);
    img.setAttribute("height", info.height);
    img.setAttribute("loading", "lazy");
    img.setAttribute("decoding", "async");
    img.setAttribute("alt", alt || "");
    return img;
  }
  const v = d.createElement("video");
  if (className) v.className = className;
  for (const a of ["autoplay", "muted", "loop", "playsinline"]) v.setAttribute(a, "");
  v.setAttribute("preload", "metadata");
  v.setAttribute("poster", info.poster);
  v.setAttribute("aria-label", alt || "");
  const s = d.createElement("source");
  s.setAttribute("src", info.path);
  s.setAttribute("type", "video/mp4");
  v.append(s);
  return v;
}

export function replaceMedia(el, info) {
  const cur = mediaInfo(el);
  if (cur.kind === info.kind) {
    if (info.kind === "image") {
      el.setAttribute("src", info.path);
      el.setAttribute("width", info.width);
      el.setAttribute("height", info.height);
    } else {
      let s = el.querySelector("source");
      if (!s) { s = doc(el).createElement("source"); s.setAttribute("type", "video/mp4"); el.append(s); }
      s.setAttribute("src", info.path);
      el.removeAttribute("src");
      el.setAttribute("poster", info.poster);
    }
    return el;
  }
  const next = makeMedia(doc(el), info, cur.alt, el.getAttribute("class") || "");
  el.replaceWith(next);
  return next;
}

// Inserts a full-width block after the given top-level block (or at the end when index is -1).
export function addBlock(model, index, info, alt) {
  const d = model.root.ownerDocument;
  const el = makeMedia(d, info, alt, "case-wide");
  const kids = blocksOf(model);
  const after = index >= 0 ? kids[index] : kids[kids.length - 1];
  const ws = d.createTextNode("\n        ");
  if (after) { after.after(ws, el, d.createTextNode("\n        ")); } else { model.root.append(ws, el, d.createTextNode("\n      ")); }
}

export function applyTileTexts(model, newTexts, origTexts) {
  model.tileEls.forEach((el, i) => {
    const els = [...el.querySelectorAll("h2,h3,p")];
    els.forEach((e, j) => {
      const next = newTexts[i]?.[j];
      if (next != null && next.trim() !== (origTexts[i]?.[j] ?? "").trim() && toText(e.innerHTML) !== next.trim()) e.innerHTML = toHtml(next);
    });
  });
}

export function applyModel(html, model) {
  let out = html;
  if (model.hasGallery) {
    const g = galleryRange(out);
    out = out.slice(0, g.innerStart) + model.root.innerHTML + out.slice(g.innerEnd);
  }
  if (model.hasCover) {
    const c = coverRange(out);
    out = out.slice(0, c.innerStart) + model.cover.innerHTML + out.slice(c.innerEnd);
  }
  return out;
}

// ---- New block layouts ("grid") ----

export const PALETTE = [
  { name: "ורוד", bg: "#f9c7d4", fg: "#5b2433" },
  { name: "צהוב", bg: "#ffba16", fg: "#3b2d00" },
  { name: "תכלת", bg: "#badbe4", fg: "#183143" },
  { name: "מנטה", bg: "#b7ddd7", fg: "#253a38" },
  { name: "סגול", bg: "#6865a8", fg: "#ffffff" },
  { name: "כתום", bg: "#ff9f14", fg: "#ffffff" },
  { name: "קורל", bg: "#f05171", fg: "#ffffff" },
  { name: "שחור", bg: "#171719", fg: "#ffffff" },
];

export const LAYOUTS = [
  { id: "full", label: "תמונה או וידאו ברוחב מלא", media: 1 },
  { id: "two", label: "שתי תמונות זו לצד זו", media: 2 },
  { id: "three", label: "שלוש תמונות בשורה", media: 3 },
  { id: "grid4", label: "גריד של 4 תמונות (2×2)", media: 4, imagesOnly: true },
  { id: "imgTileR", label: "תמונה משמאל וקובייה צבעונית מימין", media: 1 },
  { id: "tileImgR", label: "קובייה צבעונית משמאל ותמונה מימין", media: 1 },
  { id: "story", label: "פסקת טקסט גדולה", media: 0 },
];

function makeTile(d, index) {
  const palette = PALETTE[index];
  const tile = d.createElement("div");
  tile.className = "case-mosaic-text case-editorial-small";
  tile.setAttribute("data-new-tile", "");
  tile.setAttribute("data-pal", String(index));
  tile.style.background = palette.bg;
  tile.style.color = palette.fg;
  const c = d.createElement("div");
  c.className = "case-text-content";
  const h = d.createElement("h3");
  h.textContent = "כותרת";
  const p = d.createElement("p");
  p.textContent = "טקסט קצר.";
  c.append(h, p);
  tile.append(c);
  return tile;
}

export function makeLayoutBlock(d, layoutId, infos) {
  const m = (info, cls) => makeMedia(d, info, "", cls);
  const row = children => { const r = d.createElement("div"); r.className = "case-editorial"; r.append(...children); return r; };
  switch (layoutId) {
    case "full": return m(infos[0], "case-wide");
    case "two": return row(infos.map(i => m(i, "case-editorial-half")));
    case "three": return row(infos.map(i => m(i, "case-editorial-small")));
    case "grid4": { const g = d.createElement("div"); g.className = "case-grid"; g.append(...infos.map(i => m(i, ""))); return g; }
    case "imgTileR": return row([m(infos[0], "case-editorial-large"), makeTile(d, 0)]);
    case "tileImgR": return row([makeTile(d, 2), m(infos[0], "case-editorial-large")]);
    case "story": { const p = d.createElement("p"); p.className = "case-story"; p.textContent = "הטקסט שלכם כאן."; return p; }
    default: throw new Error("unknown layout " + layoutId);
  }
}

export function insertBlockAfter(model, index, el) {
  const d = model.root.ownerDocument;
  const kids = blocksOf(model);
  const after = index >= 0 ? kids[index] : kids[kids.length - 1];
  if (after) after.after(d.createTextNode("\n        "), el, d.createTextNode("\n        "));
  else model.root.append(d.createTextNode("\n        "), el, d.createTextNode("\n      "));
}

// Tiles created in this session (not part of the original page); their text is edited directly in the DOM.
export const newTilesIn = (model, blk) => [...blk.querySelectorAll(".case-text-content")].filter(t => !model.tileEls.includes(t));
export const isNewTile = el => el.closest("[data-new-tile]");

export const storyOf = el => el.matches?.("p.case-story") ? el : null;
export const storyToText = inner => toText(inner.replace(/<strong>(.*?)<\/strong>/gs, "**$1**"));
export const textToStory = text => toHtml(text).replace(/\*\*(.+?)\*\*/gs, "<strong>$1</strong>");

export function setTileColor(blk, index) {
  const tile = blk.querySelector("[data-new-tile]");
  if (tile) { tile.style.background = PALETTE[index].bg; tile.style.color = PALETTE[index].fg; tile.setAttribute("data-pal", String(index)); }
}

export function markBlocks(model, on) {
  blocksOf(model).forEach((el, i) => { if (on) el.setAttribute("data-blk", String(i)); else el.removeAttribute("data-blk"); });
}
