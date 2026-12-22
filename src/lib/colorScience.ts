import { ImageAdjustments, PaletteColor } from './types';

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  let sr = r / 255;
  let sg = g / 255;
  let sb = b / 255;

  sr = sr > 0.04045 ? Math.pow((sr + 0.055) / 1.055, 2.4) : sr / 12.92;
  sg = sg > 0.04045 ? Math.pow((sg + 0.055) / 1.055, 2.4) : sg / 12.92;
  sb = sb > 0.04045 ? Math.pow((sb + 0.055) / 1.055, 2.4) : sb / 12.92;

  // D65 reference
  const x = (sr * 0.4124564 + sg * 0.3575761 + sb * 0.1804375) / 0.95047;
  const y = (sr * 0.2126729 + sg * 0.7151522 + sb * 0.072175) / 1.0;
  const z = (sr * 0.0193339 + sg * 0.119192 + sb * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  const L = 116 * fy - 16;
  const a = 500 * (fx - fy);
  const bVal = 200 * (fy - fz);
  return [L, a, bVal];
}

export function labToRgb(L: number, a: number, b: number): [number, number, number] {
  const fy = (L + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;

  const finv = (t: number) => {
    const t3 = t * t * t;
    return t3 > 0.008856 ? t3 : (t - 16 / 116) / 7.787;
  };

  const x = finv(fx) * 0.95047;
  const y = finv(fy) * 1.0;
  const z = finv(fz) * 1.08883;

  const sr = x * 3.2404542 + y * -1.5371385 + z * -0.4985314;
  const sg = x * -0.969266 + y * 1.8760108 + z * 0.041556;
  const sb = x * 0.0556434 + y * -0.2040259 + z * 1.0572252;

  const toSrgb = (c: number) =>
    c > 0.0031308 ? 1.055 * Math.pow(c, 1 / 2.4) - 0.055 : 12.92 * c;

  return [
    Math.max(0, Math.min(255, Math.round(toSrgb(sr) * 255))),
    Math.max(0, Math.min(255, Math.round(toSrgb(sg) * 255))),
    Math.max(0, Math.min(255, Math.round(toSrgb(sb) * 255))),
  ];
}

// Perceptual distance in CIELAB with slight chroma weight so hues don't wash out into grey
export function labDistanceSq(
  lab1: [number, number, number],
  lab2: [number, number, number]
): number {
  const dL = lab1[0] - lab2[0];
  const da = lab1[1] - lab2[1];
  const db = lab1[2] - lab2[2];
  return dL * dL * 0.92 + da * da * 1.08 + db * db * 1.08;
}

export function findNearestColor(
  lab: [number, number, number],
  palette: PaletteColor[]
): PaletteColor {
  let best = palette[0];
  let bestDist = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const c = palette[i];
    const dist = labDistanceSq(lab, c.lab);
    if (dist < bestDist) {
      bestDist = dist;
      best = c;
    }
  }
  return best;
}

export function getContrastTextColor(rgb: [number, number, number]): string {
  const luminance = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return luminance > 0.54 ? '#171614' : '#FAF8F5';
}

/**
 * Applies brightness, contrast, saturation, warmth, and edge-preserving bilateral smoothing
 * to prepare a photograph for clean physical mosaic tessellation.
 */
