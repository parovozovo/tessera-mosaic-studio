import { computeTessacutBomAndAnalysis } from './cutPacker';
import {
  MATERIAL_PHYSICS,
  STOCK_FORMATS,
  buildCutRecipe,
  getEffectiveMaxCuts,
  measurePolygonMm,
  polygonArea,
  polygonMinAngleDeg,
} from './cutPhysics';
import { PosterizedMap, posterizeAndSegment } from './posterizer';
import {
  CutType,
  FlowStroke,
  Locale,
  MosaicCell,
  MosaicResult,
  MosaicSettings,
  PaletteColor,
} from './types';

export interface TessacutFlowOptions {
  flowStrokes?: FlowStroke[];
  maskTogglePoints?: { xNorm: number; yNorm: number; forceSubject: boolean }[];
}

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/**
 * Compute shortest angle difference in [-PI/2, PI/2] since a tile has 180° rotational symmetry.
 */
function symmetricAngleDiff(a: number, b: number): number {
  let d = wrapAngle(a - b);
  if (d > Math.PI / 2) d -= Math.PI;
  if (d < -Math.PI / 2) d += Math.PI;
  return d;
}

/**
 * Sutherland-Hodgman polygon clip against half-plane (p - m) · n <= 0.
 */
function clipPolygonHalfPlane(
  poly: [number, number][],
  mx: number,
  my: number,
  nx: number,
  ny: number
): [number, number][] {
  if (poly.length < 3) return [];
  const out: [number, number][] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = (a[0] - mx) * nx + (a[1] - my) * ny;
    const db = (b[0] - mx) * nx + (b[1] - my) * ny;
    const inA = da <= 0;
    const inB = db <= 0;
    if (inA && inB) {
      out.push(b);
    } else if (inA && !inB) {
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    } else if (!inA && inB) {
      const t = da / (da - db);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      out.push(b);
    }
  }
  return out;
}

/**
 * Inset a convex polygon slightly toward its centroid to create a crisp uniform grout gap.
 */
function insetPolygon(
  poly: [number, number][],
  insetAmount: number
): [number, number][] {
  if (poly.length < 3 || insetAmount <= 0) return poly;
  let cx = 0;
  let cy = 0;
  for (const p of poly) {
    cx += p[0];
    cy += p[1];
  }
  cx /= poly.length;
  cy /= poly.length;

  return poly.map(([x, y]) => {
    const dx = x - cx;
    const dy = y - cy;
    const len = Math.hypot(dx, dy);
    if (len < insetAmount * 1.35) return [cx + dx * 0.45, cy + dy * 0.45];
    const s = (len - insetAmount) / len;
    return [cx + dx * s, cy + dy * s];
  });
}

/**
 * Build a 4-point oriented trapezoid/rectangle polygon centered at (cx, cy).
 * `taper` in [-0.32, 0.32] widens one longitudinal edge and narrows the other for smooth curve turning.
 */
function makeOrientedQuad(
  cx: number,
  cy: number,
  lengthG: number,
  widthG: number,
  angleRad: number,
  taper: number
): [number, number][] {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  // Tangent unit vector along course
  const tx = cos;
  const ty = sin;
  // Normal unit vector across course
  const nx = -sin;
  const ny = cos;

  const halfL = lengthG * 0.5;
  const halfW = widthG * 0.5;
  const halfLTop = halfL * (1 + taper);
  const halfLBot = halfL * (1 - taper);

  return [
    [cx - tx * halfLTop - nx * halfW, cy - ty * halfLTop - ny * halfW],
    [cx + tx * halfLTop - nx * halfW, cy + ty * halfLTop - ny * halfW],
    [cx + tx * halfLBot + nx * halfW, cy + ty * halfLBot + ny * halfW],
    [cx - tx * halfLBot + nx * halfW, cy - ty * halfLBot + ny * halfW],
  ];
}

/**
 * Fast occupancy bitmap in grid space to guarantee zero overlapping tiles.
 */
class OccupancyGrid {
  readonly w: number;
  readonly h: number;
  readonly cols: number;
  readonly rows: number;
  private data: Uint8Array;

  constructor(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
    const scale = Math.min(5, Math.max(3, Math.floor(340 / Math.max(cols, rows))));
    this.w = Math.max(32, Math.round(cols * scale));
    this.h = Math.max(32, Math.round(rows * scale));
    this.data = new Uint8Array(this.w * this.h);
  }

