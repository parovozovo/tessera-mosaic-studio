import { getContrastTextColor } from './colorScience';
import {
  CURRENCY_SYMBOLS,
  getColorName,
  getMaterialMeta,
} from './palettes';
import { renderMosaicToCanvas } from './renderer';
import {
  BudgetSettings,
  Locale,
  MosaicCell,
  MosaicResult,
  MosaicSettings,
  PaletteColor,
} from './types';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Generates SVG geometry elements (in true millimeters) for all mosaic cells/shards,
 * optionally including upright blueprint codes inside every piece for 1:1 printable templates.
 */
function buildTesseraSvgElementsMm(
  cells: MosaicCell[],
  cols: number,
  paletteMap: Map<string, PaletteColor>,
  settings: MosaicSettings,
  for1to1PrintTemplate: boolean
): string[] {
  const pitchMm = settings.tileSizeMm + settings.groutMm;
  const tileMm = settings.tileSizeMm;
  const half = tileMm / 2;
  const rx =
    settings.material === 'ceramic' ? (tileMm * 0.12).toFixed(2) : '0.4';

  const parts: string[] = [];
  const fillStyleAttr = (c: PaletteColor) =>
    for1to1PrintTemplate
      ? `fill="${c.hex}" fill-opacity="0.28" stroke="#2B2925" stroke-width="0.25"`
      : `fill="${c.hex}"`;

  const codeFontMm = Number(Math.max(1.8, Math.min(4.2, tileMm * 0.27)).toFixed(2));
  const subCodeFontMm = Number(
    Math.max(1.3, Math.min(2.8, tileMm * 0.17)).toFixed(2)
  );

  for (const cell of cells) {
    const c1 = paletteMap.get(cell.colorId);
    if (!c1) continue;

    // 1a) TESSACUT Penny Round circles
    if (settings.engineMode === 'tessacut' && cell.isCircle && cell.centerGrid) {
      const cxM = (cell.centerGrid[0] * pitchMm).toFixed(2);
      const cyM = (cell.centerGrid[1] * pitchMm).toFixed(2);
      const rM = Math.max(
        1,
        ((cell.sizeScale?.[0] ?? 0.9) * pitchMm) * 0.48
      ).toFixed(2);
      parts.push(
        `    <circle cx="${cxM}" cy="${cyM}" r="${rM}" ${fillStyleAttr(c1)} data-code="${c1.code}" />`
      );
      if (for1to1PrintTemplate) {
        parts.push(
          `    <text x="${cxM}" y="${cyM}" font-size="${codeFontMm}" class="code-lbl">${c1.code}</text>`
        );
      }
      continue;
    }

    // 1b) TESSACUT cut polygons & Opus Palladianum broken-tile Voronoi polygon shard
    if (
      (settings.engineMode === 'tessacut' || settings.technique === 'palladianum') &&
      cell.polygonGrid
    ) {
      const ptsStr = cell.polygonGrid
        .map(
          ([gx, gy]) =>
            `${(gx * pitchMm).toFixed(2)},${(gy * pitchMm).toFixed(2)}`
        )
        .join(' ');
      parts.push(
        `    <polygon points="${ptsStr}" ${fillStyleAttr(c1)} data-code="${c1.code}" />`
      );
      if (for1to1PrintTemplate && cell.centerGrid) {
        const tx = (cell.centerGrid[0] * pitchMm).toFixed(2);
        const ty = (cell.centerGrid[1] * pitchMm).toFixed(2);
        parts.push(
          `    <text x="${tx}" y="${ty}" font-size="${codeFontMm}" class="code-lbl">${c1.code}</text>`
        );
      }
      continue;
    }

    const isRegOdd = settings.technique === 'regulatum' && cell.row % 2 === 1;
    const shiftMm = isRegOdd ? pitchMm * 0.5 : 0;

    let cx = cell.centerGrid
      ? cell.centerGrid[0] * pitchMm
      : cell.col * pitchMm + pitchMm / 2 + shiftMm;
    const cy = Number(
      (cell.centerGrid
        ? cell.centerGrid[1] * pitchMm
        : cell.row * pitchMm + pitchMm / 2
      ).toFixed(2)
    );

    let drawW = cell.sizeScale ? tileMm * cell.sizeScale[0] : tileMm;
    const drawH = cell.sizeScale ? tileMm * cell.sizeScale[1] : tileMm;

    // Flush left-edge half-tile cap on odd rows in Opus Regulatum
    if (isRegOdd && cell.col === 0) {
      const capW = Number((tileMm * 0.5).toFixed(2));
      const capCx = Number((pitchMm * 0.25).toFixed(2));
      parts.push(
        `    <rect x="${-(capW / 2).toFixed(2)}" y="${-half}" width="${capW}" height="${tileMm}" rx="${rx}" ${fillStyleAttr(c1)} data-code="${c1.code}" transform="translate(${capCx} ${cy})" />`
      );
      if (for1to1PrintTemplate) {
        parts.push(
          `    <text x="${capCx}" y="${cy}" font-size="${subCodeFontMm}" class="code-lbl">${c1.code}</text>`
        );
      }
    }

    if (isRegOdd && cell.col === cols - 1) {
      cx -= pitchMm * 0.25;
      drawW = tileMm * 0.5;
    }

    const cxFixed = Number(cx.toFixed(2));
    const halfW = Number((drawW / 2).toFixed(2));
    const halfH = Number((drawH / 2).toFixed(2));

    // 2) 1/4 Quarter-tile detail subdivision
    if (cell.isQuarter && cell.quarterColorIds) {
      const subGap = Math.max(0.25, settings.groutMm * 0.55);
      const qw = Number(((drawW - subGap) / 2).toFixed(2));
      const qh = Number(((drawH - subGap) / 2).toFixed(2));
      const qCoords: [number, number][] = [
        [cxFixed - drawW / 2, cy - drawH / 2],
        [cxFixed + subGap / 2, cy - drawH / 2],
        [cxFixed - drawW / 2, cy + subGap / 2],
        [cxFixed + subGap / 2, cy + subGap / 2],
      ];
      for (let q = 0; q < 4; q++) {
        const qc = paletteMap.get(cell.quarterColorIds[q]);
        if (!qc) continue;
        const qx = Number(qCoords[q][0].toFixed(2));
        const qy = Number(qCoords[q][1].toFixed(2));
        parts.push(
          `    <rect x="${qx}" y="${qy}" width="${qw}" height="${qh}" rx="0.25" ${fillStyleAttr(qc)} data-code="${qc.code}" />`
        );
        if (for1to1PrintTemplate) {
          parts.push(
            `    <text x="${(qx + qw / 2).toFixed(2)}" y="${(qy + qh / 2).toFixed(2)}" font-size="${subCodeFontMm}" class="code-lbl">${qc.code}</text>`
          );
        }
      }
      continue;
    }

    const deg =
      settings.technique === 'vermiculatum' && cell.angleRad
        ? Number(((cell.angleRad * 180) / Math.PI).toFixed(1))
        : 0;
    const rotAttr =
      deg !== 0
        ? ` transform="translate(${cxFixed} ${cy}) rotate(${deg})"`
        : ` transform="translate(${cxFixed} ${cy})"`;

    const c2 =
      cell.isSplit && cell.colorId2 ? paletteMap.get(cell.colorId2) : undefined;

    // 3) 1/2 Diagonal nipper split
    if (cell.isSplit && c2 && !(isRegOdd && cell.col === cols - 1)) {
      const cutGap = Number(Math.max(0.2, settings.groutMm * 0.35).toFixed(2));
      if (cell.splitDir === 'bl-tr') {
        parts.push(
          `    <g${rotAttr}>`,
          `      <polygon points="${-halfW},${-halfH} ${(halfW - cutGap).toFixed(2)},${-halfH} ${-halfW},${(halfH - cutGap).toFixed(2)}" ${fillStyleAttr(c1)} data-code="${c1.code}" />`,
          `      <polygon points="${halfW},${halfH} ${(-halfW + cutGap).toFixed(2)},${halfH} ${halfW},${(-halfH + cutGap).toFixed(2)}" ${fillStyleAttr(c2)} data-code="${c2.code}" />`,
          `    </g>`
        );
        if (for1to1PrintTemplate) {
          parts.push(
            `    <text x="${(cxFixed - halfW * 0.38).toFixed(2)}" y="${(cy - halfH * 0.35).toFixed(2)}" font-size="${subCodeFontMm}" class="code-lbl">${c1.code}</text>`,
            `    <text x="${(cxFixed + halfW * 0.38).toFixed(2)}" y="${(cy + halfH * 0.38).toFixed(2)}" font-size="${subCodeFontMm}" class="code-lbl">${c2.code}</text>`
          );
        }
      } else {
        parts.push(
          `    <g${rotAttr}>`,
          `      <polygon points="${(-halfW + cutGap).toFixed(2)},${-halfH} ${halfW},${-halfH} ${halfW},${(halfH - cutGap).toFixed(2)}" ${fillStyleAttr(c1)} data-code="${c1.code}" />`,
          `      <polygon points="${-halfW},${(-halfH + cutGap).toFixed(2)} ${-halfW},${halfH} ${(halfW - cutGap).toFixed(2)},${halfH}" ${fillStyleAttr(c2)} data-code="${c2.code}" />`,
          `    </g>`
        );
        if (for1to1PrintTemplate) {
          parts.push(
            `    <text x="${(cxFixed + halfW * 0.38).toFixed(2)}" y="${(cy - halfH * 0.35).toFixed(2)}" font-size="${subCodeFontMm}" class="code-lbl">${c1.code}</text>`,
            `    <text x="${(cxFixed - halfW * 0.38).toFixed(2)}" y="${(cy + halfH * 0.38).toFixed(2)}" font-size="${subCodeFontMm}" class="code-lbl">${c2.code}</text>`
          );
        }
      }
    } else {
      // 4) Whole tessera (Grid, Brick Bond, or Vermiculatum contour chain)
      parts.push(
        `    <rect x="${-halfW}" y="${-halfH}" width="${Number(drawW.toFixed(2))}" height="${Number(drawH.toFixed(2))}" rx="${rx}" ${fillStyleAttr(c1)} data-code="${c1.code}"${rotAttr} />`
      );
      if (for1to1PrintTemplate) {
        parts.push(
          `    <text x="${cxFixed}" y="${cy}" font-size="${codeFontMm}" class="code-lbl">${c1.code}</text>`
        );
      }
    }
  }

  return parts;
}

