import { findNearestColor, labDistanceSq, rgbToLab } from './colorScience';
import { PaletteColor } from './types';

export interface PosterizedMap {
  width: number;
  height: number;
  /** Index into activeEnabledPalette for each pixel */
  colorIdx: Int16Array;
  /** PaletteColor ID for each pixel */
  palette: PaletteColor[];
  /** Connected-component region ID (0..regionCount-1) per pixel */
  regionIds: Int32Array;
  regionCount: number;
  /** 1 = Subject, 0 = Background */
  subjectMask: Uint8Array;
  /** Distance (in poster pixels) from nearest color-zone boundary */
  zoneBoundaryDist: Float32Array;
  /** Signed distance (in poster pixels) from Subject/Background boundary: >0 inside subject, <0 in background */
  subjectSignedDist: Float32Array;
  /** Smooth tangent angle (radians) following color-zone boundaries (for contour andamento) */
  contourTangentAngle: Float32Array;
  /** Smooth tangent angle (radians) following subject silhouette (for echo waves background) */
  echoTangentAngle: Float32Array;
}

/**
 * Downsamples RGBA buffer into a clean working buffer with box-averaging.
 */
function downsampleRgba(
  src: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(dstW * dstH * 4);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;

  for (let y = 0; y < dstH; y++) {
    const y0 = Math.floor(y * scaleY);
    const y1 = Math.max(y0 + 1, Math.min(srcH, Math.ceil((y + 1) * scaleY)));
    for (let x = 0; x < dstW; x++) {
      const x0 = Math.floor(x * scaleX);
      const x1 = Math.max(x0 + 1, Math.min(srcW, Math.ceil((x + 1) * scaleX)));
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          const idx = (sy * srcW + sx) * 4;
          r += src[idx];
          g += src[idx + 1];
          b += src[idx + 2];
          count++;
        }
      }
      const o = (y * dstW + x) * 4;
      out[o] = Math.round(r / count);
      out[o + 1] = Math.round(g / count);
      out[o + 2] = Math.round(b / count);
      out[o + 3] = 255;
    }
  }
  return out;
}

/**
 * Fast edge-preserving bilateral filter pass to flatten photo textures into clean poster zones.
 */
function bilateralPosterPass(
  src: Uint8ClampedArray,
  w: number,
  h: number,
  radius: number,
  sigmaColor: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  const inv2SigmaC2 = 1 / (2 * sigmaColor * sigmaColor);
  const inv2SigmaS2 = 1 / (2 * radius * radius);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ci = (y * w + x) * 4;
      const cr = src[ci];
      const cg = src[ci + 1];
      const cb = src[ci + 2];

      let sr = 0;
      let sg = 0;
      let sb = 0;
      let wSum = 0;

      const y0 = Math.max(0, y - radius);
      const y1 = Math.min(h - 1, y + radius);
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w - 1, x + radius);

      for (let ny = y0; ny <= y1; ny++) {
        const dy2 = (ny - y) * (ny - y);
        for (let nx = x0; nx <= x1; nx++) {
          const dx2 = (nx - x) * (nx - x);
          const ni = (ny * w + nx) * 4;
          const dr = src[ni] - cr;
          const dg = src[ni + 1] - cg;
          const db = src[ni + 2] - cb;
          const colorDist2 = dr * dr + dg * dg + db * db;
          const weight = Math.exp(-colorDist2 * inv2SigmaC2 - (dx2 + dy2) * inv2SigmaS2);
          sr += src[ni] * weight;
          sg += src[ni + 1] * weight;
          sb += src[ni + 2] * weight;
          wSum += weight;
        }
      }

      out[ci] = Math.round(sr / wSum);
      out[ci + 1] = Math.round(sg / wSum);
      out[ci + 2] = Math.round(sb / wSum);
      out[ci + 3] = 255;
    }
  }
  return out;
}

/**
 * Connected-component labeling (4-connectivity) on colorIdx array.
 */
