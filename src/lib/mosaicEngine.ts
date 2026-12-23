import {
  findNearestColor,
  labDistanceSq,
  rgbToLab,
} from './colorScience';
import { TessacutFlowOptions, buildTessacutMosaic } from './flowEngine';
import { MATERIAL_META } from './palettes';
import {
  ColorUsageItem,
  Locale,
  MosaicCell,
  MosaicResult,
  MosaicSettings,
  PaletteColor,
  ViewingAnalysis,
} from './types';

function deterministicJitter(row: number, col: number, salt: number): number {
  let h = (row * 73856093) ^ (col * 19349663) ^ (salt * 83492791);
  h = ((h >> 16) ^ h) * 0x45d9f3b;
  h = ((h >> 16) ^ h) * 0x45d9f3b;
  h = (h >> 16) ^ h;
  return (h >>> 0) / 4294967295;
}

/**
 * Clips a convex 2D polygon against the half-plane (p - mid) . normal <= 0
 * Used to construct exact Voronoi broken-tile shards (Opus Palladianum) in O(1) per cell.
 */
function clipPolygonHalfPlane(
  poly: [number, number][],
  midX: number,
  midY: number,
  nx: number,
  ny: number
): [number, number][] {
  if (poly.length === 0) return poly;
  const out: [number, number][] = [];
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const curVal = (cur[0] - midX) * nx + (cur[1] - midY) * ny;
    const prevVal = (prev[0] - midX) * nx + (prev[1] - midY) * ny;
    const curInside = curVal <= 1e-7;
    const prevInside = prevVal <= 1e-7;

    if (curInside !== prevInside) {
      const denom = prevVal - curVal;
      const t = Math.abs(denom) > 1e-9 ? prevVal / denom : 0.5;
      out.push([
        prev[0] + (cur[0] - prev[0]) * t,
        prev[1] + (cur[1] - prev[1]) * t,
      ]);
    }
    if (curInside) {
      out.push(cur);
    }
  }
  return out;
}

/**
 * Generates the complete physical mosaic:
 * - Mirroring for reverse-paper indirect mounting
 * - 3x3 & 4-quadrant supersampling
 * - 1/2 diagonal nipper splits & 1/4 quarter-tile detail subdivisions
 * - Opus Vermiculatum true contour-following halo chains (andamento)
 * - Opus Palladianum broken-tile Centroidal Voronoi shards
 * - Despeckle, rare-color purchase optimization, BOM, and viewing distance advice
 */
