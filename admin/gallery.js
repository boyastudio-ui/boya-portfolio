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
