export type Locale = 'en' | 'uk';

export type CurrencyCode = 'EUR' | 'USD' | 'UAH';

export type MaterialType = 'glass' | 'smalti' | 'ceramic' | 'stone';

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
  | 'restore';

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
  material: MaterialType;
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
  // Optional freeform coordinates (in grid cell units 0..cols, 0..rows) for Vermiculatum chains & Palladianum Voronoi shards
  centerGrid?: [number, number];
  sizeScale?: [number, number]; // [widthScale, heightScale] relative to tilePx
  polygonGrid?: [number, number][]; // Clipped shard polygon in grid cell units
  autoColorId: string;
  autoIsSplit: boolean;
  autoSplitDir?: 'tl-br' | 'bl-tr';
  autoColorId2?: string;
  autoIsQuarter?: boolean;
  autoQuarterColorIds?: [string, string, string, string];
  isManual?: boolean;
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
  cols: number;
  rows: number;
  cells: MosaicCell[];
  activePalette: PaletteColor[];
  bom: ColorUsageItem[];
  analysis: ViewingAnalysis;
}