export function buildMosaic(
  processedRgba: Uint8ClampedArray,
  imgWidth: number,
  imgHeight: number,
  palette: PaletteColor[],
  settings: MosaicSettings,
  manualOverrides?: Map<string, Partial<MosaicCell>>,
  locale: Locale = 'en',
  flowOptions?: TessacutFlowOptions
): MosaicResult {
  if (settings.engineMode === 'tessacut') {
    return buildTessacutMosaic(
      processedRgba,
      imgWidth,
      imgHeight,
      palette,
      settings,
      manualOverrides ?? new Map(),
      locale,
      flowOptions
    );
  }

  const enabledPalette = palette.filter((c) => c.enabled);
  const workingPalette =
    enabledPalette.length > 0 ? enabledPalette : palette.slice(0, 1);

  const pitchMm = Math.max(4, settings.tileSizeMm + settings.groutMm);
  const aspect = imgWidth / Math.max(1, imgHeight);

  const cols = Math.max(
    8,
    Math.min(240, Math.round((settings.panelWidthCm * 10) / pitchMm))
  );
  const rows = Math.max(
    8,
    Math.min(240, Math.round(((settings.panelWidthCm / aspect) * 10) / pitchMm))
  );

  const actualWidthCm = Number(((cols * pitchMm) / 10).toFixed(1));
  const actualHeightCm = Number(((rows * pitchMm) / 10).toFixed(1));

  const cellW = imgWidth / cols;
  const cellH = imgHeight / rows;

  const sampleRgbAtGrid = (gx: number, gy: number): [number, number, number] => {
    const clampedGx = Math.max(0, Math.min(cols - 1e-4, gx));
    const clampedGy = Math.max(0, Math.min(rows - 1e-4, gy));
    let px = Math.floor(clampedGx * cellW);
    if (settings.mirrorForIndirect) {
      px = imgWidth - 1 - px;
    }
    px = Math.max(0, Math.min(imgWidth - 1, px));
    const py = Math.max(0, Math.min(imgHeight - 1, Math.floor(clampedGy * cellH)));
    const pIdx = (py * imgWidth + px) * 4;
    return [
      processedRgba[pIdx],
      processedRgba[pIdx + 1],
      processedRgba[pIdx + 2],
    ];
  };

  // Sample 3x3 sub-grid + 4 exact quadrants (TL, TR, BL, BR) per cell
  const subSamples: [number, number, number][][] = new Array(rows * cols);
  const quadLabs: [
    [number, number, number],
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ][] = new Array(rows * cols);
  const avgLab: [number, number, number][] = new Array(rows * cols);

  for (let r = 0; r < rows; r++) {
    const rowShift =
      settings.technique === 'regulatum' && r % 2 === 1 ? 0.5 : 0;

    for (let c = 0; c < cols; c++) {
      const cellIdx = r * cols + c;
      const samples9: [number, number, number][] = [];
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;

      for (let sy = 0; sy < 3; sy++) {
        for (let sx = 0; sx < 3; sx++) {
          const [pr, pg, pb] = sampleRgbAtGrid(
            c + rowShift + (sx + 0.5) / 3,
            r + (sy + 0.5) / 3
          );
          sumR += pr;
          sumG += pg;
          sumB += pb;
          samples9.push(rgbToLab(pr, pg, pb));
        }
      }

      // 4 exact quadrants [TL, TR, BL, BR] for 1/4 detail subdivision
      const qOffsets: [number, number][] = [
        [0.25, 0.25],
        [0.75, 0.25],
        [0.25, 0.75],
        [0.75, 0.75],
      ];
      const q4 = qOffsets.map(([ox, oy]) => {
        const [qr, qg, qb] = sampleRgbAtGrid(c + rowShift + ox, r + oy);
        return rgbToLab(qr, qg, qb);
      }) as [
        [number, number, number],
        [number, number, number],
        [number, number, number],
        [number, number, number],
      ];

      subSamples[cellIdx] = samples9;
      quadLabs[cellIdx] = q4;
      avgLab[cellIdx] = rgbToLab(
        Math.round(sumR / 9),
        Math.round(sumG / 9),
        Math.round(sumB / 9)
      );
    }
  }

  // Compute multi-channel LAB Sobel gradient + edge complexity
  const gradX = new Float32Array(rows * cols);
  const gradY = new Float32Array(rows * cols);
  const gradMag = new Float32Array(rows * cols);
  let highGradientCells = 0;
  let internalContrastCells = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const s9 = subSamples[idx];
      const dDiag1 = Math.sqrt(labDistanceSq(s9[0], s9[8]));
      const dDiag2 = Math.sqrt(labDistanceSq(s9[2], s9[6]));
      if (Math.max(dDiag1, dDiag2) > 22) {
        internalContrastCells++;
      }

      const left = avgLab[r * cols + Math.max(0, c - 1)];
      const right = avgLab[r * cols + Math.min(cols - 1, c + 1)];
      const up = avgLab[Math.max(0, r - 1) * cols + c];
      const down = avgLab[Math.min(rows - 1, r + 1) * cols + c];

      // Perceptual gradient combining L, a, b
      const gx =
        (right[0] - left[0]) +
        0.45 * (right[1] - left[1]) +
        0.45 * (right[2] - left[2]);
      const gy =
        (down[0] - up[0]) +
        0.45 * (down[1] - up[1]) +
        0.45 * (down[2] - up[2]);
      const mag = Math.hypot(gx, gy);

      gradX[idx] = gx;
      gradY[idx] = gy;
      gradMag[idx] = mag;
      if (mag > 14) highGradientCells++;
    }
  }

  // Build technique-specific geometry for Vermiculatum (contour halo chains) or Palladianum (Voronoi broken shards)
  let vermiculatumCenters: [number, number][] | null = null;
  let vermiculatumAngles: Float32Array | null = null;
  let palladianumPolys: [number, number][][] | null = null;
  let palladianumCenters: [number, number][] | null = null;

  if (settings.technique === 'vermiculatum') {
    const built = buildVermiculatumContourCourses(
      cols,
      rows,
      gradX,
      gradY,
      gradMag
    );
    vermiculatumCenters = built.centers;
    vermiculatumAngles = built.angles;
    // Re-sample true LAB color at each contour-shifted tessera center
    for (let i = 0; i < rows * cols; i++) {
      const [cx, cy] = vermiculatumCenters[i];
      const [sr, sg, sb] = sampleRgbAtGrid(cx, cy);
      avgLab[i] = rgbToLab(sr, sg, sb);
    }
  } else if (settings.technique === 'palladianum') {
    const groutRatio = settings.groutMm / pitchMm;
    const built = buildPalladianumVoronoiShards(
      cols,
      rows,
      gradX,
      gradY,
      gradMag,
      groutRatio
    );
    palladianumPolys = built.polygons;
    palladianumCenters = built.centers;
    // Sample average color inside each irregular shard (centroid + 3 inner points)
    for (let i = 0; i < rows * cols; i++) {
      const [cx, cy] = palladianumCenters[i];
      const poly = palladianumPolys[i];
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let count = 0;
      const [cr, cg, cb] = sampleRgbAtGrid(cx, cy);
      sr += cr * 2;
      sg += cg * 2;
      sb += cb * 2;
      count += 2;
      for (let v = 0; v < poly.length; v += Math.max(1, Math.floor(poly.length / 3))) {
        const vx = cx * 0.45 + poly[v][0] * 0.55;
        const vy = cy * 0.45 + poly[v][1] * 0.55;
        const [vr, vg, vb] = sampleRgbAtGrid(vx, vy);
        sr += vr;
        sg += vg;
        sb += vb;
        count++;
      }
      avgLab[i] = rgbToLab(
        Math.round(sr / count),
        Math.round(sg / count),
        Math.round(sb / count)
      );
    }
  }

  // Quantization with optional perceptual dithering in LAB space
  const workLab: [number, number, number][] = avgLab.map((l) => [
    l[0],
    l[1],
    l[2],
  ]);
  const assignedIds: string[] = new Array(rows * cols);

  const ditherStrength =
    settings.ditherMode === 'none'
      ? 0
      : settings.ditherMode === 'soft'
        ? 0.36
        : settings.ditherMode === 'atkinson'
          ? 0.72
          : 0.85;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const curLab: [number, number, number] = [
        Math.max(0, Math.min(100, workLab[idx][0])),
        Math.max(-128, Math.min(127, workLab[idx][1])),
        Math.max(-128, Math.min(127, workLab[idx][2])),
      ];
      const match = findNearestColor(curLab, workingPalette);
      assignedIds[idx] = match.id;

      if (ditherStrength > 0) {
        const errL = (curLab[0] - match.lab[0]) * ditherStrength;
        const errA = (curLab[1] - match.lab[1]) * ditherStrength;
        const errB = (curLab[2] - match.lab[2]) * ditherStrength;

        const addErr = (nr: number, nc: number, w: number) => {
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            const nIdx = nr * cols + nc;
            workLab[nIdx][0] += errL * w;
            workLab[nIdx][1] += errA * w;
            workLab[nIdx][2] += errB * w;
          }
        };

        if (settings.ditherMode === 'floyd') {
          addErr(r, c + 1, 7 / 16);
          addErr(r + 1, c - 1, 3 / 16);
          addErr(r + 1, c, 5 / 16);
          addErr(r + 1, c + 1, 1 / 16);
        } else {
          const w = 1 / 8;
          addErr(r, c + 1, w);
          addErr(r, c + 2, w);
          addErr(r + 1, c - 1, w);
          addErr(r + 1, c, w);
          addErr(r + 1, c + 1, w);
          addErr(r + 2, c, w);
        }
      }
    }
  }

  // Confetti Despeckle
  if (settings.despeckleLevel > 0) {
    const colorMap = new Map(workingPalette.map((p) => [p.id, p]));
    for (let pass = 0; pass < settings.despeckleLevel; pass++) {
      const nextIds = [...assignedIds];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const myId = assignedIds[idx];
          const neighborCounts = new Map<string, number>();
          let sameCount = 0;

          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = r + dr;
              const nc = c + dc;
              if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
              const nId = assignedIds[nr * cols + nc];
              if (nId === myId) sameCount++;
              neighborCounts.set(nId, (neighborCounts.get(nId) ?? 0) + 1);
            }
          }

          const maxSameAllowed = pass === 0 ? 0 : 1;
          if (sameCount <= maxSameAllowed && neighborCounts.size > 0) {
            let bestNeighborId = myId;
            let bestScore = -Infinity;
            const origLab = avgLab[idx];

            neighborCounts.forEach((count, candId) => {
              if (candId === myId) return;
              const candColor = colorMap.get(candId);
              if (!candColor) return;
              const dist = Math.sqrt(labDistanceSq(origLab, candColor.lab));
              if (dist < 34) {
                const score = count * 8 - dist;
                if (score > bestScore) {
                  bestScore = score;
                  bestNeighborId = candId;
                }
              }
            });

            nextIds[idx] = bestNeighborId;
          }
        }
      }
      for (let i = 0; i < assignedIds.length; i++) assignedIds[i] = nextIds[i];
    }
  }

  // Purchase Optimization: merge rare colors below minTilesPerColor
  let effectivePalette = workingPalette;
  if (settings.minTilesPerColor > 0 && workingPalette.length > 2) {
    const counts = new Map<string, number>();
    for (const id of assignedIds) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const kept = workingPalette.filter(
      (p) => (counts.get(p.id) ?? 0) >= settings.minTilesPerColor
    );
    const finalKept =
      kept.length >= 2
        ? kept
        : [...workingPalette]
            .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0))
            .slice(0, Math.min(2, workingPalette.length));

    effectivePalette = finalKept;
    const keptSet = new Set(finalKept.map((p) => p.id));
    for (let i = 0; i < assignedIds.length; i++) {
      if (!keptSet.has(assignedIds[i])) {
        assignedIds[i] = findNearestColor(avgLab[i], finalKept).id;
      }
    }
  }

  const paletteById = new Map(palette.map((p) => [p.id, p]));

  // Construct final cells + 1/2 Diagonal Nipper Splits + 1/4 Quarter-Tile Detail Subdivisions
  const cells: MosaicCell[] = new Array(rows * cols);
  let splitCellsCount = 0;
  let quarterCellsCount = 0;

  const splitThresholdSq = settings.splitSensitivity * settings.splitSensitivity;
  // Thresholds for automatic 1/4 subdivision (Lvl 1 = sharpest landmarks only, Lvl 3 = generous fine detail)
  const quarterVarianceThresholds = [Infinity, 1550, 920, 520];
  const quarterThresholdSq =
    quarterVarianceThresholds[
      Math.max(0, Math.min(3, settings.quarterDetailLevel || 0))
    ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      let colorId = assignedIds[idx];
      let isSplit = false;
      let splitDir: 'tl-br' | 'bl-tr' | undefined;
      let colorId2: string | undefined;
      let isQuarter = false;
      let quarterColorIds: [string, string, string, string] | undefined;

      const q4 = quadLabs[idx];
      const computedQuarters: [string, string, string, string] = [
        findNearestColor(q4[0], effectivePalette).id,
        findNearestColor(q4[1], effectivePalette).id,
        findNearestColor(q4[2], effectivePalette).id,
        findNearestColor(q4[3], effectivePalette).id,
      ];

      if (settings.technique === 'tessellatum_split') {
        // Check if cell qualifies for 1/4 detail subdivision (complex multi-corner detail where 4 quadrants have >= 3 distinct colors or high variance)
        if (settings.quarterDetailLevel > 0) {
          const meanL = (q4[0][0] + q4[1][0] + q4[2][0] + q4[3][0]) / 4;
          const meanA = (q4[0][1] + q4[1][1] + q4[2][1] + q4[3][1]) / 4;
          const meanB = (q4[0][2] + q4[1][2] + q4[2][2] + q4[3][2]) / 4;
          const meanLab: [number, number, number] = [meanL, meanA, meanB];
          const maxQuadSpread = Math.max(
            labDistanceSq(q4[0], meanLab),
            labDistanceSq(q4[1], meanLab),
            labDistanceSq(q4[2], meanLab),
            labDistanceSq(q4[3], meanLab)
          );
          const uniqueQuads = new Set(computedQuarters).size;

          if (
            maxQuadSpread * 2.2 >= quarterThresholdSq &&
            uniqueQuads >= (settings.quarterDetailLevel >= 3 ? 2 : 3)
          ) {
            isQuarter = true;
            quarterColorIds = computedQuarters;
          }
        }

        // Otherwise check 1/2 diagonal nipper split
        if (!isQuarter) {
          const s = subSamples[idx];
          const trLab: [number, number, number] = [
            (s[1][0] + s[2][0] + s[5][0]) / 3,
            (s[1][1] + s[2][1] + s[5][1]) / 3,
            (s[1][2] + s[2][2] + s[5][2]) / 3,
          ];
          const blLab: [number, number, number] = [
            (s[3][0] + s[6][0] + s[7][0]) / 3,
            (s[3][1] + s[6][1] + s[7][1]) / 3,
            (s[3][2] + s[6][2] + s[7][2]) / 3,
          ];
          const diffBackslash = labDistanceSq(trLab, blLab);

          const tlLab: [number, number, number] = [
            (s[0][0] + s[1][0] + s[3][0]) / 3,
            (s[0][1] + s[1][1] + s[3][1]) / 3,
            (s[0][2] + s[1][2] + s[3][2]) / 3,
          ];
          const brLab: [number, number, number] = [
            (s[5][0] + s[7][0] + s[8][0]) / 3,
            (s[5][1] + s[7][1] + s[8][1]) / 3,
            (s[5][2] + s[7][2] + s[8][2]) / 3,
          ];
          const diffSlash = labDistanceSq(tlLab, brLab);

          const maxDiff = Math.max(diffBackslash, diffSlash);
          if (maxDiff >= splitThresholdSq) {
            if (diffSlash >= diffBackslash) {
              const c1 = findNearestColor(tlLab, effectivePalette);
              const c2 = findNearestColor(brLab, effectivePalette);
              if (c1.id !== c2.id) {
                isSplit = true;
                splitDir = 'bl-tr';
                colorId = c1.id;
                colorId2 = c2.id;
              }
            } else {
              const c1 = findNearestColor(trLab, effectivePalette);
              const c2 = findNearestColor(blLab, effectivePalette);
              if (c1.id !== c2.id) {
                isSplit = true;
                splitDir = 'tl-br';
                colorId = c1.id;
                colorId2 = c2.id;
              }
            }
          }
        }
      }

      const cellKey = `${r}:${c}`;
      const override = manualOverrides?.get(cellKey);

      const resolvedIsQuarter =
        settings.technique !== 'palladianum' &&
        settings.technique !== 'vermiculatum' &&
        (override?.isQuarter !== undefined ? override.isQuarter : isQuarter);

      const resolvedQuarters = resolvedIsQuarter
        ? override?.quarterColorIds &&
          override.quarterColorIds.every((qid) => paletteById.has(qid))
          ? override.quarterColorIds
          : quarterColorIds ?? computedQuarters
        : undefined;

      const resolvedIsSplit =
        !resolvedIsQuarter &&
        settings.technique !== 'palladianum' &&
        (override?.isSplit !== undefined ? override.isSplit : isSplit);

      const finalCell: MosaicCell = {
        row: r,
        col: c,
        colorId:
          override?.colorId && paletteById.has(override.colorId)
            ? override.colorId
            : colorId,
        isSplit: resolvedIsSplit,
        splitDir: override?.splitDir ?? splitDir,
        colorId2:
          override?.colorId2 && paletteById.has(override.colorId2)
            ? override.colorId2
            : colorId2,
        isQuarter: resolvedIsQuarter,
        quarterColorIds: resolvedQuarters,
        angleRad:
          settings.technique === 'vermiculatum' && vermiculatumAngles
            ? vermiculatumAngles[idx]
            : 0,
        centerGrid:
          settings.technique === 'vermiculatum' && vermiculatumCenters
            ? vermiculatumCenters[idx]
            : settings.technique === 'palladianum' && palladianumCenters
              ? palladianumCenters[idx]
              : undefined,
        sizeScale:
          settings.technique === 'vermiculatum' ? [0.92, 0.88] : undefined,
        polygonGrid:
          settings.technique === 'palladianum' && palladianumPolys
            ? palladianumPolys[idx]
            : undefined,
        autoColorId: colorId,
        autoIsSplit: isSplit,
        autoSplitDir: splitDir,
        autoColorId2: colorId2,
        autoIsQuarter: isQuarter,
        autoQuarterColorIds: quarterColorIds,
        isManual: Boolean(override),
      };

      if (finalCell.isQuarter && finalCell.quarterColorIds) {
        quarterCellsCount++;
        finalCell.isSplit = false;
      } else if (finalCell.isSplit && finalCell.colorId2) {
        splitCellsCount++;
      } else {
        finalCell.isSplit = false;
        finalCell.isQuarter = false;
      }

      cells[idx] = finalCell;
    }
  }

  const bom = calculateBom(cells, paletteById, settings);
  const analysis = analyzeViewingAndScale(
    cols,
    rows,
    actualWidthCm,
    actualHeightCm,
    splitCellsCount,
    quarterCellsCount,
    highGradientCells,
    internalContrastCells,
    settings,
    locale
  );

  return {
    engineMode: 'classic_grid',
    cols,
    rows,
    cells,
    activePalette: palette,
    bom,
    analysis,
  };
}

