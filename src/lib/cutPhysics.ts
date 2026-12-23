import {
  CutRecipe,
  CutSkillLevel,
  CutType,
  Locale,
  MaterialType,
  StockShapeType,
} from './types';

export interface MaterialPhysics {
  material: MaterialType;
  maxCutsAllowed: number;
  minWidthMm: number;
  minAngleDeg: number;
  /** Default recommended stock shape when switching to this material */
  defaultStock: StockShapeType;
  /** Breakage/waste factor multiplier for cuts */
  cutWasteFactor: number;
  noteEn: string;
  noteUk: string;
}

export const MATERIAL_PHYSICS: Record<MaterialType, MaterialPhysics> = {
  glass: {
    material: 'glass',
    maxCutsAllowed: 3,
    minWidthMm: 5.0,
    minAngleDeg: 38,
    defaultStock: 'square_tile',
    cutWasteFactor: 1.15,
    noteEn: 'Pressed glass squares: 1–3 crisp wheeled-nipper cuts; avoids <5 mm needles.',
    noteUk: 'Пресована скляна плитка: 1–3 чіткі різи кусачками; без тонких голок <5 мм.',
  },
  stained_glass: {
    material: 'stained_glass',
    maxCutsAllowed: 5,
    minWidthMm: 3.2,
    minAngleDeg: 24,
    defaultStock: 'sheet_glass',
    cutWasteFactor: 1.12,
    noteEn: 'Softglas / Tiffany sheets: cuts effortlessly into narrow petals, curves, and wedges.',
    noteUk: 'Softglas / Tiffany листи: ріжеться як масло на вузькі пелюстки, дуги й клини.',
  },
  smalti: {
    material: 'smalti',
    maxCutsAllowed: 3,
    minWidthMm: 4.0,
    minAngleDeg: 34,
    defaultStock: 'rect_strip',
    cutWasteFactor: 1.18,
    noteEn: 'Artistic smalti strips: cross-chop quickly along flow curves for lively Roman facets.',
    noteUk: 'Смужки смальти: швидко рубаються впоперек уздовж кривих потоку для живого сколу.',
  },
  ceramic: {
    material: 'ceramic',
    maxCutsAllowed: 3,
    minWidthMm: 6.5,
    minAngleDeg: 48,
    defaultStock: 'large_ceramic',
    cutWasteFactor: 1.2,
    noteEn: 'Glazed ceramic: confident blunt cuts (≥48°) protect the glaze from chipping.',
    noteUk: 'Глазурована кераміка: впевнені тупі кути (≥48°) бережуть глазур від сколів.',
  },
  stone: {
    material: 'stone',
    maxCutsAllowed: 3,
    minWidthMm: 7.0,
    minAngleDeg: 50,
    defaultStock: 'square_tile',
    cutWasteFactor: 1.22,
    noteEn: 'Natural stone / marble: sturdy trapezoidal & square cuts with ≥7 mm minimum width.',
    noteUk: 'Натуральний камінь / мармур: міцні трапеції й квадрати завширшки не менше 7 мм.',
  },
};

export interface StockFormatMeta {
  id: StockShapeType;
  titleEn: string;
  titleUk: string;
  subtitleEn: string;
  subtitleUk: string;
  /** Aspect ratio (length / width) of the raw stock piece */
  aspectRatio: number;
  /** Scale multiplier relative to nominal tileSizeMm for piece sizing */
  pieceSizeMultiplier: number;
  /** Area of one stock unit in mm² as a function of nominal tileSizeMm */
  stockAreaMm2: (tileSizeMm: number) => number;
  unitLabelEn: string;
  unitLabelUk: string;
}

