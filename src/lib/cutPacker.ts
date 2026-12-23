import { MATERIAL_PHYSICS, STOCK_FORMATS, polygonArea } from './cutPhysics';
import { getMaterialMeta } from './palettes';
import {
  ColorUsageItem,
  CutBreakdown,
  CutType,
  Locale,
  MosaicCell,
  MosaicSettings,
  PaletteColor,
  ViewingAnalysis,
} from './types';

/**
 * Computes honest Cut-by-Numbers BOM (Bin-Packed stock units, area cm², weight grams,
 * packs needed, and per-cut-type Nip Guide breakdown) plus viewing & assembly analysis.
 */
export function computeTessacutBomAndAnalysis(
  cells: MosaicCell[],
  activePalette: PaletteColor[],
  cols: number,
  rows: number,
  settings: MosaicSettings,
  locale: Locale
): {
  bom: ColorUsageItem[];
  analysis: ViewingAnalysis;
  totalCutsCount: number;
  subjectPiecesCount: number;
  backgroundPiecesCount: number;
} {
  const pitchMm = settings.tileSizeMm + settings.groutMm;
  const actualWidthCm = (cols * pitchMm) / 10;
  const actualHeightCm = (rows * pitchMm) / 10;
  const areaM2 = (actualWidthCm * actualHeightCm) / 10000;

  const matMeta = getMaterialMeta(settings.material, locale);
  const physics = MATERIAL_PHYSICS[settings.material];
  const stockMeta = STOCK_FORMATS[settings.stockShape];
  const stockAreaMm2 = stockMeta.stockAreaMm2(settings.tileSizeMm);

  const colorMap = new Map<string, PaletteColor>();
  for (const c of activePalette) colorMap.set(c.id, c);

  interface Accum {
    whole: number;
    singleCut: number;
    multiCut: number;
    totalPieces: number;
    stockUnitsRaw: number;
    areaMm2: number;
    byCutType: Partial<Record<CutType, number>>;
  }

  const stats = new Map<string, Accum>();
  let totalCutsCount = 0;
  let subjectPiecesCount = 0;
  let backgroundPiecesCount = 0;
  let totalPieceAreaMm2 = 0;

  for (const cell of cells) {
    if (cell.zone === 'background') backgroundPiecesCount++;
    else subjectPiecesCount++;

    const recipe = cell.cutRecipe;
    const cuts = recipe ? recipe.cutsRequired : 0;
    const cutType: CutType = recipe ? recipe.cutType : 'whole';
    totalCutsCount += cuts;

    let pieceAreaMm2: number;
    if (cell.isCircle) {
      const r = (settings.tileSizeMm * (cell.sizeScale?.[0] ?? 0.92)) / 2;
      pieceAreaMm2 = Math.PI * r * r;
    } else if (cell.polygonGrid && cell.polygonGrid.length >= 3) {
      pieceAreaMm2 = polygonArea(cell.polygonGrid) * pitchMm * pitchMm;
    } else {
      pieceAreaMm2 = settings.tileSizeMm * settings.tileSizeMm;
    }
    totalPieceAreaMm2 += pieceAreaMm2;

    let acc = stats.get(cell.colorId);
    if (!acc) {
      acc = {
        whole: 0,
        singleCut: 0,
        multiCut: 0,
        totalPieces: 0,
        stockUnitsRaw: 0,
        areaMm2: 0,
        byCutType: {},
      };
      stats.set(cell.colorId, acc);
    }

    acc.totalPieces++;
    acc.areaMm2 += pieceAreaMm2;
    acc.byCutType[cutType] = (acc.byCutType[cutType] ?? 0) + 1;

    if (cuts === 0) {
      acc.whole++;
      acc.stockUnitsRaw += 1.0;
    } else if (cuts === 1) {
      acc.singleCut++;
      acc.stockUnitsRaw += recipe ? recipe.stockEquivalent : 0.55;
    } else {
      acc.multiCut++;
      acc.stockUnitsRaw += recipe ? recipe.stockEquivalent : 0.72;
    }
  }

  const totalPieces = Math.max(1, cells.length);
  const reserveFactor = 1 + settings.reservePercent / 100;
  const bom: ColorUsageItem[] = [];

  stats.forEach((acc, colorId) => {
    const color = colorMap.get(colorId);
    if (!color) return;

    // Bin-packed whole stock units needed before user reserve (incorporating material kerf/breakage waste on cut pieces)
    const cutRatio = (acc.singleCut + acc.multiCut) / Math.max(1, acc.totalPieces);
    const materialWaste = 1 + (physics.cutWasteFactor - 1) * cutRatio;
    // Also ensure stock units cover physical area
    const areaUnits = acc.areaMm2 / Math.max(1, stockAreaMm2);
    const equivalentTiles = Math.ceil(Math.max(acc.stockUnitsRaw, areaUnits) * materialWaste);
    const tilesWithReserve = Math.ceil(equivalentTiles * reserveFactor);
    const packsNeeded = Math.max(1, Math.ceil(tilesWithReserve / Math.max(1, settings.packSizeTiles)));

    const areaCm2 = Number((acc.areaMm2 / 100).toFixed(1));
    // Weight in grams based on material density (kg/m²) and actual surface area + reserve
    const weightGrams = Math.max(
      5,
      Math.round((acc.areaMm2 / 1_000_000) * matMeta.densityKgPerM2 * 1000 * reserveFactor)
    );

    const cutBreakdown: CutBreakdown = {
      whole: acc.whole,
      singleCut: acc.singleCut,
      multiCut: acc.multiCut,
      totalPieces: acc.totalPieces,
      stockUnitsNeeded: tilesWithReserve,
      byCutType: acc.byCutType,
    };

    bom.push({
      color,
      wholeTiles: acc.whole,
      halfTriangles: acc.singleCut,
      quarterTiles: acc.multiCut,
      equivalentTiles,
      tilesWithReserve,
      packsNeeded,
      areaCm2,
      weightGrams,
      percentage: Number(((acc.totalPieces / totalPieces) * 100).toFixed(1)),
      cutBreakdown,
    });
  });

  bom.sort((a, b) => b.tilesWithReserve - a.tilesWithReserve);

  // Viewing distance & detail assessment for cut-mosaic (reads much closer than pixel grids!)
  const avgPieceMm = Math.sqrt(Math.max(16, totalPieceAreaMm2 / totalPieces));
  const minDistanceM = Number(Math.max(0.45, (avgPieceMm * 32) / 1000).toFixed(1));
  const optimalDistanceM = Number(Math.max(0.9, (avgPieceMm * 75) / 1000).toFixed(1));

  // Cut-mosaic with andamento reads crisply even at 250-600 pieces!
  const subjectDensity = subjectPiecesCount / Math.max(1, settings.posterZones);
  const rawScore = Math.min(
    98,
    Math.max(
      38,
      Math.round(
        52 +
          Math.min(28, subjectDensity * 0.9) +
          (settings.subjectFlow === 'contour_andamento' ? 12 : 8) +
          (settings.cutSkill === 'pro' ? 6 : settings.cutSkill === 'craft' ? 4 : 0)
      )
    )
  );

  let detailVerdict: ViewingAnalysis['detailVerdict'] = 'good';
  if (rawScore >= 82) detailVerdict = 'excellent';
  else if (rawScore >= 65) detailVerdict = 'good';
  else if (rawScore >= 50) detailVerdict = 'coarse';
  else detailVerdict = 'too_coarse';

  const recommendationText =
    locale === 'uk'
      ? `TESSACUT: ${cells.length} деталей (${totalCutsCount} різів кусачками). Оптимально дивитися з ${optimalDistanceM} м.`
      : `TESSACUT: ${cells.length} cut pieces (${totalCutsCount} total nips). Best viewed from ${optimalDistanceM} m.`;

  const totalWeightKg = Number(
    (
      (totalPieceAreaMm2 / 1_000_000) *
      matMeta.densityKgPerM2 *
      reserveFactor
    ).toFixed(2)
  );

  // Grout estimate based on panel area minus tile coverage
  const coveredAreaM2 = totalPieceAreaMm2 / 1_000_000;
  const groutCoverageRatio = Math.max(0.08, Math.min(0.35, 1 - coveredAreaM2 / Math.max(0.01, areaM2)));
  const groutWeightGrams =
    settings.groutMm <= 0.1
      ? 0
      : Math.round(areaM2 * groutCoverageRatio * matMeta.thicknessMm * 1650);

  // Realistic DIY assembly time: ~10 sec per whole tile, ~35 sec per 1-nip, ~55 sec per multi-nip
  const totalSeconds =
    cells.reduce((sum, c) => {
      const cuts = c.cutRecipe?.cutsRequired ?? 0;
      return sum + (cuts === 0 ? 12 : cuts === 1 ? 32 : 52);
    }, 0) + 1800; // +30 min prep & grouting
  const estimatedAssemblyHours = Number(Math.max(0.5, totalSeconds / 3600).toFixed(1));

  const analysis: ViewingAnalysis = {
    actualWidthCm: Number(actualWidthCm.toFixed(1)),
    actualHeightCm: Number(actualHeightCm.toFixed(1)),
    areaM2: Number(areaM2.toFixed(3)),
    cols,
    rows,
    totalCells: cells.length,
    splitCellsCount: cells.filter((c) => (c.cutRecipe?.cutsRequired ?? 0) === 1).length,
    quarterCellsCount: cells.filter((c) => (c.cutRecipe?.cutsRequired ?? 0) >= 2).length,
    minDistanceM,
    optimalDistanceM,
    detailScore: rawScore,
    detailVerdict,
    recommendationText,
    suggestedWidthCm: Math.max(25, Math.round(settings.panelWidthCm)),
    suggestedTileMm: settings.tileSizeMm,
    totalWeightKg,
    groutWeightGrams,
    estimatedAssemblyHours,
  };

  return {
    bom,
    analysis,
    totalCutsCount,
    subjectPiecesCount,
    backgroundPiecesCount,
  };
}