/**
 * Exports a high-resolution PNG render of the realistic mosaic.
 */
export function exportHighResPng(
  result: MosaicResult,
  settings: MosaicSettings,
  projectName = 'tessera-mosaic'
) {
  const canvas = document.createElement('canvas');
  const maxDim = Math.max(result.cols, result.rows);
  const cellPitchPx = Math.max(14, Math.min(34, Math.floor(2800 / maxDim)));
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  renderMosaicToCanvas(ctx, result, settings, cellPitchPx, {
    viewMode: 'realistic',
    highlightColorId: null,
    showSectorGrid: false,
    showCodesOnBlueprint: false,
    hoveredCell: null,
  });

  const mirrorTag = settings.mirrorForIndirect ? '-MIRROR' : '';
  canvas.toBlob((blob) => {
    if (blob) {
      triggerDownload(
        blob,
        `${projectName}-${result.analysis.actualWidthCm}x${result.analysis.actualHeightCm}cm${mirrorTag}.png`
      );
    }
  }, 'image/png');
}

/**
 * Exports a clean scalable vector SVG in true millimeters (1:1 for plotters, vector editors, and CNC workflows).
 */
export function exportMosaicSvg(
  result: MosaicResult,
  settings: MosaicSettings,
  projectName = 'tessera-mosaic'
) {
  const { cols, rows, cells, activePalette, analysis } = result;
  const paletteMap = new Map<string, PaletteColor>(
    activePalette.map((p) => [p.id, p])
  );

  const pitchMm = settings.tileSizeMm + settings.groutMm;
  const widthMm = Number((cols * pitchMm).toFixed(2));
  const heightMm = Number((rows * pitchMm).toFixed(2));
  const mirrorTag = settings.mirrorForIndirect ? '-MIRROR' : '';

  const parts: string[] = [];
  parts.push(
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${widthMm} ${heightMm}" width="${analysis.actualWidthCm}cm" height="${analysis.actualHeightCm}cm">`,
    `  <title>TESSACUT Mosaic ${analysis.actualWidthCm}x${analysis.actualHeightCm} cm${settings.mirrorForIndirect ? ' (MIRRORED for Indirect Reverse Mount)' : ''}</title>`,
    `  <rect width="${widthMm}" height="${heightMm}" fill="${settings.groutHex}" />`,
    `  <g id="tesserae">`
  );

  parts.push(
    ...buildTesseraSvgElementsMm(cells, cols, paletteMap, settings, false)
  );

  parts.push(`  </g>`, `</svg>`);
  const blob = new Blob([parts.join('\n')], {
    type: 'image/svg+xml;charset=utf-8',
  });
  triggerDownload(
    blob,
    `${projectName}-${analysis.actualWidthCm}x${analysis.actualHeightCm}cm-1to1${mirrorTag}.svg`
  );
}

