import { getContrastTextColor } from './colorScience';
import {
  FlowStroke,
  MosaicCell,
  MosaicResult,
  MosaicSettings,
  PaletteColor,
  ViewMode,
} from './types';

export interface RenderOptions {
  viewMode: ViewMode;
  highlightColorId: string | null;
  showSectorGrid: boolean;
  showCodesOnBlueprint: boolean;
  hoveredCell: { row: number; col: number } | null;
  hoveredPieceNumber?: number | null;
  showMaskOverlay?: boolean;
  flowStrokes?: FlowStroke[];
}

function cellHash(row: number, col: number, salt: number): number {
  let h = (row * 73856093) ^ (col * 19349663) ^ (salt * 83492791);
  h = ((h >> 16) ^ h) * 0x45d9f3b;
  h = ((h >> 16) ^ h) * 0x45d9f3b;
  h = (h >> 16) ^ h;
  return (h >>> 0) / 4294967295;
}

function adjustHexBrightness(
  rgb: [number, number, number],
  delta: number
): string {
  const r = Math.max(0, Math.min(255, Math.round(rgb[0] + delta)));
  const g = Math.max(0, Math.min(255, Math.round(rgb[1] + delta)));
  const b = Math.max(0, Math.min(255, Math.round(rgb[2] + delta)));
  return `rgb(${r},${g},${b})`;
}