export const STOCK_FORMATS: Record<StockShapeType, StockFormatMeta> = {
  square_tile: {
    id: 'square_tile',
    titleEn: 'Square Tiles (15–25 mm)',
    titleUk: 'Квадрати (15–25 мм)',
    subtitleEn: 'Standard online glass/ceramic squares cut into halves, wedges & trapezoids',
    subtitleUk: 'Стандартні квадратики з інтернету — ріжуться на половинки, трапеції й клини',
    aspectRatio: 1.0,
    pieceSizeMultiplier: 1.0,
    stockAreaMm2: (s) => s * s,
    unitLabelEn: 'tiles',
    unitLabelUk: 'плиток',
  },
  rect_strip: {
    id: 'rect_strip',
    titleEn: 'Strips / Stäbchen (1:2)',
    titleUk: 'Смужки / Stäbchen (1:2)',
    subtitleEn: 'Fast 1-nip cross-cuts along smooth andamento curves (classic smalti / strips)',
    subtitleUk: 'Швидкий поперечний різ «як ковбаску» вздовж плавних кривих потоку',
    aspectRatio: 2.0,
    pieceSizeMultiplier: 0.9,
    stockAreaMm2: (s) => s * (s * 2),
    unitLabelEn: 'strips',
    unitLabelUk: 'смужок',
  },
  sheet_glass: {
    id: 'sheet_glass',
    titleEn: 'Sheet Glass (Tiffany / Softglas)',
    titleUk: 'Листове скло (Tiffany / Softglas)',
    subtitleEn: 'Score & snap freeform strips, petals and stained-glass shapes up to 40 mm',
    subtitleUk: 'Вільна нарізка склорізом: смуги, пелюстки й вітражні форми без рамок клітинки',
    aspectRatio: 1.4,
    pieceSizeMultiplier: 1.25,
    stockAreaMm2: (s) => s * s * 4, // 2x2 nominal sheet unit equivalent
    unitLabelEn: 'sheet units',
    unitLabelUk: 'фрагм. листа',
  },
  large_ceramic: {
    id: 'large_ceramic',
    titleEn: 'Large Tiles (10×10 cm / Gaudí)',
    titleUk: 'Велика плитка (10×10 см / Гауді)',
    subtitleEn: 'Bold trencadís shards & big geometric chunks — fast weekend assembly',
    subtitleUk: 'Крупні соковиті уламки тренкадіс — збирається в рази швидше за дрібну сітку',
    aspectRatio: 1.0,
    pieceSizeMultiplier: 1.65,
    stockAreaMm2: () => 100 * 100,
    unitLabelEn: '10×10 tiles',
    unitLabelUk: 'плиток 10×10',
  },
  penny_round: {
    id: 'penny_round',
    titleEn: 'Penny Rounds (Circles)',
    titleUk: 'Кружечки (Penny Rounds)',
    subtitleEn: 'Whole round coins packed along contours, nipped in half only at borders',
    subtitleUk: 'Цілі круглі монетки по контуру, підріз навпіл лише на межах зон',
    aspectRatio: 1.0,
    pieceSizeMultiplier: 0.95,
    stockAreaMm2: (s) => Math.PI * (s / 2) * (s / 2),
    unitLabelEn: 'rounds',
    unitLabelUk: 'кружечків',
  },
};

export const SKILL_MAX_CUTS: Record<CutSkillLevel, number> = {
  beginner: 1,
  craft: 3,
  pro: 5,
};

export function getEffectiveMaxCuts(
  material: MaterialType,
  skill: CutSkillLevel
): number {
  return Math.min(MATERIAL_PHYSICS[material].maxCutsAllowed, SKILL_MAX_CUTS[skill]);
}

export function getCutTypeLabel(cutType: CutType, locale: Locale): string {
  const en: Record<CutType, string> = {
    whole: 'Whole tile (0 nips)',
    half_rect: 'Straight half (1 nip)',
    half_diag: 'Diagonal triangle (1 nip)',
    corner_nip: 'Corner nip (1 nip)',
    trapezoid: 'Curve trapezoid (2 nips)',
    wedge: 'Turn wedge (2 nips)',
    strip_cut: 'Strip cross-cut (1 nip)',
    free_shard: 'Custom shard (2–4 nips)',
    round_whole: 'Whole round (0 nips)',
    round_half: 'Half round (1 nip)',
  };
  const uk: Record<CutType, string> = {
    whole: 'Ціла плитка (0 різів)',
    half_rect: 'Половинка прямо (1 різ)',
    half_diag: 'Трикутник навпіл (1 різ)',
    corner_nip: 'Зрізаний кутик (1 різ)',
    trapezoid: 'Трапеція під вигин (2 різи)',
    wedge: 'Клин на поворот (2 різи)',
    strip_cut: 'Поперечний різ смужки (1 різ)',
    free_shard: 'Фігурний уламок (2–4 різи)',
    round_whole: 'Цілий кружечок (0 різів)',
    round_half: 'Половинка кружечка (1 різ)',
  };
  return locale === 'uk' ? uk[cutType] : en[cutType];
}

/**
 * Compute polygon area (in same units^2 as points) via shoelace formula.
 */
export function polygonArea(pts: [number, number][]): number {
  if (pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) * 0.5;
}

/**
 * Compute minimum interior angle (in degrees) of a simple convex/near-convex polygon.
 */