/**
 * True Roman Opus Vermiculatum (Andamento Contour Courses):
 * Computes a smooth distance-to-contour field & level-set tangents so tesserae within 4.5 courses
 * of major edges snap into concentric contour-hugging halo chains ("worms"), while calm interiors
 * transition smoothly into undulating background courses.
 */
function buildVermiculatumContourCourses(
  cols: number,
  rows: number,
  gradX: Float32Array,
  gradY: Float32Array,
  gradMag: Float32Array
): { centers: [number, number][]; angles: Float32Array } {
  const n = rows * cols;
  // Find adaptive edge threshold (top ~18% strongest edges)
  let sumMag = 0;
  for (let i = 0; i < n; i++) sumMag += gradMag[i];
  const meanMag = sumMag / Math.max(1, n);
  const edgeThresh = Math.max(14, meanMag * 1.55);

  const dist = new Float32Array(n);
  const nearestGx = new Float32Array(n);
  const nearestGy = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    if (gradMag[i] >= edgeThresh) {
      dist[i] = 0;
      nearestGx[i] = gradX[i];
      nearestGy[i] = gradY[i];
    } else {
      dist[i] = 999;
    }
  }

  // Two-pass Chamfer distance transform + nearest contour normal propagation
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const check = (nr: number, nc: number, step: number) => {
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return;
        const nIdx = nr * cols + nc;
        if (dist[nIdx] + step < dist[idx]) {
          dist[idx] = dist[nIdx] + step;
          nearestGx[idx] = nearestGx[nIdx];
          nearestGy[idx] = nearestGy[nIdx];
        }
      };
      check(r - 1, c, 1.0);
      check(r, c - 1, 1.0);
      check(r - 1, c - 1, 1.414);
      check(r - 1, c + 1, 1.414);
    }
  }
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = cols - 1; c >= 0; c--) {
      const idx = r * cols + c;
      const check = (nr: number, nc: number, step: number) => {
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return;
        const nIdx = nr * cols + nc;
        if (dist[nIdx] + step < dist[idx]) {
          dist[idx] = dist[nIdx] + step;
          nearestGx[idx] = nearestGx[nIdx];
          nearestGy[idx] = nearestGy[nIdx];
        }
      };
      check(r + 1, c, 1.0);
      check(r, c + 1, 1.0);
      check(r + 1, c + 1, 1.414);
      check(r + 1, c - 1, 1.414);
    }
  }

  // Smooth double-angle tangent field
  const rawAngle = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const gx = nearestGx[i];
    const gy = nearestGy[i];
    // Blend from contour tangent (near edges, dist <= 5) to gentle horizontal course (far background)
    const haloWeight = Math.max(0, Math.min(1, 1 - (dist[i] - 1.2) / 5.5));
    if (haloWeight > 0.05 && Math.hypot(gx, gy) > 1e-3) {
      rawAngle[i] = (Math.atan2(gy, gx) + Math.PI / 2) * haloWeight;
    } else {
      rawAngle[i] = 0;
    }
  }

  const angles = new Float32Array(n);
  const centers: [number, number][] = new Array(n);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      let sinSum = 0;
      let cosSum = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = Math.min(rows - 1, Math.max(0, r + dr));
          const nc = Math.min(cols - 1, Math.max(0, c + dc));
          const a2 = rawAngle[nr * cols + nc] * 2;
          cosSum += Math.cos(a2);
          sinSum += Math.sin(a2);
        }
      }
      let ang = 0.5 * Math.atan2(sinSum, cosSum);
      while (ang > Math.PI / 4) ang -= Math.PI / 2;
      while (ang < -Math.PI / 4) ang += Math.PI / 2;
      angles[idx] = ang * 0.88;

      // Shift tessera center onto concentric contour course ("worm" halo ring) + stagger alternate courses
      let cx = c + 0.5;
      let cy = r + 0.5;
      const d = dist[idx];
      if (d <= 5.2) {
        const gNorm = Math.hypot(nearestGx[idx], nearestGy[idx]);
        if (gNorm > 1e-3) {
          const nx = nearestGx[idx] / gNorm;
          const ny = nearestGy[idx] / gNorm;
          const tx = -ny;
          const ty = nx;
          // Snap radial distance toward integer course band (0, 1, 2, 3, 4)
          const band = Math.round(d);
          const radialPull = (band - d) * 0.28;
          // Stagger alternate halo bands tangentially by 0.24 tile so joints interlock like real masonry
          const tangentStagger = (band % 2 === 1 ? 0.22 : -0.12) * (1 - d / 6);
          cx += nx * radialPull + tx * tangentStagger;
          cy += ny * radialPull + ty * tangentStagger;
        }
      } else if (r % 2 === 1) {
        // Gentle staggered courses in calm background
        cx += 0.22;
      }

      cx = Math.max(0.42, Math.min(cols - 0.42, cx));
      cy = Math.max(0.42, Math.min(rows - 0.42, cy));
      centers[idx] = [cx, cy];
    }
  }

  // Quick relaxation pass to prevent adjacent rotated tiles from colliding
  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      const idx = r * cols + c;
      let [cx, cy] = centers[idx];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const [nx, ny] = centers[(r + dr) * cols + (c + dc)];
          const dx = cx - nx;
          const dy = cy - ny;
          const dSq = dx * dx + dy * dy;
          const minSep = 0.84;
          if (dSq > 1e-5 && dSq < minSep * minSep) {
            const dLen = Math.sqrt(dSq);
            const push = (minSep - dLen) * 0.32;
            cx += (dx / dLen) * push;
            cy += (dy / dLen) * push;
          }
        }
      }
      centers[idx] = [
        Math.max(0.42, Math.min(cols - 0.42, cx)),
        Math.max(0.42, Math.min(rows - 0.42, cy)),
      ];
    }
  }

  return { centers, angles };
}