function labelConnectedRegions(
  colorIdx: Int16Array,
  w: number,
  h: number
): { regionIds: Int32Array; regionCount: number; regionSizes: number[]; regionColors: number[] } {
  const n = w * h;
  const regionIds = new Int32Array(n).fill(-1);
  const regionSizes: number[] = [];
  const regionColors: number[] = [];
  const queue = new Int32Array(n);

  let currentId = 0;
  for (let i = 0; i < n; i++) {
    if (regionIds[i] !== -1) continue;
    const c = colorIdx[i];
    let head = 0;
    let tail = 0;
    queue[tail++] = i;
    regionIds[i] = currentId;

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;

      if (x > 0) {
        const ni = idx - 1;
        if (regionIds[ni] === -1 && colorIdx[ni] === c) {
          regionIds[ni] = currentId;
          queue[tail++] = ni;
        }
      }
      if (x + 1 < w) {
        const ni = idx + 1;
        if (regionIds[ni] === -1 && colorIdx[ni] === c) {
          regionIds[ni] = currentId;
          queue[tail++] = ni;
        }
      }
      if (y > 0) {
        const ni = idx - w;
        if (regionIds[ni] === -1 && colorIdx[ni] === c) {
          regionIds[ni] = currentId;
          queue[tail++] = ni;
        }
      }
      if (y + 1 < h) {
        const ni = idx + w;
        if (regionIds[ni] === -1 && colorIdx[ni] === c) {
          regionIds[ni] = currentId;
          queue[tail++] = ni;
        }
      }
    }

    regionSizes.push(tail);
    regionColors.push(c);
    currentId++;
  }

  return { regionIds, regionCount: currentId, regionSizes, regionColors };
}

/**
 * Chamfer 2-pass distance transform (fast approximation of Euclidean distance in pixels).
 */
function computeDistanceTransform(
  isSeed: Uint8Array,
  w: number,
  h: number
): Float32Array {
  const n = w * h;
  const dist = new Float32Array(n);
  const INF = 1e6;
  for (let i = 0; i < n; i++) {
    dist[i] = isSeed[i] ? 0 : INF;
  }

  // Forward pass
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let d = dist[i];
      if (d === 0) continue;
      if (x > 0) d = Math.min(d, dist[i - 1] + 1);
      if (y > 0) d = Math.min(d, dist[i - w] + 1);
      if (x > 0 && y > 0) d = Math.min(d, dist[i - w - 1] + 1.414);
      if (x + 1 < w && y > 0) d = Math.min(d, dist[i - w + 1] + 1.414);
      dist[i] = d;
    }
  }

  // Backward pass
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let d = dist[i];
      if (x + 1 < w) d = Math.min(d, dist[i + 1] + 1);
      if (y + 1 < h) d = Math.min(d, dist[i + w] + 1);
      if (x + 1 < w && y + 1 < h) d = Math.min(d, dist[i + w + 1] + 1.414);
      if (x > 0 && y + 1 < h) d = Math.min(d, dist[i + w - 1] + 1.414);
      dist[i] = d;
    }
  }

  return dist;
}

/**
 * Compute smooth tangent angles perpendicular to the gradient of a scalar distance field.
 */
function computeTangentAnglesFromField(
  field: Float32Array,
  w: number,
  h: number
): Float32Array {
  // Smooth the field slightly first (3x3 box) so tangents are silky smooth
  const smooth = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let cnt = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          sum += field[ny * w + nx];
          cnt++;
        }
      }
      smooth[y * w + x] = sum / cnt;
    }
  }

  const angles = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(w - 1, x + 1);
      const ym = Math.max(0, y - 1);
      const yp = Math.min(h - 1, y + 1);
      const gx = smooth[y * w + xp] - smooth[y * w + xm];
      const gy = smooth[yp * w + x] - smooth[ym * w + x];
      // Tangent is 90 deg rotated from gradient: (-gy, gx)
      angles[y * w + x] = Math.atan2(gx, -gy);
    }
  }
  return angles;
}