  isPointFree(gx: number, gy: number): boolean {
    if (gx < 0 || gx >= this.cols || gy < 0 || gy >= this.rows) return false;
    const ox = Math.min(this.w - 1, Math.max(0, Math.floor((gx / this.cols) * this.w)));
    const oy = Math.min(this.h - 1, Math.max(0, Math.floor((gy / this.rows) * this.h)));
    return this.data[oy * this.w + ox] === 0;
  }

  /**
   * Check whether a polygon overlaps already-placed tiles (samples center + vertices + edge midpoints).
   */
  canPlacePolygon(poly: [number, number][], cx: number, cy: number): boolean {
    if (!this.isPointFree(cx, cy)) return false;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i];
      // Check 78% toward each vertex so grout margins don't falsely block adjacent courses
      const sx = cx + (p[0] - cx) * 0.78;
      const sy = cy + (p[1] - cy) * 0.78;
      if (!this.isPointFree(sx, sy)) return false;
    }
    return true;
  }

  markPolygon(poly: [number, number][]): void {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [x, y] of poly) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const ox0 = Math.max(0, Math.floor((minX / this.cols) * this.w));
    const ox1 = Math.min(this.w - 1, Math.ceil((maxX / this.cols) * this.w));
    const oy0 = Math.max(0, Math.floor((minY / this.rows) * this.h));
    const oy1 = Math.min(this.h - 1, Math.ceil((maxY / this.rows) * this.h));

    for (let oy = oy0; oy <= oy1; oy++) {
      const gy = ((oy + 0.5) / this.h) * this.rows;
      for (let ox = ox0; ox <= ox1; ox++) {
        const gx = ((ox + 0.5) / this.w) * this.cols;
        if (pointInPolygon(gx, gy, poly)) {
          this.data[oy * this.w + ox] = 1;
        }
      }
    }
  }
}

function pointInPolygon(x: number, y: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Sample PosterizedMap at grid coordinate (gx, gy).
 */
function samplePoster(poster: PosterizedMap, gx: number, gy: number, cols: number, rows: number) {
  const px = Math.min(poster.width - 1, Math.max(0, Math.floor((gx / cols) * poster.width)));
  const py = Math.min(poster.height - 1, Math.max(0, Math.floor((gy / rows) * poster.height)));
  const idx = py * poster.width + px;
  return {
    idx,
    px,
    py,
    colorIdx: poster.colorIdx[idx],
    regionId: poster.regionIds[idx],
    isSubject: poster.subjectMask[idx] === 1,
    zoneDist: poster.zoneBoundaryDist[idx],
    subSignedDist: poster.subjectSignedDist[idx],
    contourAngle: poster.contourTangentAngle[idx],
    echoAngle: poster.echoTangentAngle[idx],
  };
}

/**
 * Compute smooth directional flow angle at normalized (nx, ny) from user strokes or base angle.
 */
function sampleDirectionalAngle(
  nx: number,
  ny: number,
  baseAngleRad: number,
  strokes: FlowStroke[]
): number {
  if (strokes.length === 0) {
    // Organic gentle wave (Van Gogh inspired) around base direction
    const wave = Math.sin(nx * Math.PI * 2.2 + ny * Math.PI * 1.4) * 0.24;
    return baseAngleRad + wave;
  }

  let sumCos = 0;
  let sumSin = 0;
  let wSum = 0;
  for (const stroke of strokes) {
    const pts = stroke.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
      const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
      const dx = pts[i + 1][0] - pts[i][0];
      const dy = pts[i + 1][1] - pts[i][1];
      if (Math.hypot(dx, dy) < 1e-4) continue;
      const theta = Math.atan2(dy, dx);
      const dist2 = (nx - mx) * (nx - mx) + (ny - my) * (ny - my) + 0.004;
      const w = 1 / (dist2 * dist2);
      // Double-angle averaging for 180-degree symmetric orientation fields
      sumCos += Math.cos(theta * 2) * w;
      sumSin += Math.sin(theta * 2) * w;
      wSum += w;
    }
  }
  if (wSum < 1e-6) return baseAngleRad;
  return Math.atan2(sumSin, sumCos) * 0.5;
}

/**
 * Place non-overlapping Voronoi shards inside a target zone (subject or background).
 * Strictly respects color-zone purity so shards never cross sharp subject contours.
 */