/**
 * True Roman Opus Palladianum (Crazy Paving / Broken Tile Voronoi Shards):
 * Generates jittered edge-aware Voronoi cells across [0..cols] x [0..rows],
 * clips each shard against its 5x5 neighborhood perpendicular bisectors,
 * and insets edges by half-grout for crisp uniform mortar lines.
 */
function buildPalladianumVoronoiShards(
  cols: number,
  rows: number,
  gradX: Float32Array,
  gradY: Float32Array,
  gradMag: Float32Array,
  groutRatio: number
): { polygons: [number, number][][]; centers: [number, number][] } {
  const n = rows * cols;
  const seedsX = new Float32Array(n);
  const seedsY = new Float32Array(n);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      // Organic jitter in [-0.33, +0.33]
      let jx = (deterministicJitter(r, c, 11) - 0.5) * 0.66;
      let jy = (deterministicJitter(r, c, 23) - 0.5) * 0.66;

      // Gently nudge seeds away from sharp edges so Voronoi bisectors fall ON image contours!
      const g = gradMag[idx];
      if (g > 8) {
        const inv = 1 / g;
        jx -= gradX[idx] * inv * 0.12;
        jy -= gradY[idx] * inv * 0.12;
      }

      seedsX[idx] = Math.max(0.18, Math.min(cols - 0.18, c + 0.5 + jx));
      seedsY[idx] = Math.max(0.18, Math.min(rows - 0.18, r + 0.5 + jy));
    }
  }

  const polygons: [number, number][][] = new Array(n);
  const centers: [number, number][] = new Array(n);
  const insetRatio = Math.max(0.03, Math.min(0.22, groutRatio * 0.62));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const sx = seedsX[idx];
      const sy = seedsY[idx];

      // Initial bounding box clipped to panel [0..cols] x [0..rows]
      const minX = Math.max(0, sx - 2.1);
      const maxX = Math.min(cols, sx + 2.1);
      const minY = Math.max(0, sy - 2.1);
      const maxY = Math.min(rows, sy + 2.1);

      let poly: [number, number][] = [
        [minX, minY],
        [maxX, minY],
        [maxX, maxY],
        [minX, maxY],
      ];

      const rMin = Math.max(0, r - 2);
      const rMax = Math.min(rows - 1, r + 2);
      const cMin = Math.max(0, c - 2);
      const cMax = Math.min(cols - 1, c + 2);

      for (let nr = rMin; nr <= rMax; nr++) {
        for (let nc = cMin; nc <= cMax; nc++) {
          if (nr === r && nc === c) continue;
          const nIdx = nr * cols + nc;
          const nx = seedsX[nIdx];
          const ny = seedsY[nIdx];
          const dx = nx - sx;
          const dy = ny - sy;
          const len = Math.hypot(dx, dy);
          if (len < 1e-5) continue;
          poly = clipPolygonHalfPlane(
            poly,
            (sx + nx) * 0.5,
            (sy + ny) * 0.5,
            dx / len,
            dy / len
          );
          if (poly.length < 3) break;
        }
      }

      if (poly.length < 3) {
        poly = [
          [c + 0.08, r + 0.08],
          [c + 0.92, r + 0.08],
          [c + 0.92, r + 0.92],
          [c + 0.08, r + 0.92],
        ];
      }

      // Compute polygon centroid
      let cx = 0;
      let cy = 0;
      for (const pt of poly) {
        cx += pt[0];
        cy += pt[1];
      }
      cx /= poly.length;
      cy /= poly.length;

      // Inset shard vertices slightly toward centroid to create uniform mortar joint
      const insetPoly: [number, number][] = poly.map(([px, py]) => [
        cx + (px - cx) * (1 - insetRatio),
        cy + (py - cy) * (1 - insetRatio),
      ]);

      polygons[idx] = insetPoly;
      centers[idx] = [cx, cy];
    }
  }

  return { polygons, centers };
}