export function polygonMinAngleDeg(pts: [number, number][]): number {
  const n = pts.length;
  if (n < 3) return 0;
  let minDeg = 180;
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    if (len1 < 1e-6 || len2 < 1e-6) continue;
    const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (len1 * len2)));
    const deg = (Math.acos(cos) * 180) / Math.PI;
    if (deg < minDeg) minDeg = deg;
  }
  return minDeg;
}

/**
 * Measure oriented bounding box (length & width in mm) of a polygon given grid pitch in mm.
 */
export function measurePolygonMm(
  pts: [number, number][],
  pitchMm: number,
  angleRad: number
): { widthMm: number; heightMm: number } {
  const cos = Math.cos(-angleRad);
  const sin = Math.sin(-angleRad);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const rx = pts[i][0] * cos - pts[i][1] * sin;
    const ry = pts[i][0] * sin + pts[i][1] * cos;
    if (rx < minX) minX = rx;
    if (rx > maxX) maxX = rx;
    if (ry < minY) minY = ry;
    if (ry > maxY) maxY = ry;
  }
  return {
    widthMm: Math.max(1, (maxX - minX) * pitchMm),
    heightMm: Math.max(1, (maxY - minY) * pitchMm),
  };
}

/**
 * Build a realistic CutRecipe (including normalized red dashed nip lines for the Nip Inspector)
 * based on cutType, physical dimensions, stock format, and material physics.
 */
export function buildCutRecipe(
  cutType: CutType,
  widthMm: number,
  heightMm: number,
  minAngleDeg: number,
  stockShape: StockShapeType,
  tileSizeMm: number
): CutRecipe {
  const safeW = Number(widthMm.toFixed(1));
  const safeH = Number(heightMm.toFixed(1));
  const safeAngle = Math.round(minAngleDeg);
  const stockArea = STOCK_FORMATS[stockShape].stockAreaMm2(tileSizeMm);
  const pieceArea = Math.max(4, widthMm * heightMm);

  let cutsRequired = 0;
  let stockEquivalent = 1.0;
  let cutLinesNorm: [[number, number], [number, number]][] = [];

  switch (cutType) {
    case 'whole':
      cutsRequired = 0;
      stockEquivalent = 1.0;
      cutLinesNorm = [];
      break;
    case 'round_whole':
      cutsRequired = 0;
      stockEquivalent = 1.0;
      cutLinesNorm = [];
      break;
    case 'round_half':
      cutsRequired = 1;
      stockEquivalent = 0.5;
      cutLinesNorm = [[[0.5, 0.04], [0.5, 0.96]]];
      break;
    case 'half_rect':
      cutsRequired = 1;
      stockEquivalent = 0.5;
      cutLinesNorm = [[[0.5, 0.02], [0.5, 0.98]]];
      break;
    case 'half_diag':
      cutsRequired = 1;
      stockEquivalent = 0.5;
      cutLinesNorm = [[[0.04, 0.04], [0.96, 0.96]]];
      break;
    case 'strip_cut':
      cutsRequired = 1;
      stockEquivalent = Math.max(0.25, Math.min(1, pieceArea / stockArea));
      cutLinesNorm = [[[0.48, 0.04], [0.48, 0.96]]];
      break;
    case 'corner_nip':
      cutsRequired = 1;
      stockEquivalent = 0.85;
      cutLinesNorm = [[[0.62, 0.02], [0.98, 0.38]]];
      break;
    case 'trapezoid':
      cutsRequired = 2;
      stockEquivalent = Math.max(0.5, Math.min(1, (pieceArea / stockArea) * 1.12));
      cutLinesNorm = [
        [[0.08, 0.02], [0.22, 0.98]],
        [[0.92, 0.02], [0.78, 0.98]],
      ];
      break;
    case 'wedge':
      cutsRequired = 2;
      stockEquivalent = Math.max(0.38, Math.min(0.85, (pieceArea / stockArea) * 1.15));
      cutLinesNorm = [
        [[0.15, 0.02], [0.42, 0.98]],
        [[0.88, 0.02], [0.58, 0.98]],
      ];
      break;
    case 'free_shard':
      cutsRequired = stockShape === 'sheet_glass' ? 3 : 2;
      stockEquivalent = Math.max(0.18, Math.min(1.1, (pieceArea / stockArea) * 1.18));
      cutLinesNorm = [
        [[0.12, 0.04], [0.94, 0.28]],
        [[0.92, 0.24], [0.72, 0.96]],
        [[0.12, 0.06], [0.04, 0.78]],
      ];
      break;
  }

  return {
    cutType,
    cutsRequired,
    stockEquivalent,
    widthMm: safeW,
    heightMm: safeH,
    minAngleDeg: safeAngle,
    stockShape,
    cutLinesNorm,
  };
}