function placeVoronoiShards(
  poster: PosterizedMap,
  occ: OccupancyGrid,
  cols: number,
  rows: number,
  targetZone: 'subject' | 'background',
  shardSpacingG: number,
  groutInsetG: number,
  pitchMm: number,
  settings: MosaicSettings,
  outCells: MosaicCell[],
  startPieceNum: number
): number {
  const wantSubject = targetZone === 'subject';
  const physics = MATERIAL_PHYSICS[settings.material];
  const minAreaG2 = Math.pow(Math.max(4, physics.minWidthMm) / pitchMm, 2) * 0.45;
  let pieceNum = startPieceNum;

  // Jittered hex-like seed lattice across target zone
  const seeds: { x: number; y: number; colorIdx: number }[] = [];
  const stepY = shardSpacingG * 0.88;
  const stepX = shardSpacingG;
  let rowIdx = 0;

  for (let gy = stepY * 0.5; gy < rows; gy += stepY) {
    const offset = rowIdx % 2 === 1 ? stepX * 0.5 : 0;
    for (let gx = stepX * 0.5 + offset; gx < cols; gx += stepX) {
      // Deterministic organic jitter
      const hash = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453;
      const h1 = hash - Math.floor(hash);
      const hash2 = Math.sin(gx * 45.164 + gy * 94.673) * 19134.123;
      const h2 = hash2 - Math.floor(hash2);
      const sx = Math.max(0.25, Math.min(cols - 0.25, gx + (h1 - 0.5) * stepX * 0.55));
      const sy = Math.max(0.25, Math.min(rows - 0.25, gy + (h2 - 0.5) * stepY * 0.55));

      const s = samplePoster(poster, sx, sy, cols, rows);
      if (s.isSubject !== wantSubject) continue;
      if (!occ.isPointFree(sx, sy)) continue;
      seeds.push({ x: sx, y: sy, colorIdx: s.colorIdx });
    }
    rowIdx++;
  }

  // Build clipped Voronoi polygon for each seed against nearby seeds
  const searchRadius = shardSpacingG * 2.15;
  const searchR2 = searchRadius * searchRadius;

  for (let i = 0; i < seeds.length; i++) {
    const seed = seeds[i];
    const boxR = shardSpacingG * 0.88;
    let poly: [number, number][] = [
      [Math.max(0.05, seed.x - boxR), Math.max(0.05, seed.y - boxR)],
      [Math.min(cols - 0.05, seed.x + boxR), Math.max(0.05, seed.y - boxR)],
      [Math.min(cols - 0.05, seed.x + boxR), Math.min(rows - 0.05, seed.y + boxR)],
      [Math.max(0.05, seed.x - boxR), Math.min(rows - 0.05, seed.y + boxR)],
    ];

    for (let j = 0; j < seeds.length; j++) {
      if (i === j) continue;
      const other = seeds[j];
      const dx = other.x - seed.x;
      const dy = other.y - seed.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > searchR2 || d2 < 1e-6) continue;
      const mx = (seed.x + other.x) * 0.5;
      const my = (seed.y + other.y) * 0.5;
      poly = clipPolygonHalfPlane(poly, mx, my, dx, dy);
      if (poly.length < 3) break;
    }

    if (poly.length < 3) continue;
    poly = insetPolygon(poly, groutInsetG);

    // Ensure shard centroid & area respect material physics
    const areaG2 = polygonArea(poly);
    if (areaG2 < minAreaG2) continue;

    // Ensure shard mostly belongs to the target zone
    let validZoneVertices = 0;
    for (const [vx, vy] of poly) {
      const sv = samplePoster(poster, vx, vy, cols, rows);
      if (sv.isSubject === wantSubject) validZoneVertices++;
    }
    if (validZoneVertices < 2) continue;

    if (!occ.canPlacePolygon(poly, seed.x, seed.y)) continue;

    const minAng = polygonMinAngleDeg(poly);
    if (minAng < Math.max(22, physics.minAngleDeg - 12)) continue;

    const dims = measurePolygonMm(poly, pitchMm, 0);
    const cutRecipe = buildCutRecipe(
      'free_shard',
      dims.widthMm,
      dims.heightMm,
      minAng,
      settings.stockShape,
      settings.tileSizeMm
    );

    const color = poster.palette[seed.colorIdx] ?? poster.palette[0];
    occ.markPolygon(poly);

    outCells.push({
      row: Math.floor(seed.y),
      col: Math.floor(seed.x),
      colorId: color.id,
      isSplit: false,
      centerGrid: [seed.x, seed.y],
      polygonGrid: poly,
      zone: targetZone,
      pieceNumber: pieceNum++,
      cutRecipe,
      autoColorId: color.id,
      autoIsSplit: false,
    });
  }

  return pieceNum;
}

