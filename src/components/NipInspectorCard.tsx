'use client';

import React from 'react';
import { Scissors } from 'lucide-react';
import { getCutTypeLabel, STOCK_FORMATS } from '../lib/cutPhysics';
import { getColorName } from '../lib/palettes';
import { Locale, MosaicCell, PaletteColor } from '../lib/types';

interface NipInspectorCardProps {
  cell: MosaicCell;
  color: PaletteColor;
  tileSizeMm: number;
  locale: Locale;
}

export const NipInspectorCard: React.FC<NipInspectorCardProps> = ({
  cell,
  color,
  tileSizeMm,
  locale,
}) => {
  const recipe = cell.cutRecipe;
  if (!recipe) return null;

  const isUk = locale === 'uk';
  const stockMeta = STOCK_FORMATS[recipe.stockShape];
  const isStrip = recipe.stockShape === 'rect_strip';
  const isRound = recipe.stockShape === 'penny_round';
  const svgW = isStrip ? 64 : 48;
  const svgH = 48;

  const zoneLabel =
    cell.zone === 'background'
      ? isUk
        ? 'Фон'
        : 'Background'
      : isUk
        ? 'Об’єкт'
        : 'Subject';

  return (
    <div className="nip-inspector-card" aria-live="polite">
      <div className="nip-svg-box">
        <svg
          width={svgW}
          height={svgH}
          viewBox={`0 0 ${svgW} ${svgH}`}
          aria-hidden="true"
        >
          {isRound ? (
            <circle
              cx={svgW / 2}
              cy={svgH / 2}
              r={20}
              fill={color.hex}
              stroke="#1E1D1A"
              strokeWidth="1.2"
            />
          ) : (
            <rect
              x={3}
              y={3}
              width={svgW - 6}
              height={svgH - 6}
              rx={recipe.stockShape === 'sheet_glass' ? 2 : 4}
              fill={color.hex}
              stroke="#1E1D1A"
              strokeWidth="1.2"
            />
          )}
          {recipe.cutLinesNorm?.map((seg, idx) => (
            <line
              key={idx}
              x1={3 + seg[0][0] * (svgW - 6)}
              y1={3 + seg[0][1] * (svgH - 6)}
              x2={3 + seg[1][0] * (svgW - 6)}
              y2={3 + seg[1][1] * (svgH - 6)}
              stroke="#DC2626"
              strokeWidth="2.1"
              strokeDasharray="4,2.5"
              strokeLinecap="round"
            />
          ))}
        </svg>
      </div>
      <div className="nip-meta">
        <div className="nip-meta-top">
          <span className="nip-piece-badge">
            #{cell.pieceNumber ?? '—'} • {zoneLabel}
          </span>
          <span className="nip-color-code">
            <span
              className="nip-swatch-dot"
              style={{ background: color.hex }}
            />
            {color.code} {getColorName(color, locale)}
          </span>
        </div>
        <div className="nip-cut-title">
          <Scissors size={12} />
          <strong>{getCutTypeLabel(recipe.cutType, locale)}</strong>
        </div>
        <div className="nip-specs">
          <span>
            {recipe.widthMm}×{recipe.heightMm} mm
          </span>
          <span>•</span>
          <span>
            {isUk ? 'Мін. кут' : 'Min angle'} {recipe.minAngleDeg}°
          </span>
          <span>•</span>
          <span>
            {isUk ? stockMeta.unitLabelUk : stockMeta.unitLabelEn} ({tileSizeMm} mm)
          </span>
        </div>
      </div>
    </div>
  );
};