export function renderMosaicToCanvas(
  ctx: CanvasRenderingContext2D,
  result: MosaicResult,
  settings: MosaicSettings,
  cellPitchPx: number,
  options: RenderOptions
): void {
  const { cols, rows, cells, activePalette } = result;
  const paletteMap = new Map<string, PaletteColor>(
    activePalette.map((p) => [p.id, p])
  );

  const rulerOffset = options.viewMode === 'blueprint' ? 24 : 0;
  const widthPx = Math.round(cols * cellPitchPx + rulerOffset);
  const heightPx = Math.round(rows * cellPitchPx + rulerOffset);

  if (ctx.canvas.width !== widthPx || ctx.canvas.height !== heightPx) {
    ctx.canvas.width = widthPx;
    ctx.canvas.height = heightPx;
  }

  ctx.save();
  ctx.clearRect(0, 0, widthPx, heightPx);

  // Blueprint top/left rulers
  if (options.viewMode === 'blueprint') {
    ctx.fillStyle = '#F5F2EB';
    ctx.fillRect(0, 0, widthPx, heightPx);
    ctx.fillStyle = '#EAE4D8';
    ctx.fillRect(0, 0, widthPx, rulerOffset);
    ctx.fillRect(0, 0, rulerOffset, heightPx);

    ctx.fillStyle = '#57524A';
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const stepCol = cellPitchPx < 16 ? 5 : cellPitchPx < 26 ? 2 : 1;
    for (let c = 0; c < cols; c++) {
      if ((c + 1) % stepCol === 0 || c === 0) {
        ctx.fillText(
          String(c + 1),
          rulerOffset + c * cellPitchPx + cellPitchPx / 2,
          rulerOffset / 2
        );
      }
    }
    for (let r = 0; r < rows; r++) {
      if ((r + 1) % stepCol === 0 || r === 0) {
        ctx.fillText(
          String(r + 1),
          rulerOffset / 2,
          rulerOffset + r * cellPitchPx + cellPitchPx / 2
        );
      }
    }
  }

  ctx.translate(rulerOffset, rulerOffset);

  // Grout bed or wood backing for Cutout Silhouette mode
  const isCutoutWood =
    result.engineMode === 'tessacut' &&
    settings.backgroundStyle === 'cutout_none' &&
    options.viewMode !== 'blueprint';
  ctx.fillStyle =
    options.viewMode === 'blueprint'
      ? '#DED8CC'
      : isCutoutWood
        ? '#E3D4BC'
        : settings.groutHex;
  ctx.fillRect(0, 0, cols * cellPitchPx, rows * cellPitchPx);
  if (isCutoutWood) {
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 98, 62, 0.09)';
    ctx.lineWidth = 1.2;
    for (let y = 6; y < rows * cellPitchPx; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cols * cellPitchPx, y + Math.sin(y * 0.05) * 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  const pitchMm = settings.tileSizeMm + settings.groutMm;
  const groutRatio =
    options.viewMode === 'blueprint'
      ? Math.max(0.05, Math.min(0.12, 1.2 / cellPitchPx))
      : settings.groutMm / pitchMm;
  const gapPx = Math.max(
    options.viewMode === 'blueprint' ? 1 : 0.4,
    cellPitchPx * groutRatio
  );
  const tilePx = Math.max(2, cellPitchPx - gapPx);

  const isBlueprint = options.viewMode === 'blueprint';
  const hlId = options.highlightColorId;

  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i];
    const r = cell.row;
    const c = cell.col;

    const color1 = paletteMap.get(cell.colorId);
    if (!color1) continue;

    // 1a) Penny Round circular tesserae
    if (result.engineMode === 'tessacut' && cell.isCircle && cell.centerGrid) {
      const matched = !hlId || cell.colorId === hlId;
      const rad = Math.max(
        2,
        ((cell.sizeScale?.[0] ?? 0.9) * cellPitchPx) * 0.48
      );
      const cxP = cell.centerGrid[0] * cellPitchPx;
      const cyP = cell.centerGrid[1] * cellPitchPx;
      ctx.save();
      if (!matched) ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.arc(cxP, cyP, rad, 0, Math.PI * 2);
      ctx.fillStyle = color1.hex;
      ctx.fill();
      if (!isBlueprint) {
        const grad = ctx.createRadialGradient(
          cxP - rad * 0.3,
          cyP - rad * 0.3,
          rad * 0.1,
          cxP,
          cyP,
          rad
        );
        grad.addColorStop(0, 'rgba(255,255,255,0.34)');
        grad.addColorStop(0.7, 'rgba(255,255,255,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.22)');
        ctx.fillStyle = grad;
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(24,23,21,0.55)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        if (options.showCodesOnBlueprint && rad >= 8) {
          ctx.fillStyle = getContrastTextColor(color1.rgb);
          ctx.font = `700 ${Math.max(6, Math.min(10, Math.floor(rad * 0.72)))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(color1.code, cxP, cyP);
        }
      }
      if (hlId && matched) {
        ctx.strokeStyle = '#FF6A3D';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }

    // 1b) TESSACUT cut polygons & Opus Palladianum broken-tile Voronoi shards
    if ((result.engineMode === 'tessacut' || settings.technique === 'palladianum') && cell.polygonGrid) {
      const matched = !hlId || cell.colorId === hlId;
      drawPolygonShard(
        ctx,
        cell,
        color1,
        cellPitchPx,
        settings,
        isBlueprint,
        Boolean(hlId && matched),
        !matched,
        options.showCodesOnBlueprint
      );
      continue;
    }

    const rowShiftPx =
      settings.technique === 'regulatum' && r % 2 === 1
        ? cellPitchPx * 0.5
        : 0;

    let cx = cell.centerGrid
      ? cell.centerGrid[0] * cellPitchPx
      : c * cellPitchPx + cellPitchPx / 2 + rowShiftPx;
    let cy = cell.centerGrid
      ? cell.centerGrid[1] * cellPitchPx
      : r * cellPitchPx + cellPitchPx / 2;

    let drawW = cell.sizeScale ? tilePx * cell.sizeScale[0] : tilePx;
    const drawH = cell.sizeScale ? tilePx * cell.sizeScale[1] : tilePx;

    if (settings.technique === 'regulatum' && r % 2 === 1 && c === cols - 1) {
      cx -= cellPitchPx * 0.25;
      drawW = Math.max(2, tilePx * 0.5);
    }

    // Subtle hand-cut organic jitter for Smalti in realistic mode
    if (
      !isBlueprint &&
      settings.material === 'smalti' &&
      settings.technique !== 'vermiculatum' &&
      cellPitchPx >= 6
    ) {
      cx += (cellHash(r, c, 1) - 0.5) * gapPx * 0.45;
      cy += (cellHash(r, c, 2) - 0.5) * gapPx * 0.45;
    }

    const color2 =
      cell.isSplit && cell.colorId2 ? paletteMap.get(cell.colorId2) : undefined;

    // Flush left-edge half-tile cap on odd rows in Opus Regulatum brick bond
    if (settings.technique === 'regulatum' && r % 2 === 1 && c === 0) {
      const capMatches = !hlId || cell.colorId === hlId;
      const capW = Math.max(2, tilePx * 0.5);
      ctx.save();
      ctx.translate(cellPitchPx * 0.25, r * cellPitchPx + cellPitchPx / 2);
      if (!capMatches) {
        ctx.globalAlpha = 0.16;
      }
      drawWholeCell(
        ctx,
        cell,
        color1,
        capW / 2,
        tilePx / 2,
        0,
        settings,
        isBlueprint,
        Boolean(hlId && capMatches),
        options.showCodesOnBlueprint
      );
      ctx.restore();
    }

    // 2) 1/4 Quarter-tile detail subdivision
    if (cell.isQuarter && cell.quarterColorIds) {
      drawQuarterCell(
        ctx,
        cell,
        cell.quarterColorIds,
        paletteMap,
        cx,
        cy,
        drawW,
        drawH,
        gapPx,
        settings,
        isBlueprint,
        hlId,
        options.showCodesOnBlueprint
      );
      continue;
    }

    const matches1 = !hlId || cell.colorId === hlId;
    const matches2 = !hlId || (color2 && color2.id === hlId);
    const anyMatch = matches1 || matches2;

    const rotAngle =
      settings.technique === 'vermiculatum' && cell.angleRad
        ? cell.angleRad
        : 0;

    ctx.save();
    ctx.translate(cx, cy);
    if (rotAngle !== 0) {
      ctx.rotate(rotAngle);
    }
    if (!anyMatch) {
      ctx.globalAlpha = 0.16;
    }

    const halfW = drawW / 2;
    const halfH = drawH / 2;

    if (cell.isSplit && color2) {
      drawSplitCell(
        ctx,
        cell,
        color1,
        color2,
        halfW,
        halfH,
        gapPx,
        settings,
        isBlueprint,
        Boolean(matches1),
        Boolean(matches2),
        Boolean(hlId),
        options.showCodesOnBlueprint
      );
    } else {
      drawWholeCell(
        ctx,
        cell,
        color1,
        halfW,
        halfH,
        rotAngle,
        settings,
        isBlueprint,
        Boolean(hlId && matches1),
        options.showCodesOnBlueprint
      );
    }

    ctx.restore();
  }

  // Draw assembly sector matrix grid
  if (options.showSectorGrid || isBlueprint) {
    const sec = Math.max(5, settings.sectorSizeTiles);
    ctx.save();
    ctx.strokeStyle = isBlueprint
      ? 'rgba(180, 68, 38, 0.78)'
      : 'rgba(255, 240, 195, 0.65)';
    ctx.lineWidth = isBlueprint ? 2 : 1.5;

    for (let c = sec; c < cols; c += sec) {
      const x = c * cellPitchPx;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, rows * cellPitchPx);
      ctx.stroke();
    }
    for (let r = sec; r < rows; r += sec) {
      const y = r * cellPitchPx;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cols * cellPitchPx, y);
      ctx.stroke();
    }

    if (cellPitchPx >= 10) {
      const secCols = Math.ceil(cols / sec);
      const secRows = Math.ceil(rows / sec);
      ctx.font = '700 11px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      for (let sr = 0; sr < secRows; sr++) {
        const rowLetter = String.fromCharCode(65 + (sr % 26));
        for (let sc = 0; sc < secCols; sc++) {
          const label = `${rowLetter}${sc + 1}`;
          const bx = sc * sec * cellPitchPx + 4;
          const by = sr * sec * cellPitchPx + 4;
          ctx.fillStyle = isBlueprint
            ? 'rgba(180, 68, 38, 0.9)'
            : 'rgba(24, 23, 21, 0.72)';
          ctx.fillRect(bx, by, 26, 16);
          ctx.fillStyle = '#FAF8F5';
          ctx.fillText(label, bx + 4, by + 2.5);
        }
      }
    }
    ctx.restore();
  }

  // Optional Subject/Background mask overlay when Mask tool is active
  if (
    options.showMaskOverlay &&
    result.posterMask &&
    result.posterW &&
    result.posterH
  ) {
    const pw = result.posterW;
    const ph = result.posterH;
    const sx = (cols * cellPitchPx) / pw;
    const sy = (rows * cellPitchPx) / ph;
    ctx.save();
    for (let py = 0; py < ph; py++) {
      for (let px = 0; px < pw; px++) {
        const isSub = result.posterMask[py * pw + px] === 1;
        const drawX = settings.mirrorForIndirect ? pw - 1 - px : px;
        ctx.fillStyle = isSub
          ? 'rgba(229, 93, 42, 0.24)'
          : 'rgba(30, 58, 95, 0.22)';
        ctx.fillRect(drawX * sx, py * sy, sx + 0.5, sy + 0.5);
      }
    }
    ctx.restore();
  }

  // Optional user-drawn Flow Strokes overlay for directional_flow background
  if (
    options.flowStrokes &&
    options.flowStrokes.length > 0 &&
    result.engineMode === 'tessacut' &&
    settings.backgroundStyle === 'directional_flow'
  ) {
    const totalW = cols * cellPitchPx;
    const totalH = rows * cellPitchPx;
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 93, 42, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of options.flowStrokes) {
      if (stroke.points.length < 2) continue;
      ctx.beginPath();
      const mapX = (nx: number) =>
        (settings.mirrorForIndirect ? 1 - nx : nx) * totalW;
      ctx.moveTo(mapX(stroke.points[0][0]), stroke.points[0][1] * totalH);
      for (let k = 1; k < stroke.points.length; k++) {
        ctx.lineTo(mapX(stroke.points[k][0]), stroke.points[k][1] * totalH);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hover cursor outline (TESSACUT piece or classic grid cell)
  if (result.engineMode === 'tessacut' && options.hoveredPieceNumber) {
    const hCell = cells.find((c) => c.pieceNumber === options.hoveredPieceNumber);
    if (hCell) {
      ctx.save();
      ctx.strokeStyle = '#E85D2A';
      ctx.lineWidth = 2.5;
      if (hCell.isCircle && hCell.centerGrid) {
        const rad = Math.max(
          2,
          ((hCell.sizeScale?.[0] ?? 0.9) * cellPitchPx) * 0.48
        );
        ctx.beginPath();
        ctx.arc(
          hCell.centerGrid[0] * cellPitchPx,
          hCell.centerGrid[1] * cellPitchPx,
          rad + 1,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      } else if (hCell.polygonGrid && hCell.polygonGrid.length >= 3) {
        const poly = hCell.polygonGrid;
        ctx.beginPath();
        ctx.moveTo(poly[0][0] * cellPitchPx, poly[0][1] * cellPitchPx);
        for (let k = 1; k < poly.length; k++) {
          ctx.lineTo(poly[k][0] * cellPitchPx, poly[k][1] * cellPitchPx);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (options.hoveredCell) {
    const { row, col } = options.hoveredCell;
    if (row >= 0 && row < rows && col >= 0 && col < cols) {
      const hCell = cells[row * cols + col];
      ctx.save();
      ctx.strokeStyle = '#E85D2A';
      ctx.lineWidth = 2.2;

      if (settings.technique === 'palladianum' && hCell?.polygonGrid) {
        const poly = hCell.polygonGrid;
        ctx.beginPath();
        ctx.moveTo(poly[0][0] * cellPitchPx, poly[0][1] * cellPitchPx);
        for (let k = 1; k < poly.length; k++) {
          ctx.lineTo(poly[k][0] * cellPitchPx, poly[k][1] * cellPitchPx);
        }
        ctx.closePath();
        ctx.stroke();
      } else if (settings.technique === 'vermiculatum' && hCell?.centerGrid) {
        ctx.translate(
          hCell.centerGrid[0] * cellPitchPx,
          hCell.centerGrid[1] * cellPitchPx
        );
        if (hCell.angleRad) ctx.rotate(hCell.angleRad);
        ctx.strokeRect(
          -cellPitchPx * 0.46,
          -cellPitchPx * 0.44,
          cellPitchPx * 0.92,
          cellPitchPx * 0.88
        );
      } else {
        const shift =
          settings.technique === 'regulatum' && row % 2 === 1
            ? cellPitchPx * 0.5
            : 0;
        ctx.strokeRect(
          col * cellPitchPx + shift + 0.5,
          row * cellPitchPx + 0.5,
          cellPitchPx - 1,
          cellPitchPx - 1
        );
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawPolygonShard(
  ctx: CanvasRenderingContext2D,
  cell: MosaicCell,
  color: PaletteColor,
  cellPitchPx: number,
  settings: MosaicSettings,
  isBlueprint: boolean,
  isHighlighted: boolean,
  isDimmed: boolean,
  showCode: boolean
) {
  const poly = cell.polygonGrid;
  if (!poly || poly.length < 3) return;

  ctx.save();
  if (isDimmed) ctx.globalAlpha = 0.16;

  ctx.beginPath();
  ctx.moveTo(poly[0][0] * cellPitchPx, poly[0][1] * cellPitchPx);
  for (let i = 1; i < poly.length; i++) {
    ctx.lineTo(poly[i][0] * cellPitchPx, poly[i][1] * cellPitchPx);
  }
  ctx.closePath();

  let fill = color.hex;
  if (!isBlueprint) {
    const jitterAmp = settings.material === 'smalti' ? 18 : settings.material === 'stone' ? 13 : 7;
    fill = adjustHexBrightness(
      color.rgb,
      (cellHash(cell.row, cell.col, 3) - 0.5) * jitterAmp
    );
  }
  ctx.fillStyle = fill;
  ctx.fill();

  if (!isBlueprint && cellPitchPx >= 8) {
    ctx.strokeStyle =
      settings.material === 'glass'
        ? 'rgba(255,255,255,0.24)'
        : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = Math.max(0.8, cellPitchPx * 0.06);
    ctx.stroke();
  }

  if (isHighlighted) {
    ctx.strokeStyle = '#FF6A3D';
    ctx.lineWidth = Math.max(1.8, cellPitchPx * 0.1);
    ctx.stroke();
  }

  if (isBlueprint && showCode && cellPitchPx >= 15 && cell.centerGrid) {
    ctx.fillStyle = getContrastTextColor(color.rgb);
    const fontSize = Math.max(6, Math.min(10.5, Math.floor(cellPitchPx * 0.34)));
    ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      color.code,
      cell.centerGrid[0] * cellPitchPx,
      cell.centerGrid[1] * cellPitchPx
    );
  }

  ctx.restore();
}

function drawQuarterCell(
  ctx: CanvasRenderingContext2D,
  cell: MosaicCell,
  quarterIds: [string, string, string, string],
  paletteMap: Map<string, PaletteColor>,
  cx: number,
  cy: number,
  w: number,
  h: number,
  gapPx: number,
  settings: MosaicSettings,
  isBlueprint: boolean,
  hlId: string | null,
  showCode: boolean
) {
  const subGap = Math.max(0.6, gapPx * 0.65);
  const qw = Math.max(1.2, (w - subGap) / 2);
  const qh = Math.max(1.2, (h - subGap) / 2);

  const offsets: [number, number][] = [
    [-w / 2 + qw / 2, -h / 2 + qh / 2],
    [w / 2 - qw / 2, -h / 2 + qh / 2],
    [-w / 2 + qw / 2, h / 2 - qh / 2],
    [w / 2 - qw / 2, h / 2 - qh / 2],
  ];

  for (let q = 0; q < 4; q++) {
    const qCol = paletteMap.get(quarterIds[q]);
    if (!qCol) continue;
    const matched = !hlId || qCol.id === hlId;

    ctx.save();
    ctx.translate(cx + offsets[q][0], cy + offsets[q][1]);
    if (!matched) ctx.globalAlpha = 0.15;

    drawWholeCell(
      ctx,
      cell,
      qCol,
      qw / 2,
      qh / 2,
      0,
      settings,
      isBlueprint,
      Boolean(hlId && matched),
      showCode
    );
    ctx.restore();
  }
}

function drawWholeCell(
  ctx: CanvasRenderingContext2D,
  cell: MosaicCell,
  color: PaletteColor,
  halfW: number,
  halfH: number,
  appliedRotationRad: number,
  settings: MosaicSettings,
  isBlueprint: boolean,
  isHighlighted: boolean,
  showCode: boolean
) {
  const w = halfW * 2;
  const h = halfH * 2;

  if (isBlueprint) {
    ctx.fillStyle = color.hex;
    ctx.fillRect(-halfW, -halfH, w, h);

    if (isHighlighted) {
      ctx.strokeStyle = '#D94325';
      ctx.lineWidth = 2;
      ctx.strokeRect(-halfW + 1, -halfH + 1, w - 2, h - 2);
    }

    if (showCode && w >= 12.5) {
      ctx.save();
      if (appliedRotationRad !== 0) {
        ctx.rotate(-appliedRotationRad);
      }
      ctx.fillStyle = getContrastTextColor(color.rgb);
      const fontSize = Math.max(5.5, Math.min(11, Math.floor(w * 0.37)));
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(color.code, 0, 0.5);
      ctx.restore();
    }
    return;
  }

  // Realistic material shaders
  let baseFill = color.hex;
  if (settings.material === 'smalti') {
    const delta = (cellHash(cell.row, cell.col, 3) - 0.5) * 18;
    baseFill = adjustHexBrightness(color.rgb, delta);
  } else if (settings.material === 'stone') {
    const delta = (cellHash(cell.row, cell.col, 4) - 0.5) * 12;
    baseFill = adjustHexBrightness(color.rgb, delta);
  }

  const radius =
    settings.material === 'ceramic'
      ? Math.min(3.2, w * 0.14)
      : settings.material === 'glass'
        ? Math.min(1.6, w * 0.07)
        : 0.5;

  fillRoundedRect(ctx, -halfW, -halfH, w, h, radius, baseFill);

  if (w >= 6) {
    const bevel = Math.max(0.9, Math.min(3.2, w * 0.11));
    if (settings.material === 'glass') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.fillRect(-halfW + 0.5, -halfH + 0.5, w - 1, bevel);
      ctx.fillRect(-halfW + 0.5, -halfH + bevel, bevel * 0.7, h - bevel - 1);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.20)';
      ctx.fillRect(-halfW + 0.5, halfH - bevel, w - 1, bevel - 0.5);
      ctx.fillRect(halfW - bevel, -halfH + 0.5, bevel - 0.5, h - 1);
    } else if (settings.material === 'smalti') {
      const facetTop = cellHash(cell.row, cell.col, 5) > 0.45;
      ctx.fillStyle = facetTop
        ? 'rgba(255, 255, 255, 0.16)'
        : 'rgba(0, 0, 0, 0.14)';
      ctx.beginPath();
      ctx.moveTo(-halfW, -halfH);
      ctx.lineTo(halfW, -halfH);
      ctx.lineTo(halfW - bevel * 1.4, -halfH + bevel * 1.5);
      ctx.lineTo(-halfW + bevel * 1.2, -halfH + bevel * 1.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(-halfW, halfH - bevel * 0.9, w, bevel * 0.9);
    } else if (settings.material === 'ceramic') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = Math.max(0.8, bevel * 0.55);
      ctx.strokeRect(
        -halfW + bevel * 0.6,
        -halfH + bevel * 0.6,
        w - bevel * 1.2,
        h - bevel * 1.2
      );
    } else if (settings.material === 'stone') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(-halfW, -halfH, w, bevel * 0.7);
      if (w >= 12) {
        const sx = (cellHash(cell.row, cell.col, 6) - 0.5) * (w * 0.5);
        const sy = (cellHash(cell.row, cell.col, 7) - 0.5) * (h * 0.5);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.11)';
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }
    }
  }

  if (isHighlighted) {
    ctx.strokeStyle = '#FF6A3D';
    ctx.lineWidth = Math.max(1.5, w * 0.09);
    ctx.strokeRect(-halfW, -halfH, w, h);
  }
}

function drawSplitCell(
  ctx: CanvasRenderingContext2D,
  cell: MosaicCell,
  color1: PaletteColor,
  color2: PaletteColor,
  halfW: number,
  halfH: number,
  gapPx: number,
  settings: MosaicSettings,
  isBlueprint: boolean,
  match1: boolean,
  match2: boolean,
  hasHighlight: boolean,
  showCode: boolean
) {
  const cutGap = Math.max(0.4, gapPx * 0.38);

  const drawTriangle = (
    pts: [number, number][],
    col: PaletteColor,
    matched: boolean,
    labelX: number,
    labelY: number
  ) => {
    ctx.save();
    ctx.globalAlpha = hasHighlight && !matched ? 0.15 : 1;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.closePath();

    ctx.fillStyle =
      !isBlueprint && settings.material === 'smalti'
        ? adjustHexBrightness(
            col.rgb,
            (cellHash(cell.row, cell.col, 8) - 0.5) * 14
          )
        : col.hex;
    ctx.fill();

    if (!isBlueprint && halfW * 2 >= 8) {
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    if (hasHighlight && matched) {
      ctx.strokeStyle = '#FF6A3D';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    if (isBlueprint && showCode && halfW * 2 >= 20) {
      ctx.fillStyle = getContrastTextColor(col.rgb);
      const fs = Math.max(5.5, Math.min(9, Math.floor(halfW * 0.52)));
      ctx.font = `700 ${fs}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(col.code, labelX, labelY);
    }
    ctx.restore();
  };

  if (cell.splitDir === 'bl-tr') {
    drawTriangle(
      [
        [-halfW, -halfH],
        [halfW - cutGap, -halfH],
        [-halfW, halfH - cutGap],
      ],
      color1,
      match1,
      -halfW * 0.36,
      -halfH * 0.34
    );
    drawTriangle(
      [
        [halfW, halfH],
        [-halfW + cutGap, halfH],
        [halfW, -halfH + cutGap],
      ],
      color2,
      match2,
      halfW * 0.36,
      halfH * 0.36
    );
  } else {
    drawTriangle(
      [
        [-halfW + cutGap, -halfH],
        [halfW, -halfH],
        [halfW, halfH - cutGap],
      ],
      color1,
      match1,
      halfW * 0.36,
      -halfH * 0.34
    );
    drawTriangle(
      [
        [-halfW, -halfH + cutGap],
        [-halfW, halfH],
        [halfW - cutGap, halfH],
      ],
      color2,
      match2,
      -halfW * 0.36,
      halfH * 0.36
    );
  }
}

function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string
) {
  ctx.fillStyle = fill;
  if (r <= 0.6) {
    ctx.fillRect(x, y, w, h);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
}
