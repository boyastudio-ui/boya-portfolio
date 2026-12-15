// Browser-side media preparation: images are resized and recompressed, videos get a poster frame.

export const IMG_MAX_EDGE = 2400;
export const IMG_TARGET_BYTES = 1.2 * 1024 * 1024;
export const VIDEO_MAX_BYTES = 20 * 1024 * 1024;

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

const toBlob = (canvas, type, quality) => new Promise(resolve => canvas.toBlob(resolve, type, quality));

function draw(bitmap, scale) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bitmap.width * scale));
  c.height = Math.max(1, Math.round(bitmap.height * scale));
  c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
  return c;
}

function hasAlpha(bitmap) {
  const c = draw(bitmap, Math.min(1, 96 / Math.max(bitmap.width, bitmap.height)));
  const data = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

export async function processImage(file) {
  if (file.type === "image/gif") throw new Error("קבצי GIF לא נתמכים. אפשר להעלות וידאו במקום.");
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error("לא הצלחתי לקרוא את התמונה. נסי JPG, PNG או WebP."); }
  let scale = Math.min(1, IMG_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const alpha = /png|webp|svg/.test(file.type) && hasAlpha(bitmap);
  let canvas = draw(bitmap, scale);
  let blob;
  if (alpha) {
    blob = await toBlob(canvas, "image/png");
    for (let i = 0; i < 4 && blob.size > 2.5 * 1024 * 1024; i++) {
      scale *= 0.8;
      canvas = draw(bitmap, scale);
      blob = await toBlob(canvas, "image/png");
    }
  } else {
    for (let round = 0; round < 4; round++) {
      let q = 0.85;
      blob = await toBlob(canvas, "image/jpeg", q);
      while (blob.size > IMG_TARGET_BYTES && q > 0.6) { q -= 0.07; blob = await toBlob(canvas, "image/jpeg", q); }
      if (blob.size <= IMG_TARGET_BYTES) break;
      scale *= 0.85;
      canvas = draw(bitmap, scale);
    }
  }
  return { blob, width: canvas.width, height: canvas.height, ext: alpha ? "png" : "jpg" };
}

export async function processVideo(file) {
  if (file.size > VIDEO_MAX_BYTES) {
    throw new Error(`הוידאו גדול מ־${VIDEO_MAX_BYTES / 1024 / 1024}MB (${(file.size / 1024 / 1024).toFixed(1)}MB). כדאי לקצר אותו או לכווץ אותו לפני ההעלאה.`);
  }
  const url = URL.createObjectURL(file);
  try {
    const v = document.createElement("video");
    v.muted = true;
    v.preload = "auto";
    v.playsInline = true;
    v.src = url;
    await new Promise((resolve, reject) => {
      v.onloadeddata = resolve;
      v.onerror = () => reject(new Error("לא הצלחתי לקרוא את הוידאו. נסי MP4."));
      setTimeout(() => reject(new Error("הוידאו לא נטען. נסי קובץ MP4.")), 20000);
    });
    v.currentTime = Math.min(0.5, (v.duration || 1) / 2);
    await new Promise(resolve => { v.onseeked = resolve; setTimeout(resolve, 3000); });
    const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * k);
    c.height = Math.round(v.videoHeight * k);
    c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
    const poster = await toBlob(c, "image/jpeg", 0.8);
    return { poster, width: v.videoWidth, height: v.videoHeight, ext: (file.name.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4" };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = reject;
    r.onload = () => resolve(String(r.result).split(",")[1] || "");
    r.readAsDataURL(blob);
  });
}