export function preprocessImageBuffer(
  srcData: Uint8ClampedArray,
  width: number,
  height: number,
  adj: ImageAdjustments
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(srcData.length);

  const brightOffset = adj.brightness * 2.1;
  const contrastFactor =
    (259 * (adj.contrast * 2.2 + 255)) / (255 * (259 - adj.contrast * 2.2));
  const satFactor = 1 + adj.saturation / 65;
  const warmR = adj.warmth * 0.9;
  const warmB = -adj.warmth * 0.9;

  for (let i = 0; i < srcData.length; i += 4) {
    let r = srcData[i];
    let g = srcData[i + 1];
    let b = srcData[i + 2];

    // Brightness + warmth
    r += brightOffset + warmR;
    g += brightOffset;
    b += brightOffset + warmB;

    // Contrast
    r = contrastFactor * (r - 128) + 128;
    g = contrastFactor * (g - 128) + 128;
    b = contrastFactor * (b - 128) + 128;

    // Saturation
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    r = luma + (r - luma) * satFactor;
    g = luma + (g - luma) * satFactor;
    b = luma + (b - luma) * satFactor;

    out[i] = Math.max(0, Math.min(255, Math.round(r)));
    out[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
    out[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
    out[i + 3] = 255;
  }

  if (adj.smoothing <= 0) {
    return out;
  }

  // Fast iterative edge-preserving bilateral filter (removes fine photo noise, preserves hard object contours)
  let current = out;
  const passes = Math.min(4, Math.round(adj.smoothing));
  const rangeSigmaSq = 2 * (26 + adj.smoothing * 9) * (26 + adj.smoothing * 9);

  for (let pass = 0; pass < passes; pass++) {
    const next = new Uint8ClampedArray(current.length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const cr = current[idx];
        const cg = current[idx + 1];
        const cb = current[idx + 2];

        let sumR = cr * 1.5;
        let sumG = cg * 1.5;
        let sumB = cb * 1.5;
        let sumW = 1.5;

        const yMin = Math.max(0, y - 2);
        const yMax = Math.min(height - 1, y + 2);
        const xMin = Math.max(0, x - 2);
        const xMax = Math.min(width - 1, x + 2);

        for (let ny = yMin; ny <= yMax; ny++) {
          for (let nx = xMin; nx <= xMax; nx++) {
            if (nx === x && ny === y) continue;
            const nIdx = (ny * width + nx) * 4;
            const nr = current[nIdx];
            const ng = current[nIdx + 1];
            const nb = current[nIdx + 2];

            const dr = nr - cr;
            const dg = ng - cg;
            const db = nb - cb;
            const colorDistSq = dr * dr + dg * dg + db * db;
            if (colorDistSq > rangeSigmaSq * 2.4) continue;

            const spatialW = Math.abs(nx - x) + Math.abs(ny - y) <= 1 ? 1.0 : 0.55;
            const w = spatialW * Math.exp(-colorDistSq / rangeSigmaSq);
            sumR += nr * w;
            sumG += ng * w;
            sumB += nb * w;
            sumW += w;
          }
        }

        next[idx] = Math.round(sumR / sumW);
        next[idx + 1] = Math.round(sumG / sumW);
        next[idx + 2] = Math.round(sumB / sumW);
        next[idx + 3] = 255;
      }
    }
    current = next;
  }

  return current;
}

/**
 * Deterministic K-Means++ in CIELAB space to extract an optimal custom palette of K colors
 * tailored specifically to the uploaded image.
 */
export function extractAdaptivePalette(
  imgData: Uint8ClampedArray,
  width: number,
  height: number,
  k: number
): PaletteColor[] {
  const samples: [number, number, number][] = [];
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 1800)));

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4;
      samples.push(rgbToLab(imgData[idx], imgData[idx + 1], imgData[idx + 2]));
    }
  }

  if (samples.length === 0) return [];
  const targetK = Math.min(k, samples.length);

  // Deterministic K-Means++ seeding
  const centroids: [number, number, number][] = [];
  centroids.push([...samples[Math.floor(samples.length / 2)]]);

  const dists = new Float64Array(samples.length);
  for (let c = 1; c < targetK; c++) {
    let maxDist = -1;
    let bestIdx = 0;
    for (let i = 0; i < samples.length; i++) {
      let minD = Infinity;
      for (let j = 0; j < centroids.length; j++) {
        const d = labDistanceSq(samples[i], centroids[j]);
        if (d < minD) minD = d;
      }
      dists[i] = minD;
      // Deterministic farthest-first with slight spread bias
      if (minD > maxDist) {
        maxDist = minD;
        bestIdx = i;
      }
    }
    centroids.push([...samples[bestIdx]]);
  }

  // 10 iterations of K-means refinement
  const assignments = new Int32Array(samples.length);
  for (let iter = 0; iter < 10; iter++) {
    const sums = Array.from({ length: targetK }, () => [0, 0, 0, 0]);
    for (let i = 0; i < samples.length; i++) {
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < targetK; c++) {
        const d = labDistanceSq(samples[i], centroids[c]);
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      assignments[i] = bestC;
      sums[bestC][0] += samples[i][0];
      sums[bestC][1] += samples[i][1];
      sums[bestC][2] += samples[i][2];
      sums[bestC][3] += 1;
    }

    for (let c = 0; c < targetK; c++) {
      if (sums[c][3] > 0) {
        centroids[c] = [
          sums[c][0] / sums[c][3],
          sums[c][1] / sums[c][3],
          sums[c][2] / sums[c][3],
        ];
      }
    }
  }

  // Sort centroids by lightness L descending for clean catalog coding
  centroids.sort((a, b) => b[0] - a[0]);

  return centroids.map((lab, idx) => {
    const rgb = labToRgb(lab[0], lab[1], lab[2]);
    const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
    const code = `A${String(idx + 1).padStart(2, '0')}`;
    return {
      id: `adaptive-${idx + 1}-${hex.slice(1)}`,
      code,
      name: describeToneEn(lab, rgb),
      nameUk: describeToneUk(lab, rgb),
      hex,
      rgb,
      lab: rgbToLab(rgb[0], rgb[1], rgb[2]),
      enabled: true,
    };
  });
}