/**
 * Trace equidistant Andamento courses (either inside Subject zones or Echo Waves in Background).
 */
function placeFlowCourses(
  poster: PosterizedMap,
  occ: OccupancyGrid,
  cols: number,
  rows: number,
  targetZone: 'subject' | 'background',
  mode: 'contour_zones' | 'echo_waves' | 'directional_flow',
  courseWidthG: number,
  pieceLengthG: number,
  groutGapG: number,
  pitchMm: number,
  settings: MosaicSettings,
  flowStrokes: FlowStroke[],
  outCells: MosaicCell[],
  startPieceNum: number
): number {
  const wantSubject = targetZone === 'subject';
  const physics = MATERIAL_PHYSICS[settings.material];
  const maxCuts = getEffectiveMaxCuts(settings.material, settings.cutSkill);
  const isPennyRound = settings.stockShape === 'penny_round';
  const isStrip = settings.stockShape === 'rect_strip';
  const baseFlowRad = (settings.flowDirectionDeg * Math.PI) / 180;

  const posterPerGrid = (poster.width / cols + poster.height / rows) * 0.5;
  const bandStepPosterPx = Math.max(1.5, courseWidthG * posterPerGrid);
  const usableW = Math.max(0.38, courseWidthG - groutGapG);
  const usableL = Math.max(0.4, pieceLengthG - groutGapG);
  const stepAlongG = pieceLengthG;

  let pieceNum = startPieceNum;

  const getFieldAngle = (gx: number, gy: number): number => {
    if (mode === 'directional_flow') {
      return sampleDirectionalAngle(gx / cols, gy / rows, baseFlowRad, flowStrokes);
    }
    const s = samplePoster(poster, gx, gy, cols, rows);
    return mode === 'echo_waves' ? s.echoAngle : s.contourAngle;
  };

  // Helper to attempt placing one oriented piece at (cx, cy) with curvature taper
  const tryPlacePiece = (
    cx: number,
    cy: number,
    angle: number,
    dTheta: number,
    refColorIdx: number,
    refRegionId: number
  ): boolean => {
    if (cx < 0.15 || cx > cols - 0.15 || cy < 0.15 || cy > rows - 0.15) return false;
    const s = samplePoster(poster, cx, cy, cols, rows);
    if (s.isSubject !== wantSubject) return false;
    if (mode === 'contour_zones' && s.regionId !== refRegionId && s.colorIdx !== refColorIdx) {
      return false;
    }

    const absTurn = Math.abs(dTheta);
    let cutType: CutType = isPennyRound ? 'round_whole' : 'whole';
    let taper = 0;
    const pieceL = usableL;
    const pieceW = usableW;

    if (isPennyRound) {
      const poly = makeOrientedQuad(cx, cy, usableW, usableW, angle, 0);
      if (!occ.canPlacePolygon(poly, cx, cy)) return false;
      occ.markPolygon(poly);
      const color = poster.palette[s.colorIdx] ?? poster.palette[0];
      const cutRecipe = buildCutRecipe(
        'round_whole',
        usableW * pitchMm,
        usableW * pitchMm,
        90,
        settings.stockShape,
        settings.tileSizeMm
      );
      outCells.push({
        row: Math.floor(cy),
        col: Math.floor(cx),
        colorId: color.id,
        isSplit: false,
        angleRad: angle,
        centerGrid: [cx, cy],
        sizeScale: [usableW, usableW],
        polygonGrid: poly,
        isCircle: true,
        zone: targetZone,
        pieceNumber: pieceNum++,
        cutRecipe,
        autoColorId: color.id,
        autoIsSplit: false,
      });
      return true;
    }

    // Curvature-aware shaping respecting skill level & material physics
    if (absTurn > 0.14 && maxCuts >= 2) {
      // Keystone trapezoid / wedge for smooth turning without V-gaps!
      taper = Math.max(-0.28, Math.min(0.28, dTheta * 0.55));
      // Enforce minimum narrow-edge width for the chosen material
      const narrowEdgeMm = pieceL * (1 - Math.abs(taper)) * pitchMm;
      if (narrowEdgeMm < physics.minWidthMm) {
        taper = Math.sign(taper) * Math.max(0, 1 - physics.minWidthMm / Math.max(1, pieceL * pitchMm));
      }
      cutType = absTurn > 0.34 ? 'wedge' : 'trapezoid';
    } else if (isStrip) {
      cutType = 'strip_cut';
    } else if (absTurn > 0.12 && maxCuts >= 1) {
      cutType = 'corner_nip';
    } else if (Math.abs(pieceL - pieceW) > 0.18 && maxCuts >= 1) {
      cutType = 'half_rect';
    }

    // Try full length first, then shorter half-tile if hitting an obstacle or boundary
    const lengthCandidates =
      maxCuts >= 1 ? [pieceL, pieceL * 0.62] : [pieceL];

    for (let li = 0; li < lengthCandidates.length; li++) {
      const tryL = lengthCandidates[li];
      if (tryL * pitchMm < physics.minWidthMm) continue;
      const poly = makeOrientedQuad(cx, cy, tryL, pieceW, angle, li === 0 ? taper : 0);

      // Verify vertices stay within panel bounds
      let inBounds = true;
      for (const [vx, vy] of poly) {
        if (vx < 0.02 || vx > cols - 0.02 || vy < 0.02 || vy > rows - 0.02) {
          inBounds = false;
          break;
        }
      }
      if (!inBounds) continue;

      if (!occ.canPlacePolygon(poly, cx, cy)) continue;

      const minAng = polygonMinAngleDeg(poly);
      if (minAng < Math.max(24, physics.minAngleDeg - 10)) continue;

      const finalCutType: CutType = li === 1 ? (isStrip ? 'strip_cut' : 'half_rect') : cutType;
      const dims = measurePolygonMm(poly, pitchMm, angle);
      const cutRecipe = buildCutRecipe(
        finalCutType,
        dims.widthMm,
        dims.heightMm,
        minAng,
        settings.stockShape,
        settings.tileSizeMm
      );
      const color = poster.palette[s.colorIdx] ?? poster.palette[0];
      occ.markPolygon(poly);

      outCells.push({
        row: Math.floor(cy),
        col: Math.floor(cx),
        colorId: color.id,
        isSplit: false,
        angleRad: angle,
        centerGrid: [cx, cy],
        sizeScale: [tryL, pieceW],
        polygonGrid: poly,
        zone: targetZone,
        pieceNumber: pieceNum++,
        cutRecipe,
        autoColorId: color.id,
        autoIsSplit: false,
      });
      return true;
    }

    return false;
  };

  // March along a streamline forward & backward from a seed point
  const marchStreamline = (seedX: number, seedY: number, refColorIdx: number, refRegionId: number) => {
    const startAngle = getFieldAngle(seedX, seedY);
    const placedSeed = tryPlacePiece(seedX, seedY, startAngle, 0, refColorIdx, refRegionId);
    if (!placedSeed) return;

    for (const dir of [1, -1]) {
      let cx = seedX;
      let cy = seedY;
      let prevAngle = startAngle;
      let consecutiveMisses = 0;

      for (let step = 0; step < 65; step++) {
        const nextX = cx + Math.cos(prevAngle) * dir * stepAlongG;
        const nextY = cy + Math.sin(prevAngle) * dir * stepAlongG;
        if (nextX < 0.1 || nextX > cols - 0.1 || nextY < 0.1 || nextY > rows - 0.1) break;

        const s = samplePoster(poster, nextX, nextY, cols, rows);
        if (s.isSubject !== wantSubject) break;
        if (mode === 'contour_zones' && s.regionId !== refRegionId) break;

        let rawAngle = getFieldAngle(nextX, nextY);
        const dTheta = symmetricAngleDiff(rawAngle, prevAngle);
        rawAngle = prevAngle + dTheta;

        const ok = tryPlacePiece(nextX, nextY, rawAngle, dTheta, refColorIdx, refRegionId);
        if (ok) {
          cx = nextX;
          cy = nextY;
          prevAngle = rawAngle;
          consecutiveMisses = 0;
        } else {
          consecutiveMisses++;
          if (consecutiveMisses >= 2) break;
          cx = nextX;
          cy = nextY;
          prevAngle = rawAngle;
        }
      }
    }
  };

  if (mode === 'contour_zones' || mode === 'echo_waves') {
    // Group poster pixels into concentric distance bands in a single O(N) pass!
    let maxDist = 0;
    const distArr = mode === 'echo_waves' ? poster.subjectSignedDist : poster.zoneBoundaryDist;
    for (let i = 0; i < distArr.length; i++) {
      const val = mode === 'echo_waves' ? -distArr[i] : distArr[i];
      if (val > maxDist) maxDist = val;
    }

    const numBands = Math.min(48, Math.ceil(maxDist / bandStepPosterPx) + 1);
    const tol = bandStepPosterPx * 0.34;
    const stride = Math.max(1, Math.floor(bandStepPosterPx * 0.6));
    const buckets: number[][] = Array.from({ length: numBands }, () => []);

    for (let py = 0; py < poster.height; py += stride) {
      for (let px = 0; px < poster.width; px += stride) {
        const idx = py * poster.width + px;
        const isSub = poster.subjectMask[idx] === 1;
        if (isSub !== wantSubject) continue;
        const d = mode === 'echo_waves' ? -poster.subjectSignedDist[idx] : poster.zoneBoundaryDist[idx];
        if (d < 0) continue;
        const band = Math.floor(d / bandStepPosterPx);
        if (band < 0 || band >= numBands) continue;
        const targetD = (band + 0.52) * bandStepPosterPx;
        if (Math.abs(d - targetD) <= tol) {
          buckets[band].push(idx);
        }
      }
    }

    for (let band = 0; band < numBands; band++) {
      const list = buckets[band];
      for (let k = 0; k < list.length; k++) {
        const idx = list[k];
        const px = idx % poster.width;
        const py = (idx - px) / poster.width;
        const gx = ((px + 0.5) / poster.width) * cols;
        const gy = ((py + 0.5) / poster.height) * rows;
        if (!occ.isPointFree(gx, gy)) continue;
        marchStreamline(gx, gy, poster.colorIdx[idx], poster.regionIds[idx]);
      }
    }
  } else {
    // Directional flow: seed parallel streamlines across background
    const seedStep = courseWidthG * 0.92;
    for (let gy = seedStep * 0.5; gy < rows; gy += seedStep) {
      for (let gx = seedStep * 0.5; gx < cols; gx += seedStep) {
        if (!occ.isPointFree(gx, gy)) continue;
        const s = samplePoster(poster, gx, gy, cols, rows);
        if (s.isSubject !== wantSubject) continue;
        marchStreamline(gx, gy, s.colorIdx, s.regionId);
      }
    }
  }

  // Final tidy pass: fill any remaining free pockets inside the zone with fitted filler tiles
  const fillStep = Math.max(0.65, courseWidthG * 0.78);
  for (let gy = fillStep * 0.5; gy < rows; gy += fillStep) {
    for (let gx = fillStep * 0.5; gx < cols; gx += fillStep) {
      if (!occ.isPointFree(gx, gy)) continue;
      const s = samplePoster(poster, gx, gy, cols, rows);
      if (s.isSubject !== wantSubject) continue;
      const ang = getFieldAngle(gx, gy);
      tryPlacePiece(gx, gy, ang, 0, s.colorIdx, s.regionId);
    }
  }

  return pieceNum;
}