/**
 * Exports a UTF-8 BOM CSV shopping specification & budget ready for Excel / Google Sheets & online tile stores.
 */
export function exportShoppingCsv(
  result: MosaicResult,
  settings: MosaicSettings,
  projectName = 'tessera-order',
  locale: Locale = 'en',
  budget?: BudgetSettings
) {
  const mat = getMaterialMeta(settings.material, locale);
  const isUk = locale === 'uk';
  const sym = budget ? CURRENCY_SYMBOLS[budget.currency] : '€';
  const packPrice = budget?.pricePerPack ?? 0;

  const header = isUk
    ? [
        'Код кольору',
        'Назва відтінку',
        'HEX',
        'Матеріал',
        'Розмір плитки (мм)',
        'Цілих плиток (шт)',
        'Половинок 1/2 (шт)',
        'Четвертинок 1/4 (шт)',
        'Чиста потреба (шт)',
        `Із запасом +${settings.reservePercent}% (шт)`,
        `Пачок (по ${settings.packSizeTiles} шт)`,
        ...(budget ? [`Вартість (${sym})`] : []),
        'Орієнтовна вага (г)',
        'Частка (%)',
      ]
    : [
        'Color Code',
        'Shade Name',
        'HEX',
        'Material',
        'Tile Size (mm)',
        'Whole Tiles (pcs)',
        'Half Cuts 1/2 (pcs)',
        'Quarter Cuts 1/4 (pcs)',
        'Net Needed (pcs)',
        `With +${settings.reservePercent}% Reserve (pcs)`,
        `Packs (${settings.packSizeTiles} pcs each)`,
        ...(budget ? [`Est. Cost (${sym})`] : []),
        'Est. Weight (g)',
        'Share (%)',
      ];

  const lines = [header.join(';')];
  let totalPacks = 0;

  for (const item of result.bom) {
    totalPacks += item.packsNeeded;
    const shadeName = getColorName(item.color, locale).replace(/"/g, '""');
    const rowCost = (item.packsNeeded * packPrice).toFixed(2);
    lines.push(
      [
        item.color.code,
        `"${shadeName}"`,
        item.color.hex,
        `"${mat.title}"`,
        `${settings.tileSizeMm}x${settings.tileSizeMm}`,
        item.wholeTiles,
        item.halfTriangles,
        item.quarterTiles,
        item.equivalentTiles,
        item.tilesWithReserve,
        item.packsNeeded,
        ...(budget ? [rowCost] : []),
        item.weightGrams,
        item.percentage,
      ].join(';')
    );
  }

  const totalBudgetStr = budget
    ? `${sym}${(totalPacks * packPrice + budget.adhesiveGroutCost).toFixed(2)} (${isUk ? 'клей+затірка' : 'incl. glue/grout'}: ${sym}${budget.adhesiveGroutCost.toFixed(2)})`
    : '';

  lines.push('');
  lines.push(
    isUk
      ? `"ПІДСУМОК ПАННО";"${result.analysis.actualWidthCm} x ${result.analysis.actualHeightCm} см (${result.analysis.areaM2} м²)";"Затірка: ~${result.analysis.groutWeightGrams} г";"Вага: ~${result.analysis.totalWeightKg} кг";"${totalBudgetStr}"`
      : `"PANEL SUMMARY";"${result.analysis.actualWidthCm} x ${result.analysis.actualHeightCm} cm (${result.analysis.areaM2} m²)";"Grout: ~${result.analysis.groutWeightGrams} g";"Weight: ~${result.analysis.totalWeightKg} kg";"${totalBudgetStr}"`
  );

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  triggerDownload(
    blob,
    `${projectName}-${isUk ? 'zakupivlya' : 'bom'}.csv`
  );
}

/**
 * Killer Feature: Opens a true physical 1:1 millimeter-accurate Tiled A4 Template
 * with corner alignment crosshairs (+), scissor cut borders, a 100 mm printer scale ruler,
 * and upright color codes inside every single tile/triangle/quarter/Voronoi shard.
 * Builders tape the A4 sheets together, lay clear fiberglass mesh or sticky film on top, and lay tiles directly!
 */
export function openActualSize1to1TiledPrint(
  result: MosaicResult,
  settings: MosaicSettings,
  locale: Locale = 'en'
) {
  const { cols, rows, cells, activePalette, analysis } = result;
  const paletteMap = new Map(activePalette.map((p) => [p.id, p]));
  const isUk = locale === 'uk';

  const pitchMm = settings.tileSizeMm + settings.groutMm;
  const totalWidthMm = Number((cols * pitchMm).toFixed(2));
  const totalHeightMm = Number((rows * pitchMm).toFixed(2));

  // Printable safe window per A4 portrait sheet (210 x 297 mm paper -> 180 x 252 mm active tile window)
  const tileWinW = 180;
  const tileWinH = 252;
  const pagesX = Math.max(1, Math.ceil(totalWidthMm / tileWinW));
  const pagesY = Math.max(1, Math.ceil(totalHeightMm / tileWinH));
  const totalPages = pagesX * pagesY;

  const svgBody = buildTesseraSvgElementsMm(
    cells,
    cols,
    paletteMap,
    settings,
    true
  ).join('\n');

  const sheetMapCells: string[] = [];
  for (let py = 0; py < pagesY; py++) {
    const rLet = String.fromCharCode(65 + (py % 26));
    for (let px = 0; px < pagesX; px++) {
      sheetMapCells.push(`<div class="map-cell">${rLet}${px + 1}</div>`);
    }
  }

  const pagesHtml: string[] = [];

  for (let py = 0; py < pagesY; py++) {
    const rowLetter = String.fromCharCode(65 + (py % 26));
    const y0 = py * tileWinH;
    const sliceH = Math.min(tileWinH, totalHeightMm - y0);

    for (let px = 0; px < pagesX; px++) {
      const sheetId = `${rowLetter}${px + 1}`;
      const x0 = px * tileWinW;
      const sliceW = Math.min(tileWinW, totalWidthMm - x0);
      const pageNum = py * pagesX + px + 1;

      const rightNeighbor =
        px < pagesX - 1 ? `${rowLetter}${px + 2}` : null;
      const bottomNeighbor =
        py < pagesY - 1
          ? `${String.fromCharCode(65 + ((py + 1) % 26))}${px + 1}`
          : null;

      // Crosshair marks at the 4 corners of the exact sliceW x sliceH millimeter box
      const marginPad = 6;
      const vbX = x0 - marginPad;
      const vbY = y0 - marginPad;
      const vbW = sliceW + marginPad * 2;
      const vbH = sliceH + marginPad * 2;

      const crosshairs = [
        [x0, y0],
        [x0 + sliceW, y0],
        [x0, y0 + sliceH],
        [x0 + sliceW, y0 + sliceH],
      ]
        .map(
          ([cx, cy]) =>
            `<g stroke="#C84B23" stroke-width="0.35" fill="none">
              <line x1="${(cx - 4).toFixed(2)}" y1="${cy.toFixed(2)}" x2="${(cx + 4).toFixed(2)}" y2="${cy.toFixed(2)}" />
              <line x1="${cx.toFixed(2)}" y1="${(cy - 4).toFixed(2)}" x2="${cx.toFixed(2)}" y2="${(cy + 4).toFixed(2)}" />
              <circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="1.8" />
            </g>`
        )
        .join('\n');

      pagesHtml.push(`
        <section class="a4-sheet">
          <header class="sheet-hdr">
            <div>
              <strong>TESSACUT 1:1 • ${isUk ? 'Аркуш' : 'Sheet'} ${sheetId}</strong>
              <span>(${pageNum}/${totalPages}) • ${analysis.actualWidthCm}×${analysis.actualHeightCm} cm • ${isUk ? 'Плитка' : 'Tile'} ${settings.tileSizeMm} mm${
                settings.mirrorForIndirect
                  ? isUk
                    ? ' • ДЗЕРКАЛЬНО (Зворотний набір)'
                    : ' • MIRRORED (Indirect Mount)'
                  : ''
              }</span>
            </div>
            <div class="join-hints">
              ${rightNeighbor ? `<span>→ ${isUk ? 'Склеїти з' : 'Join'} <b>${rightNeighbor}</b></span>` : ''}
              ${bottomNeighbor ? `<span>↓ ${isUk ? 'Склеїти з' : 'Join'} <b>${bottomNeighbor}</b></span>` : ''}
            </div>
          </header>

          <div class="svg-1to1-wrap">
            <svg xmlns="http://www.w3.org/2000/svg" width="${vbW.toFixed(2)}mm" height="${vbH.toFixed(2)}mm" viewBox="${vbX.toFixed(2)} ${vbY.toFixed(2)} ${vbW.toFixed(2)} ${vbH.toFixed(2)}">
              <defs>
                <clipPath id="clip-${sheetId}">
                  <rect x="${x0.toFixed(2)}" y="${y0.toFixed(2)}" width="${sliceW.toFixed(2)}" height="${sliceH.toFixed(2)}" />
                </clipPath>
              </defs>
              <g clip-path="url(#clip-${sheetId})">
                <rect x="0" y="0" width="${totalWidthMm}" height="${totalHeightMm}" fill="#FAF8F4" />
                ${svgBody}
              </g>
              <rect x="${x0.toFixed(2)}" y="${y0.toFixed(2)}" width="${sliceW.toFixed(2)}" height="${sliceH.toFixed(2)}" fill="none" stroke="#C84B23" stroke-width="0.3" stroke-dasharray="2,1.5" />
              ${crosshairs}
            </svg>
          </div>
        </section>
      `);
    }
  }

  // Build exact 100 mm (10 cm) verification ruler SVG on the cover/instruction banner
  const rulerTicks: string[] = [];
  for (let mm = 0; mm <= 100; mm += 5) {
    const h = mm % 10 === 0 ? 5.5 : 3.2;
    rulerTicks.push(
      `<line x1="${mm}" y1="0" x2="${mm}" y2="${h}" stroke="#1C1A17" stroke-width="${mm % 10 === 0 ? '0.45' : '0.25'}" />`
    );
    if (mm % 10 === 0) {
      rulerTicks.push(
        `<text x="${mm}" y="9.2" font-size="2.8" text-anchor="middle" font-family="monospace" fill="#1C1A17">${mm / 10}</text>`
      );
    }
  }

  const html = `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="UTF-8" />
  <title>1:1 ${isUk ? 'Реальний шаблон мозаїки A4' : 'Actual-Size Tiled Mosaic Template A4'} — ${analysis.actualWidthCm}×${analysis.actualHeightCm} cm</title>
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 16px; background: #e8e3d9; font-family: system-ui, -apple-system, sans-serif; color: #1c1a17; }
    .screen-bar { max-width: 210mm; margin: 0 auto 14px; background: #1e1d1a; color: #fff; padding: 14px 18px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .screen-bar button { background: #c84b23; color: #fff; border: none; padding: 10px 18px; border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 14px; white-space: nowrap; }
    .calib-card { max-width: 210mm; margin: 0 auto 16px; background: #fff; padding: 14px 18px; border-radius: 8px; border: 2px solid #c84b23; display: flex; justify-content: space-between; align-items: center; gap: 18px; flex-wrap: wrap; }
    .sheet-map { display: grid; grid-template-columns: repeat(${pagesX}, 28px); gap: 3px; }
    .map-cell { background: #f3efe8; border: 1px solid #bfb8a8; text-align: center; font-size: 10px; font-weight: 700; padding: 4px 0; border-radius: 3px; }
    .a4-sheet { width: 194mm; margin: 0 auto 16px; background: #fff; padding: 3mm; border-radius: 4px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); page-break-after: always; }
    .sheet-hdr { display: flex; justify-content: space-between; align-items: baseline; font-size: 10.5px; border-bottom: 1px solid #ddd6c8; padding-bottom: 2mm; margin-bottom: 2mm; }
    .sheet-hdr span { color: #575249; margin-left: 6px; }
    .join-hints span { margin-left: 8px; color: #c84b23; }
    .svg-1to1-wrap { line-height: 0; }
    svg text.code-lbl { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 700; fill: #171614; text-anchor: middle; dominant-baseline: central; }
    @media print {
      body { background: #fff; padding: 0; }
      .screen-bar { display: none; }
      .calib-card { border-width: 1px; margin-bottom: 6mm; page-break-after: always; }
      .a4-sheet { box-shadow: none; margin: 0 auto; border-radius: 0; padding: 0; width: auto; }
    }
  </style>
</head>
<body>
  <div class="screen-bar">
    <div>
      <strong>${isUk ? `Шаблон у реальний розмір 1:1 (${totalPages} аркушів A4)` : `1:1 Actual-Size Tiled Template (${totalPages} A4 Sheets)`}</strong>
      <div style="font-size:12px;color:#d6d0c4;margin-top:3px;">
        ${
          isUk
            ? 'ВАЖЛИВО: У вікні друку обов’язково оберіть Масштаб «100%» / «Фактичний розмір» (вимкніть «Вписати в сторінку»!).'
            : 'IMPORTANT: In your browser Print dialog, set Scale to "100%" / "Actual Size" (disable "Fit to page"!).'
        }
      </div>
    </div>
    <button onclick="window.print()">${isUk ? 'Друк 1:1 (100%)' : 'Print 1:1 (100% Scale)'}</button>
  </div>

  <div class="calib-card">
    <div style="max-width: 440px;">
      <strong style="font-size:14px;">${isUk ? 'Перевірочна лінійка 10 см (100 мм) та схема склейки аркушів' : '10 cm (100 mm) Scale Check Ruler & Sheet Assembly Map'}</strong>
      <p style="margin:4px 0 10px;font-size:12px;color:#575249;">
        ${
          isUk
            ? 'Після друку першого листа прикладіть звичайну лінійку до шкали нижче — вона має дорівнювати рівно 10 см. Зріжте поля по пунктиру, сумістіть мітки ⊕ скотчем і покладіть зверху монтажну сітку.'
            : 'Measure the bar below with a physical ruler after printing — it must measure exactly 10.0 cm (100 mm). Trim along dashed lines, align ⊕ crosshairs with tape, and lay fiberglass mesh on top.'
        }
      </p>
      <svg xmlns="http://www.w3.org/2000/svg" width="106mm" height="12mm" viewBox="-3 0 106 12">
        <line x1="0" y1="0" x2="100" y2="0" stroke="#1C1A17" stroke-width="0.6" />
        ${rulerTicks.join('\n')}
      </svg>
    </div>
    <div>
      <div style="font-size:11px;font-weight:700;margin-bottom:5px;color:#575249;">${isUk ? `Схема склейки (${pagesX}×${pagesY}):` : `Sheet layout (${pagesX}×${pagesY}):`}</div>
      <div class="sheet-map">${sheetMapCells.join('')}</div>
    </div>
  </div>

  ${pagesHtml.join('\n')}
</body>
</html>`;

  const win = window.open('', '_blank');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  } else {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    triggerDownload(
      blob,
      isUk ? 'tessera-1to1-shablon-a4.html' : 'tessera-1to1-template-a4.html'
    );
  }
}