function describeToneEn(
  lab: [number, number, number],
  rgb: [number, number, number]
): string {
  const [L, a, b] = lab;
  const chroma = Math.hypot(a, b);
  if (chroma < 8) {
    if (L > 88) return 'Chalk White';
    if (L > 70) return 'Light Grey';
    if (L > 48) return 'Stone Grey';
    if (L > 26) return 'Graphite';
    return 'Anthracite Black';
  }
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  const prefix = L > 72 ? 'Light ' : L < 34 ? 'Dark ' : '';

  if (hue < 28 || hue >= 345) return `${prefix}Carmine`.trim();
  if (hue < 58) return `${prefix}Terracotta`.trim();
  if (hue < 82) return `${prefix}Amber`.trim();
  if (hue < 112) return rgb[0] > 210 && L > 70 ? 'Lemon Yellow' : `${prefix}Ochre`.trim();
  if (hue < 165) return `${prefix}Olive Green`.trim();
  if (hue < 205) return `${prefix}Emerald Teal`.trim();
  if (hue < 255) return `${prefix}Azure`.trim();
  if (hue < 295) return `${prefix}Cobalt Blue`.trim();
  return `${prefix}Plum`.trim();
}

function describeToneUk(
  lab: [number, number, number],
  rgb: [number, number, number]
): string {
  const [L, a, b] = lab;
  const chroma = Math.hypot(a, b);
  if (chroma < 8) {
    if (L > 88) return 'Білий крейдяний';
    if (L > 70) return 'Світло-сірий';
    if (L > 48) return 'Сірий камінь';
    if (L > 26) return 'Графітовий';
    return 'Антрацит чорний';
  }
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  const prefix = L > 72 ? 'Світлий ' : L < 34 ? 'Темний ' : '';

  if (hue < 28 || hue >= 345) return `${prefix}кармін`.trim();
  if (hue < 58) return `${prefix}теракотовий`.trim();
  if (hue < 82) return `${prefix}бурштиновий`.trim();
  if (hue < 112) return rgb[0] > 210 && L > 70 ? 'Лимонний жовтий' : `${prefix}охра`.trim();
  if (hue < 165) return `${prefix}оливково-зелений`.trim();
  if (hue < 205) return `${prefix}смарагдово-бірюзовий`.trim();
  if (hue < 255) return `${prefix}лазурний`.trim();
  if (hue < 295) return `${prefix}кобальт синій`.trim();
  return `${prefix}сливовий`.trim();
}