export function calculateBom(
  cells: MosaicCell[],
  paletteById: Map<string, PaletteColor>,
  settings: MosaicSettings
): ColorUsageItem[] {
  const wholeMap = new Map<string, number>();
  const halfMap = new Map<string, number>();
  const quarterMap = new Map<string, number>();

  for (const cell of cells) {
    if (cell.isQuarter && cell.quarterColorIds) {
      for (const qId of cell.quarterColorIds) {
        quarterMap.set(qId, (quarterMap.get(qId) ?? 0) + 1);
      }
    } else if (cell.isSplit && cell.colorId2) {
      halfMap.set(cell.colorId, (halfMap.get(cell.colorId) ?? 0) + 1);
      halfMap.set(cell.colorId2, (halfMap.get(cell.colorId2) ?? 0) + 1);
    } else {
      wholeMap.set(cell.colorId, (wholeMap.get(cell.colorId) ?? 0) + 1);
    }
  }

  const allUsedIds = new Set<string>([
    ...wholeMap.keys(),
    ...halfMap.keys(),
    ...quarterMap.keys(),
  ]);
  const matMeta = MATERIAL_META[settings.material];
  const singleTileAreaM2 =
    (settings.tileSizeMm / 1000) * (settings.tileSizeMm / 1000);
  const singleTileWeightGrams =
    singleTileAreaM2 * matMeta.densityKgPerM2 * 1000;
  const singleTileAreaCm2 =
    (settings.tileSizeMm / 10) * (settings.tileSizeMm / 10);

  // Broken-tile Palladianum uses ~15% extra tile nipping waste per shard
  const palladianumFactor = settings.technique === 'palladianum' ? 1.12 : 1.0;

  let totalEquivalent = 0;
  const items: ColorUsageItem[] = [];

  allUsedIds.forEach((id) => {
    const color = paletteById.get(id);
    if (!color) return;
    const whole = wholeMap.get(id) ?? 0;
    const half = halfMap.get(id) ?? 0;
    const quarter = quarterMap.get(id) ?? 0;

    // 2 diagonal halves = 1 tile (+12% nipper shatter), 4 quarters = 1 tile (+18% double-cut shatter)
    const cutHalvesTiles = Math.ceil(half * 0.56);
    const cutQuartersTiles = Math.ceil(quarter * 0.295);
    const equivalent = Math.ceil(
      (whole + cutHalvesTiles + cutQuartersTiles) * palladianumFactor
    );
    totalEquivalent += equivalent;

    const withReserve = Math.ceil(
      equivalent * (1 + settings.reservePercent / 100)
    );
    const packsNeeded = Math.max(
      1,
      Math.ceil(withReserve / Math.max(1, settings.packSizeTiles))
    );

    items.push({
      color,
      wholeTiles: whole,
      halfTriangles: half,
      quarterTiles: quarter,
      equivalentTiles: equivalent,
      tilesWithReserve: withReserve,
      packsNeeded,
      areaCm2: Math.round(withReserve * singleTileAreaCm2),
      weightGrams: Math.round(withReserve * singleTileWeightGrams),
      percentage: 0,
    });
  });

  for (const item of items) {
    item.percentage =
      totalEquivalent > 0
        ? Number(((item.equivalentTiles / totalEquivalent) * 100).toFixed(1))
        : 0;
  }

  items.sort((a, b) => b.equivalentTiles - a.equivalentTiles);
  return items;
}

