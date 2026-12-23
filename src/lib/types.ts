export type Locale = 'en' | 'uk';

export type CurrencyCode = 'EUR' | 'USD' | 'UAH';

export type MaterialType = 'glass' | 'stained_glass' | 'smalti' | 'ceramic' | 'stone';

export type EngineMode = 'tessacut' | 'classic_grid';

export type StockShapeType =
  | 'square_tile'
  | 'rect_strip'
  | 'sheet_glass'
  | 'large_ceramic'
  | 'penny_round';

export type CutSkillLevel = 'beginner' | 'craft' | 'pro';

export type SubjectFlowStyle = 'contour_andamento' | 'stained_shards';

export type BackgroundStyle =
  | 'echo_waves'
  | 'directional_flow'
  | 'calm_grid'
  | 'calm_brick'
  | 'gaudi_shards'
  | 'cutout_none';

export type CutType =
  | 'whole'
  | 'half_rect'
  | 'half_diag'
  | 'corner_nip'
  | 'trapezoid'
  | 'wedge'
  | 'strip_cut'
  | 'free_shard'
  | 'round_whole'
  | 'round_half';

export type TechniqueType =
  | 'tessellatum'
  | 'tessellatum_split'
  | 'regulatum'
  | 'vermiculatum'
  | 'palladianum';

export type DitherMode = 'none' | 'soft' | 'atkinson' | 'floyd';

export type PaletteMode = 'catalog' | 'adaptive';

export type ViewMode = 'realistic' | 'blueprint' | 'compare' | 'distance';

export type EditorTool =
  | 'inspect'
  | 'brush'
  | 'split_toggle'
  | 'quarter_toggle'
  | 'bucket'
  | 'eyedropper'
  | 'restore'
  | 'mask_toggle'
  | 'flow_stroke';

export interface FlowStroke {
  id: string;
  /** Normalized 0..1 coordinates in the cropped canvas */
  points: [number, number][];
}

export interface CutRecipe {
  cutType: CutType;
  cutsRequired: number;
  /** How much of 1 stock unit this piece consumes after pair-packing (e.g. 0.5 for half, 1.0 for whole) */
  stockEquivalent: number;
  widthMm: number;
  heightMm: number;
  minAngleDeg: number;
  stockShape: StockShapeType;
  /** Normalized 0..1 dashed cut lines drawn over a unit stock square/strip in the Nip Inspector */
  cutLinesNorm?: [[number, number], [number, number]][];
}

export interface PaletteColor {
  id: string;
  code: string;
  name: string;
  nameUk?: string;
  hex: string;
  rgb: [number, number, number];
  lab: [number, number, number];
  enabled: boolean;
  isCustom?: boolean;
}

export interface CropRect {
  x: number; // 0..1
  y: number; // 0..1
  w: number; // 0..1
  h: number; // 0..1
}

export interface ImageAdjustments {
  brightness: number; // -50..50
  contrast: number; // -50..50
  saturation: number; // -50..50
  warmth: number; // -30..30
  smoothing: number; // 0..4 edge-preserving detail simplification
  crop: CropRect;
}

export interface BudgetSettings {
  currency: CurrencyCode;
  pricePerPack: number;
  adhesiveGroutCost: number;
  customPriceLocked: boolean;
}

