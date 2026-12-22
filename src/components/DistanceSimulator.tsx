'use client';

import React, { useEffect, useRef, useState } from 'react';
import { getCopy } from '@/lib/i18n';
import { renderMosaicToCanvas } from '@/lib/renderer';
import { Locale, MosaicResult, MosaicSettings } from '@/lib/types';

interface DistanceSimulatorProps {
  locale: Locale;
  result: MosaicResult;
  settings: MosaicSettings;
}

export default function DistanceSimulator({
  locale,
  result,
  settings,
}: DistanceSimulatorProps) {
  const copy = getCopy(locale);
  const t = copy.distance;
  const [distanceM, setDistanceM] = useState<number>(
    result.analysis.optimalDistanceM
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maxDim = Math.max(result.cols, result.rows);
    const pitch = Math.max(6, Math.min(18, Math.floor(720 / maxDim)));
    renderMosaicToCanvas(ctx, result, settings, pitch, {
      viewMode: 'realistic',
      highlightColorId: null,
      showSectorGrid: false,
      showCodesOnBlueprint: false,
      hoveredCell: null,
    });
  }, [result, settings]);

  // Scale in interior scene: reference person height = 175 cm
  const basePxPerCmAt2M = 2.15;
  const pxPerCm = basePxPerCmAt2M * (2.1 / Math.max(0.5, distanceM));
  const mosaicDisplayW = Math.max(
    48,
    Math.min(620, Math.round(result.analysis.actualWidthCm * pxPerCm))
  );
  const mosaicDisplayH = Math.round(
    mosaicDisplayW *
      (result.analysis.actualHeightCm /
        Math.max(1, result.analysis.actualWidthCm))
  );
  const personHeightPx = Math.min(340, Math.max(95, Math.round(175 * pxPerCm)));

  // Optical acuity simulation: beyond minDistanceM, discrete grout joints softly blend
  const ratioToMin = distanceM / Math.max(0.4, result.analysis.minDistanceM);
  const opticalBlurPx =
    ratioToMin > 1.35 ? Math.min(0.65, (ratioToMin - 1.35) * 0.22) : 0;

  let perceptionVerdict = t.verdictFar;
  if (distanceM < result.analysis.minDistanceM * 0.72) {
    perceptionVerdict = t.verdictTooClose;
  } else if (distanceM < result.analysis.minDistanceM) {
    perceptionVerdict = t.verdictTransition;
  } else if (distanceM <= result.analysis.optimalDistanceM * 1.45) {
    perceptionVerdict = t.verdictIdeal;
  }

  return (
    <div className="distance-stage">
      <div className="wall-preview-zone">
        {/* Human Silhouette Reference (175 cm) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            alignSelf: 'flex-end',
            opacity: 0.48,
          }}
          title={t.humanTitle}
        >
          <svg
            height={personHeightPx}
            viewBox="0 0 64 185"
            fill="#47433C"
            aria-hidden="true"
          >
            <circle cx="32" cy="18" r="13" />
            <path d="M16 38 C16 34 48 34 48 38 L53 96 L44 96 L41 55 L39 180 L28 180 L27 108 L25 180 L15 180 L15 55 L11 96 L3 96 Z" />
          </svg>
          <span
            style={{
              fontSize: '10.5px',
              fontFamily: 'var(--font-mono), monospace',
              color: '#47433C',
              marginTop: 4,
            }}
          >
            175 {copy.left.cmUnit}
          </span>
        </div>

        {/* Wall-Mounted Mosaic */}
        <div
          className="wall-mounted-mosaic"
          style={{
            width: mosaicDisplayW,
            height: mosaicDisplayH,
            filter:
              opticalBlurPx > 0 ? `blur(${opticalBlurPx.toFixed(2)}px)` : 'none',
          }}
        >
          <span className="wall-dimension-tag">
            {result.analysis.actualWidthCm} × {result.analysis.actualHeightCm}{' '}
            {copy.left.cmUnit} • {t.tileWord} {settings.tileSizeMm}{' '}
            {copy.left.mmUnit}
          </span>
          <canvas
            ref={canvasRef}
            style={{ width: '100%', height: '100%', display: 'block' }}
          />
        </div>
      </div>

      <div className="distance-control-dock">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 6,
          }}
        >
          <strong>{t.simulatorHeading}</strong>
          <span className="mono-val" style={{ fontSize: '13px' }}>
            {t.distanceReadout(distanceM.toFixed(1))}
          </span>
        </div>

        <input
          id="slider-viewing-distance"
          type="range"
          min={0.5}
          max={6.0}
          step={0.1}
          value={distanceM}
          onChange={(e) => setDistanceM(Number(e.target.value))}
        />

        <div className="preset-pills" style={{ marginBottom: 8 }}>
          {t.presets.map((p) => (
            <button
              key={p.d}
              type="button"
              className={`pill-btn ${Math.abs(distanceM - p.d) < 0.16 ? 'active' : ''}`}
              onClick={() => setDistanceM(p.d)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <p
          style={{
            margin: 0,
            fontSize: '12px',
            color: 'var(--ink-secondary)',
            lineHeight: 1.45,
          }}
        >
          {perceptionVerdict}
        </p>
      </div>
    </div>
  );
}