function analyzeViewingAndScale(
  cols: number,
  rows: number,
  actualWidthCm: number,
  actualHeightCm: number,
  splitCellsCount: number,
  quarterCellsCount: number,
  highGradientCells: number,
  internalContrastCells: number,
  settings: MosaicSettings,
  locale: Locale = 'en'
): ViewingAnalysis {
  const totalCells = cols * rows;
  const areaM2 = Number(((actualWidthCm * actualHeightCm) / 10000).toFixed(3));
  const pitchMm = settings.tileSizeMm + settings.groutMm;

  const splitBonus =
    settings.technique === 'tessellatum_split'
      ? quarterCellsCount > 0
        ? 0.74
        : 0.82
      : 1.0;
  const minDistanceM = Number(((pitchMm * 95 * splitBonus) / 1000).toFixed(1));
  const optimalDistanceM = Number(
    Math.max(minDistanceM + 0.4, (pitchMm * 155 * splitBonus) / 1000).toFixed(1)
  );

  const internalLossRatio = internalContrastCells / Math.max(1, totalCells);
  const subDetailBoost =
    settings.technique === 'tessellatum_split'
      ? 1.32 + Math.min(0.25, (quarterCellsCount / Math.max(1, totalCells)) * 2.4)
      : settings.technique === 'vermiculatum'
        ? 1.15
        : 1.0;
  const effectiveShortSide = Math.min(cols, rows) * subDetailBoost;

  const rawScore =
    52 +
    Math.min(44, (effectiveShortSide - 22) * 0.82) -
    internalLossRatio * 48;
  const detailScore = Math.max(12, Math.min(98, Math.round(rawScore)));

  let detailVerdict: ViewingAnalysis['detailVerdict'] = 'good';
  let recommendationText = '';
  let suggestedWidthCm = actualWidthCm;
  let suggestedTileMm = settings.tileSizeMm;

  if (detailScore >= 80) {
    detailVerdict = 'excellent';
    recommendationText =
      locale === 'uk'
        ? `Відмінна чіткість! Сітка ${cols}×${rows} (${totalCells} елементів) чудово передає контури. Мозаїка гарно читатиметься вже з ${minDistanceM} м, а найкраще розкриється з ~${optimalDistanceM} м.`
        : `Crisp detail! Grid ${cols}×${rows} (${totalCells} cells) captures contours accurately. Reads cleanly from ${minDistanceM} m and shines best at ~${optimalDistanceM} m.`;
  } else if (detailScore >= 62) {
    detailVerdict = 'good';
    recommendationText =
      locale === 'uk'
        ? `Збалансований робочий розмір (${cols}×${rows}). Дрібні деталі трохи узагальнені, зате збирати вдома комфортно. Для гостріших очей і ліній увімкніть підріз 1/2 та 1/4.`
        : `Balanced working size (${cols}×${rows}). Fine textures are gently simplified for comfortable home assembly. Enable 1/2 & 1/4 nipper cuts for sharper fine features.`;
  } else if (detailScore >= 44) {
    detailVerdict = 'coarse';
    suggestedTileMm = settings.tileSizeMm > 10 ? 10 : settings.tileSizeMm;
    suggestedWidthCm = Math.round(actualWidthCm * 1.45);
    recommendationText =
      locale === 'uk'
        ? `Плитка ${settings.tileSizeMm} мм завелика для дрібних деталей на форматі ${actualWidthCm}×${actualHeightCm} см. Радимо зменшити плитку до ${suggestedTileMm} мм або збільшити ширину панно до ~${suggestedWidthCm} см.`
        : `${settings.tileSizeMm} mm tiles are slightly large for fine details at ${actualWidthCm}×${actualHeightCm} cm. Try ${suggestedTileMm} mm tiles or widen the panel to ~${suggestedWidthCm} cm.`;
  } else {
    detailVerdict = 'too_coarse';
    suggestedTileMm = 10;
    suggestedWidthCm = Math.max(70, Math.round(actualWidthCm * 1.8));
    recommendationText =
      locale === 'uk'
        ? `Занадто груба сітка (${cols}×${rows}) — зображення розпадається на квадрати й читається лише здалеку (від ${optimalDistanceM} м). Зменшіть плитку до 10 мм або збільшіть ширину панно до ${suggestedWidthCm}+ см.`
        : `Grid (${cols}×${rows}) is too coarse — image breaks into blocks and only resolves from afar (${optimalDistanceM}+ m). Switch to 10 mm tiles or widen the panel to ${suggestedWidthCm}+ cm.`;
  }

  const matMeta = MATERIAL_META[settings.material];
  const tileCoverageRatio =
    (settings.tileSizeMm * settings.tileSizeMm) / (pitchMm * pitchMm);
  const totalWeightKg = Number(
    (areaM2 * tileCoverageRatio * matMeta.densityKgPerM2).toFixed(2)
  );

  const groutMult = settings.technique === 'palladianum' ? 1.18 : 1.1;
  const groutKgPerM2 =
    ((2 * settings.tileSizeMm) / (settings.tileSizeMm * settings.tileSizeMm)) *
    settings.groutMm *
    matMeta.thicknessMm *
    1.65;
  const groutWeightGrams = Math.round(groutKgPerM2 * areaM2 * 1000 * groutMult);

  const baseSpeedPerHour =
    settings.technique === 'palladianum'
      ? 115
      : settings.technique === 'vermiculatum'
        ? 140
        : 240;
  const effectiveWorkUnits =
    totalCells + splitCellsCount * 1.4 + quarterCellsCount * 3.2;
  const estimatedAssemblyHours = Number(
    Math.max(0.5, effectiveWorkUnits / baseSpeedPerHour).toFixed(1)
  );

  return {
    actualWidthCm,
    actualHeightCm,
    areaM2,
    cols,
    rows,
    totalCells,
    splitCellsCount,
    quarterCellsCount,
    minDistanceM,
    optimalDistanceM,
    detailScore,
    detailVerdict,
    recommendationText,
    suggestedWidthCm,
    suggestedTileMm,
    totalWeightKg,
    groutWeightGrams,
    estimatedAssemblyHours,
  };
}