export interface MosaicSettings {
  engineMode: EngineMode;
  material: MaterialType;
  stockShape: StockShapeType;
  cutSkill: CutSkillLevel;
  subjectFlow: SubjectFlowStyle;
  backgroundStyle: BackgroundStyle;
  posterZones: number; // 5..14 clean graphic zones in TESSACUT posterizer
  maskSensitivity: number; // 10..60 LAB threshold for auto subject/background split
  flowDirectionDeg: number; // 0..180 base direction for directional_flow background
  invertMask: boolean;
  // Classic grid & shared physical parameters
  technique: TechniqueType;
  panelWidthCm: number; // target physical width in cm
  tileSizeMm: number; // 8..50 mm
  groutMm: number; // 0..5 mm
  groutHex: string;
  paletteMode: PaletteMode;
  adaptiveColorCount: number; // 6..36
  ditherMode: DitherMode;
  despeckleLevel: number; // 0..3 (removes isolated 1-3 tile confetti)
  minTilesPerColor: number; // 0..30 (merges rare colors for practical ordering)
  splitSensitivity: number; // 15..80 LAB delta threshold for diagonal cutter split
  quarterDetailLevel: number; // 0..3 auto 1/4 quarter-tile subdivision on fine details
  mirrorForIndirect: boolean; // Mirror horizontally for reverse-paper / indirect assembly
  reservePercent: number; // 5..25% extra tiles for cutting/breakage
  packSizeTiles: number; // e.g., 50, 100, 225 (standard online pack / 30x30 sheet)
  sectorSizeTiles: number; // e.g., 15x15 tiles assembly matrix
}

export interface MosaicCell {
  row: number;
  col: number;
  colorId: string;
  isSplit: boolean;
  splitDir?: 'tl-br' | 'bl-tr'; // '\' vs '/'
  colorId2?: string;
  isQuarter?: boolean;
  quarterColorIds?: [string, string, string, string]; // [TL, TR, BL, BR]
  angleRad?: number;
  // Freeform coordinates (in grid cell units 0..cols, 0..rows) for TESSACUT pieces, Vermiculatum chains & Palladianum shards
  centerGrid?: [number, number];
  sizeScale?: [number, number]; // [widthScale, heightScale] relative to tilePx
  polygonGrid?: [number, number][]; // Clipped shard/trapezoid polygon in grid cell units
  zone?: 'subject' | 'background';
  pieceNumber?: number;
  cutRecipe?: CutRecipe;
  isCircle?: boolean;
  autoColorId: string;
  autoIsSplit: boolean;
  autoSplitDir?: 'tl-br' | 'bl-tr';
  autoColorId2?: string;
  autoIsQuarter?: boolean;
  autoQuarterColorIds?: [string, string, string, string];
  isManual?: boolean;
}

export interface CutBreakdown {
  whole: number;
  singleCut: number;
  multiCut: number;
  totalPieces: number;
  stockUnitsNeeded: number;
  byCutType: Partial<Record<CutType, number>>;
}

export interface ColorUsageItem {
  color: PaletteColor;
  wholeTiles: number;
  halfTriangles: number;
  quarterTiles: number;
  equivalentTiles: number;
  tilesWithReserve: number;
  packsNeeded: number;
  areaCm2: number;
  weightGrams: number;
  percentage: number;
  completed?: boolean;
  cutBreakdown?: CutBreakdown;
}

export interface ViewingAnalysis {
  actualWidthCm: number;
  actualHeightCm: number;
  areaM2: number;
  cols: number;
  rows: number;
  totalCells: number;
  splitCellsCount: number;
  quarterCellsCount: number;
  minDistanceM: number;
  optimalDistanceM: number;
  detailScore: number; // 0..100
  detailVerdict: 'excellent' | 'good' | 'coarse' | 'too_coarse';
  recommendationText: string;
  suggestedWidthCm: number;
  suggestedTileMm: number;
  totalWeightKg: number;
  groutWeightGrams: number;
  estimatedAssemblyHours: number;
}

export interface MosaicResult {
  engineMode: EngineMode;
  cols: number;
  rows: number;
  cells: MosaicCell[];
  activePalette: PaletteColor[];
  bom: ColorUsageItem[];
  analysis: ViewingAnalysis;
  totalCutsCount?: number;
  subjectPiecesCount?: number;
  backgroundPiecesCount?: number;
  /** Compact subject/background mask (1 = subject, 0 = background) for overlay & region click-toggle */
  posterMask?: Uint8Array;
  posterRegionIds?: Int32Array;
  posterW?: number;
  posterH?: number;
}

