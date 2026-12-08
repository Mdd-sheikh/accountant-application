// Turns a photo or scan of a signature on paper into a clean, transparent PNG:
// removes the paper (even with uneven lighting or shadows), keeps the ink in its
// original colour and crops to the signature. Runs entirely in the browser.

const MAX_SIDE = 1400;   // keep big phone photos fast
const BLOCK = 24;        // size of the area used to estimate the paper colour

const loadImage = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read this image")); };
  img.src = url;
});

const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

// paper brightness per pixel: bright "paper" level of each block, smoothly scaled back up
const paperLevel = (lum, w, h) => {
  const bw = Math.max(1, Math.ceil(w / BLOCK));
  const bh = Math.max(1, Math.ceil(h / BLOCK));
  const small = document.createElement("canvas");
  small.width = bw; small.height = bh;
  const sctx = small.getContext("2d");
  const sd = sctx.createImageData(bw, bh);
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      const hist = new Uint16Array(256);
      let n = 0;
      for (let y = by * BLOCK; y < Math.min(h, (by + 1) * BLOCK); y++) {
        for (let x = bx * BLOCK; x < Math.min(w, (bx + 1) * BLOCK); x++) { hist[lum[y * w + x]]++; n++; }
      }
      // 85th percentile: the paper, not the ink
      let acc = 0, level = 255;
      for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * 0.85) { level = v; break; } }
      const i = (by * bw + bx) * 4;
      sd.data[i] = sd.data[i + 1] = sd.data[i + 2] = level; sd.data[i + 3] = 255;
    }
  }
  sctx.putImageData(sd, 0, 0);
  const big = document.createElement("canvas");
  big.width = w; big.height = h;
  const bctx = big.getContext("2d");
  bctx.imageSmoothingEnabled = true; bctx.imageSmoothingQuality = "high";
  bctx.drawImage(small, 0, 0, w, h);
  return bctx.getImageData(0, 0, w, h).data;
};

/** @returns {Promise<Blob>} a transparent, cropped PNG of just the signature */
export const removeSignatureBackground = async (file) => {
  const img = await loadImage(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h);    // transparent PNGs become white first
  ctx.drawImage(img, 0, 0, w, h);
  const src = ctx.getImageData(0, 0, w, h);
  const d = src.data;

  const lum = new Uint8ClampedArray(w * h);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) lum[p] = luma(d[i], d[i + 1], d[i + 2]);
  const paper = paperLevel(lum, w, h);

  let minX = w, minY = h, maxX = -1, maxY = -1, inkPixels = 0;
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    const bg = Math.max(paper[i], 60);
    const ink = (bg - lum[p]) / bg;                       // 0 = paper, 1 = black
    // below ~10% darker than the paper is noise, above ~38% is solid ink
    const a = Math.min(1, Math.max(0, (ink - 0.1) / 0.28));
    if (a <= 0) { d[i + 3] = 0; continue; }
    // un-mix the white paper from edge pixels so the pen colour stays true
    for (let c = 0; c < 3; c++) {
      const v = (d[i + c] - bg * (1 - a)) / a;
      d[i + c] = v < 0 ? 0 : v > 255 ? 255 : v;
    }
    d[i + 3] = Math.round(a * 255);
    if (a > 0.35) {
      inkPixels++;
      const x = p % w, y = (p - x) / w;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  if (inkPixels < 30 || maxX < 0) throw new Error("No signature found in this image. Try a clearer photo with dark ink on white paper.");

  ctx.putImageData(src, 0, 0);
  const pad = Math.round(Math.max(maxX - minX, maxY - minY) * 0.04) + 4;
  const sx = Math.max(0, minX - pad), sy = Math.max(0, minY - pad);
  const sw = Math.min(w, maxX + pad) - sx, sh = Math.min(h, maxY + pad) - sy;
  const out = document.createElement("canvas");
  out.width = sw; out.height = sh;
  out.getContext("2d").drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);

  return new Promise((resolve, reject) => out.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create the image"))), "image/png"));
};