/**
 * Stage 2 core: turns a raw/preprocessed photo into clean posterized mosaic zones,
 * automatically separates Subject vs Background (with optional user region overrides),
 * and precomputes Distance Fields & tangent angles for dual-layer Andamento.
 */
export function posterizeAndSegment(
  rgba: Uint8ClampedArray,
  srcW: number,
  srcH: number,
  palette: PaletteColor[],
  options: {
    maxColors: number; // 5..14
    maskSensitivity: number; // 10..60
    invertMask: boolean;
    /** Optional region-level user mask overrides: key = "xNorm,yNorm" -> 1 (subject) | 0 (background) */
    maskTogglePoints?: { xNorm: number; yNorm: number; forceSubject: boolean }[];
  }
): PosterizedMap {
  const enabledPalette = palette.filter((c) => c.enabled);
  const usablePalette = enabledPalette.length > 0 ? enabledPalette : palette;

  // Working resolution capped at 128 px on longest side for ultra-fast (<25ms) live slider response
  const maxSide = 128;
  const aspect = srcW / Math.max(1, srcH);
  const w = aspect >= 1 ? maxSide : Math.max(48, Math.round(maxSide * aspect));
  const h = aspect >= 1 ? Math.max(48, Math.round(maxSide / aspect)) : maxSide;

  let buf = downsampleRgba(rgba, srcW, srcH, w, h);
  // Two fast edge-preserving bilateral passes flatten photo noise into bold stained-glass zones
  buf = bilateralPosterPass(buf, w, h, 2, 38);
  buf = bilateralPosterPass(buf, w, h, 1, 28);

  const n = w * h;
  const pixelLabs: [number, number, number][] = new Array(n);
  const rawColorIdx = new Int16Array(n);
  const colorCounts = new Int32Array(usablePalette.length);

  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const lab = rgbToLab(buf[o], buf[o + 1], buf[o + 2]);
    pixelLabs[i] = lab;
    const nearest = findNearestColor(lab, usablePalette);
    const idx = usablePalette.indexOf(nearest);
    rawColorIdx[i] = idx;
    if (idx >= 0) colorCounts[idx]++;
  }

  // Limit to the top `maxColors` most dominant colors for crisp poster graphic readability
  const targetColors = Math.max(4, Math.min(usablePalette.length, options.maxColors));
  const rankedColors = Array.from({ length: usablePalette.length }, (_, i) => i)
    .filter((i) => colorCounts[i] > 0)
    .sort((a, b) => colorCounts[b] - colorCounts[a]);

  const keptPaletteIndices = rankedColors.slice(0, targetColors);
  const keptPalette =
    keptPaletteIndices.length > 0
      ? keptPaletteIndices.map((i) => usablePalette[i])
      : [usablePalette[0]];

  const colorIdx = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const nearest = findNearestColor(pixelLabs[i], keptPalette);
    colorIdx[i] = keptPalette.indexOf(nearest);
  }

  // Merge tiny confetti islands (< ~0.28% of image area) into their dominant neighbor in O(N)
  const minRegionPixels = Math.max(10, Math.round(n * 0.0028));
  for (let pass = 0; pass < 2; pass++) {
    const { regionIds, regionCount, regionSizes } = labelConnectedRegions(colorIdx, w, h);
    const neighborHists: (Map<number, number> | null)[] = new Array(regionCount).fill(null);

    // Single O(N) scan to accumulate neighbor color counts for every small region
    for (let i = 0; i < n; i++) {
      const rid = regionIds[i];
      if (regionSizes[rid] >= minRegionPixels) continue;
      let hist = neighborHists[rid];
      if (!hist) {
        hist = new Map<number, number>();
        neighborHists[rid] = hist;
      }
      const x = i % w;
      const y = (i - x) / w;
      if (x > 0 && regionIds[i - 1] !== rid) {
        const nc = colorIdx[i - 1];
        hist.set(nc, (hist.get(nc) ?? 0) + 1);
      }
      if (x + 1 < w && regionIds[i + 1] !== rid) {
        const nc = colorIdx[i + 1];
        hist.set(nc, (hist.get(nc) ?? 0) + 1);
      }
      if (y > 0 && regionIds[i - w] !== rid) {
        const nc = colorIdx[i - w];
        hist.set(nc, (hist.get(nc) ?? 0) + 1);
      }
      if (y + 1 < h && regionIds[i + w] !== rid) {
        const nc = colorIdx[i + w];
        hist.set(nc, (hist.get(nc) ?? 0) + 1);
      }
    }

    const replacementColor = new Int16Array(regionCount).fill(-1);
    for (let rid = 0; rid < regionCount; rid++) {
      const hist = neighborHists[rid];
      if (!hist) continue;
      let bestC = -1;
      let bestCnt = -1;
      hist.forEach((cnt, c) => {
        if (cnt > bestCnt) {
          bestCnt = cnt;
          bestC = c;
        }
      });
      if (bestC >= 0) replacementColor[rid] = bestC;
    }

    for (let i = 0; i < n; i++) {
      const rep = replacementColor[regionIds[i]];
      if (rep >= 0) colorIdx[i] = rep;
    }
  }

  const { regionIds, regionCount, regionSizes, regionColors } = labelConnectedRegions(
    colorIdx,
    w,
    h
  );

  // Auto Subject vs Background segmentation:
  // 1) Measure border-touching length per region and mean border LAB colors
  const borderTouchCount = new Int32Array(regionCount);
  const borderColorHist = new Int32Array(keptPalette.length);
  for (let x = 0; x < w; x++) {
    borderTouchCount[regionIds[x]]++;
    borderColorHist[colorIdx[x]]++;
    const bi = (h - 1) * w + x;
    borderTouchCount[regionIds[bi]]++;
    borderColorHist[colorIdx[bi]]++;
  }
  for (let y = 1; y < h - 1; y++) {
    const li = y * w;
    borderTouchCount[regionIds[li]]++;
    borderColorHist[colorIdx[li]]++;
    const ri = y * w + (w - 1);
    borderTouchCount[regionIds[ri]]++;
    borderColorHist[colorIdx[ri]]++;
  }

  const totalPerimeter = 2 * w + 2 * h;
  const bgSeedColors: number[] = [];
  for (let c = 0; c < keptPalette.length; c++) {
    if (borderColorHist[c] >= totalPerimeter * 0.14) {
      bgSeedColors.push(c);
    }
  }
  if (bgSeedColors.length === 0) {
    // Fallback to the single most common border color
    let maxC = 0;
    for (let c = 1; c < keptPalette.length; c++) {
      if (borderColorHist[c] > borderColorHist[maxC]) maxC = c;
    }
    bgSeedColors.push(maxC);
  }

  const labThreshSq = options.maskSensitivity * options.maskSensitivity;
  const regionIsBg = new Uint8Array(regionCount);

  for (let rid = 0; rid < regionCount; rid++) {
    const c = regionColors[rid];
    const touchesBorder = borderTouchCount[rid] > 0;
    const strongBorder = borderTouchCount[rid] >= totalPerimeter * 0.12;

    if (strongBorder) {
      regionIsBg[rid] = 1;
      continue;
    }

    if (touchesBorder) {
      const lab = keptPalette[c].lab;
      let closeToBorderBg = false;
      for (let b = 0; b < bgSeedColors.length; b++) {
        if (labDistanceSq(lab, keptPalette[bgSeedColors[b]].lab) <= labThreshSq) {
          closeToBorderBg = true;
          break;
        }
      }
      if (closeToBorderBg) {
        regionIsBg[rid] = 1;
      }
    }
  }

  // Build subjectMask (1 = subject, 0 = background)
  const subjectMask = new Uint8Array(n);
  let subjectPixels = 0;
  for (let i = 0; i < n; i++) {
    const isSub = regionIsBg[regionIds[i]] === 0 ? 1 : 0;
    subjectMask[i] = isSub;
    subjectPixels += isSub;
  }

  // Safeguard if image has uniform frame or no clear border background
  const subjectRatio = subjectPixels / n;
  if (subjectRatio < 0.08 || subjectRatio > 0.94) {
    // Fallback: central saliency ellipse weighted by region membership
    const regionCenterHits = new Int32Array(regionCount);
    for (let y = 0; y < h; y++) {
      const ny = (y / h - 0.5) * 2;
      for (let x = 0; x < w; x++) {
        const nx = (x / w - 0.5) * 2;
        if (nx * nx + ny * ny <= 0.58) {
          regionCenterHits[regionIds[y * w + x]]++;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const rid = regionIds[i];
      const inCenterRatio = regionCenterHits[rid] / Math.max(1, regionSizes[rid]);
      subjectMask[i] = inCenterRatio >= 0.35 && borderTouchCount[rid] < totalPerimeter * 0.25 ? 1 : 0;
    }
  }

  // Apply invertMask if requested
  if (options.invertMask) {
    for (let i = 0; i < n; i++) {
      subjectMask[i] = subjectMask[i] ? 0 : 1;
    }
  }

  // Apply user 1-click region mask toggles
  if (options.maskTogglePoints && options.maskTogglePoints.length > 0) {
    const regionOverrides = new Map<number, number>();
    for (const pt of options.maskTogglePoints) {
      const px = Math.max(0, Math.min(w - 1, Math.floor(pt.xNorm * w)));
      const py = Math.max(0, Math.min(h - 1, Math.floor(pt.yNorm * h)));
      const rid = regionIds[py * w + px];
      regionOverrides.set(rid, pt.forceSubject ? 1 : 0);
    }
    if (regionOverrides.size > 0) {
      for (let i = 0; i < n; i++) {
        const ov = regionOverrides.get(regionIds[i]);
        if (ov !== undefined) subjectMask[i] = ov;
      }
    }
  }

  // Compute zone-boundary seeds and subject-silhouette seeds for Distance Fields
  const zoneBoundarySeeds = new Uint8Array(n);
  const subjectBoundarySeeds = new Uint8Array(n);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const c = colorIdx[i];
      const s = subjectMask[i];
      if (
        (x > 0 && colorIdx[i - 1] !== c) ||
        (x + 1 < w && colorIdx[i + 1] !== c) ||
        (y > 0 && colorIdx[i - w] !== c) ||
        (y + 1 < h && colorIdx[i + w] !== c) ||
        x === 0 ||
        y === 0 ||
        x === w - 1 ||
        y === h - 1
      ) {
        zoneBoundarySeeds[i] = 1;
      }
      if (
        (x > 0 && subjectMask[i - 1] !== s) ||
        (x + 1 < w && subjectMask[i + 1] !== s) ||
        (y > 0 && subjectMask[i - w] !== s) ||
        (y + 1 < h && subjectMask[i + w] !== s)
      ) {
        subjectBoundarySeeds[i] = 1;
      }
    }
  }

  const zoneBoundaryDist = computeDistanceTransform(zoneBoundarySeeds, w, h);
  const rawSubDist = computeDistanceTransform(subjectBoundarySeeds, w, h);
  const subjectSignedDist = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    subjectSignedDist[i] = subjectMask[i] ? rawSubDist[i] : -rawSubDist[i];
  }

  const contourTangentAngle = computeTangentAnglesFromField(zoneBoundaryDist, w, h);
  const echoTangentAngle = computeTangentAnglesFromField(rawSubDist, w, h);

  return {
    width: w,
    height: h,
    colorIdx,
    palette: keptPalette,
    regionIds,
    regionCount,
    subjectMask,
    zoneBoundaryDist,
    subjectSignedDist,
    contourTangentAngle,
    echoTangentAngle,
  };
}