/**
 * Generates and opens a multi-page printable A4 Workshop Passport (Summary + Shopping BOM + Budget + Sector-by-Sector assembly grids).
 */
export function openPrintableAssemblyGuide(
  result: MosaicResult,
  settings: MosaicSettings,
  locale: Locale = 'en',
  budget?: BudgetSettings
) {
  const { cols, rows, cells, activePalette, bom, analysis } = result;
  const paletteMap = new Map(activePalette.map((p) => [p.id, p]));
  const mat = getMaterialMeta(settings.material, locale);
  const isUk = locale === 'uk';

  const sec = Math.max(8, settings.sectorSizeTiles);
  const secCols = Math.ceil(cols / sec);
  const secRows = Math.ceil(rows / sec);

  const techLabel =
    settings.technique === 'tessellatum_split'
      ? isUk
        ? 'Сітка + Підріз 1/2 та 1/4'
        : 'Grid + 1/2 & 1/4 Nipper Cuts'
      : settings.technique === 'regulatum'
        ? isUk
          ? 'Цегляна перев’язка'
          : 'Opus Regulatum (Brick Bond)'
        : settings.technique === 'vermiculatum'
          ? isUk
            ? 'Контурні ланцюжки (Opus Vermiculatum)'
            : 'Opus Vermiculatum (Contour Chains)'
          : settings.technique === 'palladianum'
            ? isUk
              ? 'Колота плитка (Opus Palladianum)'
              : 'Opus Palladianum (Broken Tile)'
            : isUk
              ? 'Класична сітка'
              : 'Opus Tessellatum (Grid)';

  const previewCanvas = document.createElement('canvas');
  const pCtx = previewCanvas.getContext('2d');
  let previewDataUrl = '';
  if (pCtx) {
    renderMosaicToCanvas(pCtx, result, settings, 12, {
      viewMode: 'realistic',
      highlightColorId: null,
      showSectorGrid: true,
      showCodesOnBlueprint: false,
      hoveredCell: null,
    });
    previewDataUrl = previewCanvas.toDataURL('image/png');
  }

  const sectorPagesHtml: string[] = [];
  for (let sr = 0; sr < secRows; sr++) {
    const rowLetter = String.fromCharCode(65 + (sr % 26));
    const rStart = sr * sec;
    const rEnd = Math.min(rows, rStart + sec);

    for (let sc = 0; sc < secCols; sc++) {
      const cStart = sc * sec;
      const cEnd = Math.min(cols, cStart + sec);
      const sectorCode = `${rowLetter}${sc + 1}`;
      const secWcm = (
        ((cEnd - cStart) * (settings.tileSizeMm + settings.groutMm)) /
        10
      ).toFixed(1);
      const secHcm = (
        ((rEnd - rStart) * (settings.tileSizeMm + settings.groutMm)) /
        10
      ).toFixed(1);

      let tableHtml = `<table class="grid-table"><thead><tr><th></th>`;
      for (let c = cStart; c < cEnd; c++) {
        tableHtml += `<th>${c + 1}</th>`;
      }
      tableHtml += `</tr></thead><tbody>`;

      for (let r = rStart; r < rEnd; r++) {
        tableHtml += `<tr><th>${r + 1}</th>`;
        for (let c = cStart; c < cEnd; c++) {
          const cell = cells[r * cols + c];
          const col1 = paletteMap.get(cell.colorId);
          if (!col1) {
            tableHtml += `<td></td>`;
            continue;
          }

          if (cell.isQuarter && cell.quarterColorIds) {
            const qCols = cell.quarterColorIds.map((qid) => paletteMap.get(qid) ?? col1);
            tableHtml += `<td class="quarter-td"><div class="q-grid">${qCols
              .map(
                (qc) =>
                  `<span style="background:${qc.hex};color:${getContrastTextColor(qc.rgb)}">${qc.code}</span>`
              )
              .join('')}</div></td>`;
            continue;
          }

          const col2 =
            cell.isSplit && cell.colorId2
              ? paletteMap.get(cell.colorId2)
              : undefined;
          const txt1 = getContrastTextColor(col1.rgb);
          if (cell.isSplit && col2) {
            const txt2 = getContrastTextColor(col2.rgb);
            const gradDir =
              cell.splitDir === 'bl-tr' ? 'to bottom right' : 'to top right';
            const sym = cell.splitDir === 'bl-tr' ? '╱' : '╲';
            const firstHalf = cell.splitDir === 'bl-tr' ? col1 : col2;
            const secondHalf = cell.splitDir === 'bl-tr' ? col2 : col1;
            const firstTxt = cell.splitDir === 'bl-tr' ? txt1 : txt2;
            const secondTxt = cell.splitDir === 'bl-tr' ? txt2 : txt1;
            tableHtml += `<td class="split-cell" style="background: linear-gradient(${gradDir}, ${firstHalf.hex} 49%, ${secondHalf.hex} 51%);"><span class="split-code" style="color:${firstTxt}">${col1.code}</span><span class="split-slash">${sym}</span><span class="split-code" style="color:${secondTxt}">${col2.code}</span></td>`;
          } else {
            tableHtml += `<td style="background:${col1.hex}; color:${txt1};">${col1.code}</td>`;
          }
        }
        tableHtml += `</tr>`;
      }
      tableHtml += `</tbody></table>`;

      sectorPagesHtml.push(`
        <section class="page sector-page">
          <div class="sector-header">
            <div>
              <h2>${isUk ? `Монтажний сектор ${sectorCode}` : `Assembly Sector ${sectorCode}`}${
                settings.mirrorForIndirect
                  ? isUk
                    ? ' (ДЗЕРКАЛЬНО)'
                    : ' (MIRRORED)'
                  : ''
              }</h2>
              <p>${
                isUk
                  ? `Ряди ${rStart + 1}–${rEnd} (з ${rows}) • Колонки ${cStart + 1}–${cEnd} (з ${cols}) • Фізичний розмір сектора: ~${secWcm} × ${secHcm} см`
                  : `Rows ${rStart + 1}–${rEnd} (of ${rows}) • Columns ${cStart + 1}–${cEnd} (of ${cols}) • Physical sector size: ~${secWcm} × ${secHcm} cm`
              }</p>
            </div>
            <div class="sector-badge">${sectorCode}</div>
          </div>
          ${tableHtml}
        </section>
      `);
    }
  }

  const totalPacks = bom.reduce((acc, i) => acc + i.packsNeeded, 0);
  const sym = budget ? CURRENCY_SYMBOLS[budget.currency] : '€';
  const estTotalBudget = budget
    ? (totalPacks * budget.pricePerPack + budget.adhesiveGroutCost).toFixed(2)
    : null;

  const bomRowsHtml = bom
    .map(
      (item) => `
      <tr>
        <td><span class="swatch" style="background:${item.color.hex}"></span> <b>${item.color.code}</b></td>
        <td>${getColorName(item.color, locale)}</td>
        <td><code>${item.color.hex}</code></td>
        <td>${item.wholeTiles}${
          item.halfTriangles > 0 ? ` + ${item.halfTriangles}×½` : ''
        }${item.quarterTiles > 0 ? ` + ${item.quarterTiles}×¼` : ''}</td>
        <td><b>${item.tilesWithReserve} ${isUk ? 'шт' : 'pcs'}</b></td>
        <td>${item.packsNeeded} ${isUk ? 'пач.' : 'pk'}</td>
        ${budget ? `<td>${sym}${(item.packsNeeded * budget.pricePerPack).toFixed(2)}</td>` : ''}
        <td>${item.weightGrams} ${isUk ? 'г' : 'g'}</td>
      </tr>`
    )
    .join('');

  const sectorSizeCm = (
    (sec * (settings.tileSizeMm + settings.groutMm)) /
    10
  ).toFixed(1);

  const mirrorBannerHtml = settings.mirrorForIndirect
    ? `<div style="background:#fbe7e3;border:1px solid #c84b23;color:#7d2513;padding:9px 12px;border-radius:6px;margin:10px 0;font-size:12.5px;font-weight:600;">
        ${
          isUk
            ? 'ДЗЕРКАЛЬНИЙ РЕЖИМ (Зворотний набір): Схема вже віддзеркалена по горизонталі для наклеювання плитки лицем донизу на папір або плівку!'
            : 'MIRRORED FOR INDIRECT MOUNT: This blueprint is horizontally mirrored for gluing tiles face-down onto kraft paper or sticky foil!'
        }
      </div>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="UTF-8" />
  <title>${
    isUk
      ? `Робочий паспорт мозаїки — ${analysis.actualWidthCm}×${analysis.actualHeightCm} см`
      : `Mosaic Workshop Passport — ${analysis.actualWidthCm}×${analysis.actualHeightCm} cm`
  }</title>
  <style>
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: system-ui, -apple-system, sans-serif; color: #1a1917; margin: 0; padding: 20px; background: #f4f1ea; }
    .toolbar { max-width: 980px; margin: 0 auto 18px; display: flex; justify-content: space-between; align-items: center; background: #1e1d1a; color: #fff; padding: 12px 18px; border-radius: 8px; }
    .toolbar button { background: #c84b23; color: #fff; border: none; padding: 9px 18px; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 14px; }
    .page { max-width: 980px; margin: 0 auto 24px; background: #fff; padding: 28px; border-radius: 8px; box-shadow: 0 2px 12px rgba(0,0,0,0.06); }
    h1 { margin: 0 0 6px; font-size: 22px; }
    .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 16px 0; }
    .meta-box { background: #f7f5f0; padding: 10px 12px; border-radius: 6px; border: 1px solid #e5e0d5; }
    .meta-box span { display: block; font-size: 11px; color: #6c675e; text-transform: uppercase; }
    .meta-box strong { font-size: 14.5px; }
    .preview-wrap { display: flex; gap: 20px; align-items: flex-start; margin: 16px 0; }
    .preview-wrap img { max-width: 340px; max-height: 260px; border-radius: 4px; border: 1px solid #d5cfc3; }
    table.bom { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 12px; }
    table.bom th, table.bom td { border-bottom: 1px solid #e6e1d6; padding: 6px 8px; text-align: left; }
    table.bom th { background: #f4f1ea; font-weight: 600; }
    .swatch { display: inline-block; width: 13px; height: 13px; border-radius: 3px; border: 1px solid rgba(0,0,0,0.22); vertical-align: middle; margin-right: 4px; }
    .sector-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 2px solid #1e1d1a; padding-bottom: 8px; }
    .sector-header h2 { margin: 0; font-size: 18px; }
    .sector-header p { margin: 3px 0 0; font-size: 12px; color: #5b564e; }
    .sector-badge { background: #b44426; color: #fff; font-weight: 700; font-size: 18px; padding: 6px 14px; border-radius: 6px; }
    table.grid-table { border-collapse: collapse; width: 100%; table-layout: fixed; }
    table.grid-table th { background: #eee9de; color: #4f4b44; font-size: 9px; padding: 3px; border: 1px solid #ccc5b8; }
    table.grid-table td { border: 1px solid #b9b2a4; height: 30px; text-align: center; vertical-align: middle; font-family: ui-monospace, monospace; font-size: 9.5px; font-weight: 700; padding: 1px; overflow: hidden; }
    .split-cell { font-size: 7.5px !important; line-height: 1; }
    .split-code { display: inline-block; padding: 0 1px; text-shadow: 0 0 2px rgba(128,128,128,0.45); }
    .split-slash { opacity: 0.7; color: #fff; text-shadow: 0 0 2px #000; }
    .quarter-td { padding: 0 !important; }
    .q-grid { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 15px 15px; width: 100%; height: 100%; font-size: 6.5px; }
    .q-grid span { display: flex; align-items: center; justify-content: center; border: 0.5px solid rgba(0,0,0,0.18); }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none; }
      .page { box-shadow: none; margin: 0; max-width: none; border-radius: 0; padding: 12mm; page-break-after: always; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div><strong>TESSACUT • ${
      isUk
        ? `Робоча документація для збірки вдома`
        : `Home Assembly Workshop Guide`
    }</strong> (${secCols * secRows} ${isUk ? 'секторів + відомість' : 'sectors + BOM'})</div>
    <button onclick="window.print()">${isUk ? 'Роздрукувати / Зберегти як PDF' : 'Print / Save as PDF'}</button>
  </div>

  <section class="page">
    <h1>${isUk ? 'Паспорт мозаїчного панно та відомість закупівлі матеріалів' : 'Mosaic Panel Passport & Bill of Materials'}</h1>
    <p style="margin:0;color:#5c574f;font-size:13px;">${isUk ? 'Матеріал' : 'Material'}: <b>${mat.title}</b> • ${isUk ? 'Техніка' : 'Technique'}: <b>${techLabel}</b>${
      estTotalBudget
        ? ` • ${isUk ? 'Орієнтовний бюджет' : 'Est. Budget'}: <b>${sym}${estTotalBudget}</b>`
        : ''
    }</p>
    ${mirrorBannerHtml}
    <div class="meta-grid">
      <div class="meta-box"><span>${isUk ? 'Габарити панно' : 'Panel Dimensions'}</span><strong>${analysis.actualWidthCm} × ${analysis.actualHeightCm} ${isUk ? 'см' : 'cm'} (${analysis.areaM2} m²)</strong></div>
      <div class="meta-box"><span>${isUk ? 'Плитка та шов' : 'Tile & Grout'}</span><strong>${settings.tileSizeMm}×${settings.tileSizeMm} mm • ${settings.groutMm} mm</strong></div>
      <div class="meta-box"><span>${isUk ? 'Сітка та вага' : 'Grid & Weight'}</span><strong>${cols}×${rows} (${analysis.totalCells}) • ~${analysis.totalWeightKg} kg</strong></div>
      <div class="meta-box"><span>${isUk ? 'Відстань / Затірка' : 'Viewing / Grout'}</span><strong>${isUk ? 'від' : 'from'} ${analysis.minDistanceM} m (${isUk ? 'опт.' : 'opt.'} ${analysis.optimalDistanceM} m) • ~${analysis.groutWeightGrams} g</strong></div>
    </div>
    <div class="preview-wrap">
      ${previewDataUrl ? `<img src="${previewDataUrl}" alt="Sector blueprint preview" />` : ''}
      <div style="font-size:12.5px; line-height:1.5; color:#3d3a34;">
        <p style="margin-top:0;"><b>${isUk ? 'Порада для домашньої збірки:' : 'Home assembly tip:'}</b> ${
          isUk
            ? `Схема розбита на монтажні сектори по <b>${sec}×${sec} клітинок</b> (${sectorSizeCm}×${sectorSizeCm} см). Для криволінійної або колотої мозаїки також скористайтесь кнопкою <b>«Шаблон 1:1 A4»</b> у студії, щоб роздрукувати контури в реальний розмір під сітку.`
            : `This blueprint is divided into <b>${sec}×${sec}-tile assembly sectors</b> (${sectorSizeCm}×${sectorSizeCm} cm each). For curved Vermiculatum or broken-tile Palladianum, also use the <b>"1:1 A4 Tiles"</b> button in the studio to print full-scale templates under mesh.`
        }</p>
        <p><b>${isUk ? 'Запас замовлення:' : 'Cutting allowance:'}</b> ${
          isUk
            ? `У колонці «Замовити» вже враховано <b>+${settings.reservePercent}%</b> на підрізку кусачками та можливий скол.`
            : `The "Order" column already includes <b>+${settings.reservePercent}%</b> extra tesserae for nipper cuts and breakage.`
        }</p>
      </div>
    </div>
    <table class="bom">
      <thead>
        <tr>
          <th>${isUk ? 'Код' : 'Code'}</th>
          <th>${isUk ? 'Відтінок' : 'Shade'}</th>
          <th>HEX</th>
          <th>${isUk ? 'У схемі' : 'Used'}</th>
          <th>${isUk ? `Замовити (+${settings.reservePercent}%)` : `Order (+${settings.reservePercent}%)`}</th>
          <th>${isUk ? `Пачок (${settings.packSizeTiles} шт)` : `Packs (${settings.packSizeTiles} pcs)`}</th>
          ${budget ? `<th>${isUk ? 'Вартість' : 'Est. Cost'}</th>` : ''}
          <th>${isUk ? 'Вага' : 'Weight'}</th>
        </tr>
      </thead>
      <tbody>${bomRowsHtml}</tbody>
    </table>
  </section>

  ${sectorPagesHtml.join('\n')}
</body>
</html>`;

  const win = window.open('', '_blank');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  } else {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    triggerDownload(
      blob,
      isUk
        ? 'tessera-robocha-shema-a4.html'
        : 'tessera-assembly-guide-a4.html'
    );
  }
}