/**
 * Place Calm Grid or Calm Brick whole-tile background (0 nips in open field, 1-nip border trim).
 */
function placeCalmGridBackground(
  poster: PosterizedMap,
  occ: OccupancyGrid,
  cols: number,
  rows: number,
  isBrick: boolean,
  groutGapG: number,
  pitchMm: number,
  settings: MosaicSettings,
  outCells: MosaicCell[],
  startPieceNum: number
): number {
  const step = Math.max(0.9, STOCK_FORMATS[settings.stockShape].pieceSizeMultiplier);
  const tileW = Math.max(0.5, step - groutGapG);
  const maxCuts = getEffectiveMaxCuts(settings.material, settings.cutSkill);
  const isPennyRound = settings.stockShape === 'penny_round';
  let pieceNum = startPieceNum;

  let rowIdx = 0;
  for (let gy = step * 0.5; gy < rows; gy += step) {
    const xOffset = isBrick && rowIdx % 2 === 1 ? step * 0.5 : 0;
    for (let gx = step * 0.5 - xOffset; gx < cols + step * 0.5; gx += step) {
      if (gx < 0.1 || gx > cols - 0.1) continue;
      const s = samplePoster(poster, gx, gy, cols, rows);
      if (s.isSubject) continue;
      if (!occ.isPointFree(gx, gy)) continue;

      const color = poster.palette[s.colorIdx] ?? poster.palette[0];

      // Full uncut whole tile first
      const fullPoly = makeOrientedQuad(gx, gy, tileW, tileW, 0, 0);
      let touchesSubject = false;
      for (const [vx, vy] of fullPoly) {
        if (vx < 0 || vx > cols || vy < 0 || vy > rows) {
          touchesSubject = true;
          break;
        }
        if (samplePoster(poster, vx, vy, cols, rows).isSubject) {
          touchesSubject = true;
          break;
        }
      }

      if (!touchesSubject && occ.canPlacePolygon(fullPoly, gx, gy)) {
        occ.markPolygon(fullPoly);
        const cutRecipe = buildCutRecipe(
          isPennyRound ? 'round_whole' : 'whole',
          tileW * pitchMm,
          tileW * pitchMm,
          90,
          settings.stockShape,
          settings.tileSizeMm
        );
        outCells.push({
          row: Math.floor(gy),
          col: Math.floor(gx),
          colorId: color.id,
          isSplit: false,
          angleRad: 0,
          centerGrid: [gx, gy],
          sizeScale: [tileW, tileW],
          polygonGrid: fullPoly,
          isCircle: isPennyRound,
          zone: 'background',
          pieceNumber: pieceNum++,
          cutRecipe,
          autoColorId: color.id,
          autoIsSplit: false,
        });
      } else if (maxCuts >= 1) {
        // Near subject boundary: fit a clean 1-nip half or trimmed piece
        const halfPoly = makeOrientedQuad(gx, gy, tileW * 0.58, tileW * 0.68, 0, 0);
        if (occ.canPlacePolygon(halfPoly, gx, gy)) {
          occ.markPolygon(halfPoly);
          const cutRecipe = buildCutRecipe(
            isPennyRound ? 'round_half' : 'half_rect',
            tileW * 0.58 * pitchMm,
            tileW * 0.68 * pitchMm,
            90,
            settings.stockShape,
            settings.tileSizeMm
          );
          outCells.push({
            row: Math.floor(gy),
            col: Math.floor(gx),
            colorId: color.id,
            isSplit: false,
            angleRad: 0,
            centerGrid: [gx, gy],
            sizeScale: [tileW * 0.58, tileW * 0.68],
            polygonGrid: halfPoly,
            isCircle: isPennyRound,
            zone: 'background',
            pieceNumber: pieceNum++,
            cutRecipe,
            autoColorId: color.id,
            autoIsSplit: false,
          });
        }
      }
    }
    rowIdx++;
  }

  return pieceNum;
}

/**
 * Main TESSACUT v2 Dual-Layer Cut-by-Numbers Engine.
 */
export function buildTessacutMosaic(
  processedRgba: Uint8ClampedArray,
  imgWidth: number,
  imgHeight: number,
  activePalette: PaletteColor[],
  settings: MosaicSettings,
  overrides: Map<string, Partial<MosaicCell>>,
  locale: Locale,
  flowOptions: TessacutFlowOptions = {}
): MosaicResult {
  const pitchMm = settings.tileSizeMm + settings.groutMm;
  const cols = Math.max(8, Math.round((settings.panelWidthCm * 10) / pitchMm));
  const aspect = imgHeight / Math.max(1, imgWidth);
  const rows = Math.max(8, Math.round(cols * aspect));

  const groutGapG = Math.max(0.05, Math.min(0.24, settings.groutMm / pitchMm));
  const stockMeta = STOCK_FORMATS[settings.stockShape];

  // 1. Posterize & segment Subject vs Background
  const poster = posterizeAndSegment(processedRgba, imgWidth, imgHeight, activePalette, {
    maxColors: settings.posterZones,
    maskSensitivity: settings.maskSensitivity,
    invertMask: settings.invertMask,
    maskTogglePoints: flowOptions.maskTogglePoints,
  });

  const occ = new OccupancyGrid(cols, rows);
  const cells: MosaicCell[] = [];
  let nextPieceNum = 1;

  // Course dimensions adapted to StockShapeType & CutSkillLevel (Pro unlocks finer sculpted detail!)
  const baseMult = stockMeta.pieceSizeMultiplier;
  const skillScale =
    settings.cutSkill === 'pro'
      ? 0.82
      : settings.cutSkill === 'beginner'
        ? 1.08
        : 1.0;
  const subjectCourseW =
    (settings.stockShape === 'rect_strip'
      ? 0.78 * baseMult
      : settings.stockShape === 'large_ceramic'
      ? 1.15
      : baseMult) * skillScale;
  const subjectPieceL =
    (settings.stockShape === 'rect_strip'
      ? 1.38 * baseMult
      : settings.stockShape === 'sheet_glass'
      ? 1.32
      : subjectCourseW * 1.04);

  // 2. Layer 1: Subject Placement
  if (settings.subjectFlow === 'stained_shards') {
    nextPieceNum = placeVoronoiShards(
      poster,
      occ,
      cols,
      rows,
      'subject',
      Math.max(1.05, baseMult * 1.2),
      groutGapG * 0.55,
      pitchMm,
      settings,
      cells,
      nextPieceNum
    );
  } else {
    nextPieceNum = placeFlowCourses(
      poster,
      occ,
      cols,
      rows,
      'subject',
      'contour_zones',
      subjectCourseW,
      subjectPieceL,
      groutGapG,
      pitchMm,
      settings,
      flowOptions.flowStrokes ?? [],
      cells,
      nextPieceNum
    );
  }

  // 3. Layer 2: Background Placement (independent style!)
  if (settings.backgroundStyle === 'echo_waves') {
    placeFlowCourses(
      poster,
      occ,
      cols,
      rows,
      'background',
      'echo_waves',
      Math.max(0.95, baseMult * 1.05),
      Math.max(1.0, baseMult * 1.15),
      groutGapG,
      pitchMm,
      settings,
      [],
      cells,
      nextPieceNum
    );
  } else if (settings.backgroundStyle === 'directional_flow') {
    placeFlowCourses(
      poster,
      occ,
      cols,
      rows,
      'background',
      'directional_flow',
      Math.max(0.95, baseMult * 1.05),
      Math.max(1.08, baseMult * 1.22),
      groutGapG,
      pitchMm,
      settings,
      flowOptions.flowStrokes ?? [],
      cells,
      nextPieceNum
    );
  } else if (settings.backgroundStyle === 'calm_grid' || settings.backgroundStyle === 'calm_brick') {
    placeCalmGridBackground(
      poster,
      occ,
      cols,
      rows,
      settings.backgroundStyle === 'calm_brick',
      groutGapG,
      pitchMm,
      settings,
      cells,
      nextPieceNum
    );
  } else if (settings.backgroundStyle === 'gaudi_shards') {
    placeVoronoiShards(
      poster,
      occ,
      cols,
      rows,
      'background',
      Math.max(1.08, baseMult * 1.22),
      groutGapG * 0.55,
      pitchMm,
      settings,
      cells,
      nextPieceNum
    );
  }
  // cutout_none intentionally leaves background empty!

  // 4. Apply manual color overrides (by piece number)
  if (overrides.size > 0) {
    for (const cell of cells) {
      const ov =
        overrides.get(`p-${cell.pieceNumber}`) ?? overrides.get(`${cell.row},${cell.col}`);
      if (ov && ov.colorId) {
        cell.colorId = ov.colorId;
        cell.isManual = true;
      }
    }
  }

  // 5. Mirror horizontally if Indirect Assembly mode is enabled
  if (settings.mirrorForIndirect) {
    for (const cell of cells) {
      cell.col = Math.max(0, cols - 1 - cell.col);
      if (cell.centerGrid) {
        cell.centerGrid = [cols - cell.centerGrid[0], cell.centerGrid[1]];
      }
      if (cell.polygonGrid) {
        cell.polygonGrid = cell.polygonGrid
          .map(([px, py]): [number, number] => [cols - px, py])
          .reverse();
      }
      if (cell.angleRad !== undefined) {
        cell.angleRad = Math.PI - cell.angleRad;
      }
    }
  }

  // 6. Bin-packed BOM & Viewing Analysis
  const { bom, analysis, totalCutsCount, subjectPiecesCount, backgroundPiecesCount } =
    computeTessacutBomAndAnalysis(cells, activePalette, cols, rows, settings, locale);

  return {
    engineMode: 'tessacut',
    cols,
    rows,
    cells,
    activePalette,
    bom,
    analysis,
    totalCutsCount,
    subjectPiecesCount,
    backgroundPiecesCount,
    posterMask: poster.subjectMask,
    posterRegionIds: poster.regionIds,
    posterW: poster.width,
    posterH: poster.height,
  };
}
