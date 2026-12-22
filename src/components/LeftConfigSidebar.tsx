'use client';

import React, { useState } from 'react';
import {
  Eye,
  FlipHorizontal2,
  Grid3X3,
  Palette,
  Plus,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { getCopy } from '@/lib/i18n';
import {
  getColorName,
  getMaterialMeta,
  GROUT_PRESETS,
} from '@/lib/palettes';
import {
  DitherMode,
  ImageAdjustments,
  Locale,
  MaterialType,
  MosaicSettings,
  PaletteColor,
  ViewingAnalysis,
} from '@/lib/types';

type ConfigTab = 'scale' | 'material' | 'image' | 'palette';

interface LeftConfigSidebarProps {
  locale: Locale;
  settings: MosaicSettings;
  onUpdateSettings: (patch: Partial<MosaicSettings>) => void;
  adjustments: ImageAdjustments;
  onUpdateAdjustments: (patch: Partial<ImageAdjustments>) => void;
  onResetAdjustments: () => void;
  onApplyAspectCrop: (ratio: number | null) => void;
  palette: PaletteColor[];
  onToggleColor: (colorId: string) => void;
  onEnableAllColors: () => void;
  onAddCustomColor: (hex: string, name: string) => void;
  onSnapAdaptiveToCatalog: () => void;
  activePaintColorId: string | null;
  onSelectPaintColor: (colorId: string) => void;
  analysis: ViewingAnalysis | null;
  onOpenDistanceSimulator: () => void;
  onRunAiStylizePreset: () => Promise<string>;
}

export default function LeftConfigSidebar({
  locale,
  settings,
  onUpdateSettings,
  adjustments,
  onUpdateAdjustments,
  onResetAdjustments,
  onApplyAspectCrop,
  palette,
  onToggleColor,
  onEnableAllColors,
  onAddCustomColor,
  onSnapAdaptiveToCatalog,
  activePaintColorId,
  onSelectPaintColor,
  analysis,
  onOpenDistanceSimulator,
  onRunAiStylizePreset,
}: LeftConfigSidebarProps) {
  const [tab, setTab] = useState<ConfigTab>('scale');
  const [customHex, setCustomHex] = useState('#D96B27');
  const [customName, setCustomName] = useState('');
  const [aiStatusMsg, setAiStatusMsg] = useState<string | null>(null);
  const [activeAspectLabel, setActiveAspectLabel] = useState<string>('orig');

  const t = getCopy(locale).left;
  const matMeta = getMaterialMeta(settings.material, locale);

  const handleAiPresetClick = async () => {
    const msg = await onRunAiStylizePreset();
    setAiStatusMsg(msg);
  };

  return (
    <aside className="sidebar-left" aria-label={t.ariaLabel}>
      <nav className="panel-nav" role="tablist">
        <button
          id="tab-btn-scale"
          type="button"
          role="tab"
          aria-selected={tab === 'scale'}
          className={`panel-nav-btn ${tab === 'scale' ? 'active' : ''}`}
          onClick={() => setTab('scale')}
        >
          <Ruler size={15} />
          <span>{t.tabScale}</span>
        </button>
        <button
          id="tab-btn-material"
          type="button"
          role="tab"
          aria-selected={tab === 'material'}
          className={`panel-nav-btn ${tab === 'material' ? 'active' : ''}`}
          onClick={() => setTab('material')}
        >
          <Grid3X3 size={15} />
          <span>{t.tabTechnique}</span>
        </button>
        <button
          id="tab-btn-image"
          type="button"
          role="tab"
          aria-selected={tab === 'image'}
          className={`panel-nav-btn ${tab === 'image' ? 'active' : ''}`}
          onClick={() => setTab('image')}
        >
          <SlidersHorizontal size={15} />
          <span>{t.tabImage}</span>
        </button>
        <button
          id="tab-btn-palette"
          type="button"
          role="tab"
          aria-selected={tab === 'palette'}
          className={`panel-nav-btn ${tab === 'palette' ? 'active' : ''}`}
          onClick={() => setTab('palette')}
        >
          <Palette size={15} />
          <span>{t.tabPalette}</span>
        </button>
      </nav>

      <div className="panel-scroll">
        {tab === 'scale' && (
          <>
            <div className="control-section">
              <div className="section-label">
                <span>{t.dimensionsSection}</span>
                {analysis && (
                  <span className="mono-val">
                    {analysis.actualWidthCm} × {analysis.actualHeightCm} {t.cmUnit}
                  </span>
                )}
              </div>

              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-panel-width">{t.panelWidthLabel}</label>
                  <span className="mono-val">
                    {settings.panelWidthCm} {t.cmUnit}
                  </span>
                </div>
                <input
                  id="slider-panel-width"
                  type="range"
                  min={20}
                  max={220}
                  step={1}
                  value={settings.panelWidthCm}
                  onChange={(e) =>
                    onUpdateSettings({ panelWidthCm: Number(e.target.value) })
                  }
                />
                <div className="preset-pills">
                  {t.widthPresets.map((p) => (
                    <button
                      key={p.w}
                      type="button"
                      className={`pill-btn ${Math.abs(settings.panelWidthCm - p.w) <= 2 ? 'active' : ''}`}
                      onClick={() => onUpdateSettings({ panelWidthCm: p.w })}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-tile-size">{t.tileSizeLabel}</label>
                  <span className="mono-val">
                    {settings.tileSizeMm} × {settings.tileSizeMm} {t.mmUnit}
                  </span>
                </div>
                <input
                  id="slider-tile-size"
                  type="range"
                  min={8}
                  max={35}
                  step={1}
                  value={settings.tileSizeMm}
                  onChange={(e) =>
                    onUpdateSettings({ tileSizeMm: Number(e.target.value) })
                  }
                />
                <div className="preset-pills">
                  {[10, 12, 15, 20, 25].map((mm) => (
                    <button
                      key={mm}
                      type="button"
                      className={`pill-btn ${settings.tileSizeMm === mm ? 'active' : ''}`}
                      onClick={() => onUpdateSettings({ tileSizeMm: mm })}
                    >
                      {mm}×{mm} {t.mmUnit}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="control-section">
              <div className="section-label">
                <span>{t.groutSection}</span>
              </div>
              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-grout-mm">{t.groutThicknessLabel}</label>
                  <span className="mono-val">
                    {settings.groutMm.toFixed(1)} {t.mmUnit}
                  </span>
                </div>
                <input
                  id="slider-grout-mm"
                  type="range"
                  min={0}
                  max={4}
                  step={0.5}
                  value={settings.groutMm}
                  onChange={(e) =>
                    onUpdateSettings({ groutMm: Number(e.target.value) })
                  }
                />
              </div>

              <div className="field-row">
                <div className="field-header">
                  <span>{t.groutColorLabel}</span>
                </div>
                <div className="grout-swatches">
                  {GROUT_PRESETS.map((g) => {
                    const gName = locale === 'uk' ? g.nameUk : g.name;
                    return (
                      <button
                        key={g.hex}
                        type="button"
                        title={gName}
                        aria-label={gName}
                        className={`grout-dot ${settings.groutHex.toUpperCase() === g.hex.toUpperCase() ? 'active' : ''}`}
                        style={{ backgroundColor: g.hex }}
                        onClick={() => onUpdateSettings({ groutHex: g.hex })}
                      />
                    );
                  })}
                  <input
                    id="input-custom-grout"
                    type="color"
                    title={t.customGroutTitle}
                    value={settings.groutHex}
                    onChange={(e) => onUpdateSettings({ groutHex: e.target.value })}
                    style={{
                      width: 26,
                      height: 26,
                      padding: 0,
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="control-section">
              <div className="section-label">
                <span>{t.mirrorSection}</span>
              </div>
              <button
                id="btn-mirror-indirect"
                type="button"
                className={`option-card ${settings.mirrorForIndirect ? 'active' : ''}`}
                style={{ width: '100%' }}
                onClick={() =>
                  onUpdateSettings({
                    mirrorForIndirect: !settings.mirrorForIndirect,
                  })
                }
              >
                <div className="option-card-title">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <FlipHorizontal2 size={14} />
                    {t.mirrorLabel}
                  </span>
                  <span className="mono-val">
                    {settings.mirrorForIndirect ? 'ON' : 'OFF'}
                  </span>
                </div>
                <span className="option-card-desc">{t.mirrorHint}</span>
              </button>
            </div>

            {analysis && (
              <div className="control-section">
                <div className="section-label">
                  <span>{t.advisorSection}</span>
                </div>
                <div className={`advisor-card ${analysis.detailVerdict}`}>
                  <div className="advisor-header">
                    <span>
                      {t.detailRetentionPrefix}: {t.verdicts[analysis.detailVerdict]}
                    </span>
                    <span className="mono-val">{analysis.detailScore}/100</span>
                  </div>
                  <p style={{ margin: '4px 0 8px', fontSize: '11.5px', lineHeight: 1.45 }}>
                    {analysis.recommendationText}
                  </p>

                  <div className="advisor-metrics">
                    <div className="metric-tile">
                      <span>{t.viewingDistanceLabel}</span>
                      <strong>
                        {t.fromPrefix} {analysis.minDistanceM} {t.mUnit} ({t.optPrefix}{' '}
                        {analysis.optimalDistanceM} {t.mUnit})
                      </strong>
                    </div>
                    <div className="metric-tile">
                      <span>{t.gridCellsLabel}</span>
                      <strong>
                        {analysis.cols} × {analysis.rows} ({analysis.totalCells})
                      </strong>
                    </div>
                    <div className="metric-tile">
                      <span>{t.areaWeightLabel}</span>
                      <strong>
                        {analysis.areaM2} m² / ~{analysis.totalWeightKg} {t.kgUnit}
                      </strong>
                    </div>
                    <div className="metric-tile">
                      <span>{t.assemblyTimeLabel}</span>
                      <strong>
                        ~{analysis.estimatedAssemblyHours} {t.hoursUnit}
                      </strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                    <button
                      id="btn-open-distance-sim"
                      type="button"
                      className="btn-secondary"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={onOpenDistanceSimulator}
                    >
                      <Eye size={13} />
                      <span>{t.openDistanceSim}</span>
                    </button>

                    {(analysis.detailVerdict === 'coarse' ||
                      analysis.detailVerdict === 'too_coarse') && (
                      <button
                        id="btn-apply-recommended-scale"
                        type="button"
                        className="btn-primary"
                        style={{ width: '100%', justifyContent: 'center' }}
                        onClick={() =>
                          onUpdateSettings({
                            tileSizeMm: analysis.suggestedTileMm,
                            panelWidthCm: analysis.suggestedWidthCm,
                          })
                        }
                      >
                        {t.applyRecommendedScale(
                          analysis.suggestedWidthCm,
                          analysis.suggestedTileMm
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'material' && (
          <>
            <div className="control-section">
              <div className="section-label">
                <span>{t.materialSection}</span>
              </div>
              <div className="option-stack">
                {(['glass', 'smalti', 'ceramic', 'stone'] as MaterialType[]).map(
                  (matId) => {
                    const m = getMaterialMeta(matId, locale);
                    return (
                      <button
                        key={matId}
                        id={`btn-material-${matId}`}
                        type="button"
                        className={`option-card ${settings.material === matId ? 'active' : ''}`}
                        onClick={() => onUpdateSettings({ material: matId })}
                      >
                        <div className="option-card-title">
                          <span>{m.title}</span>
                          <span className="mono-val">
                            {m.thicknessMm} {t.mmUnit}
                          </span>
                        </div>
                        <span className="option-card-desc">{m.subtitle}</span>
                      </button>
                    );
                  }
                )}
              </div>
              <div className="hint-box">
                <strong>{t.buyingHintPrefix(matMeta.title.toLowerCase())}</strong>{' '}
                {matMeta.buyingHint}
              </div>
            </div>

            <div className="control-section">
              <div className="section-label">
                <span>{t.techniqueSection}</span>
              </div>
              <div className="option-stack">
                {t.techniques.map((tech) => (
                  <button
                    key={tech.id}
                    id={`btn-tech-${tech.id}`}
                    type="button"
                    className={`option-card ${settings.technique === tech.id ? 'active' : ''}`}
                    onClick={() => onUpdateSettings({ technique: tech.id })}
                  >
                    <div className="option-card-title">{tech.title}</div>
                    <span className="option-card-desc">{tech.desc}</span>
                  </button>
                ))}
              </div>

              {settings.technique === 'tessellatum_split' && (
                <>
                  <div className="field-row" style={{ marginTop: 12 }}>
                    <div className="field-header">
                      <label htmlFor="slider-split-sens">{t.splitCountLabel}</label>
                      <span className="mono-val">
                        {analysis ? `${analysis.splitCellsCount} ${t.pcsUnit}` : ''}
                      </span>
                    </div>
                    <input
                      id="slider-split-sens"
                      type="range"
                      min={14}
                      max={65}
                      step={1}
                      value={79 - settings.splitSensitivity}
                      onChange={(e) =>
                        onUpdateSettings({
                          splitSensitivity: 79 - Number(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div className="field-row" style={{ marginTop: 10 }}>
                    <div className="field-header">
                      <label htmlFor="slider-quarter-detail">
                        {t.quarterDetailLabel}
                      </label>
                      <span className="mono-val">
                        {t.quarterDetailValue(
                          settings.quarterDetailLevel,
                          analysis?.quarterCellsCount ?? 0
                        )}
                      </span>
                    </div>
                    <input
                      id="slider-quarter-detail"
                      type="range"
                      min={0}
                      max={3}
                      step={1}
                      value={settings.quarterDetailLevel}
                      onChange={(e) =>
                        onUpdateSettings({
                          quarterDetailLevel: Number(e.target.value),
                        })
                      }
                    />
                    <span
                      style={{
                        fontSize: '11px',
                        color: 'var(--ink-secondary)',
                      }}
                    >
                      {t.quarterDetailHint}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="control-section">
              <div className="section-label">
                <span>{t.ditherSection}</span>
              </div>

              <div className="field-row">
                <div className="field-header">
                  <span>{t.ditherLabel}</span>
                </div>
                <div className="preset-pills">
                  {t.ditherModes.map((d: { id: DitherMode; label: string }) => (
                    <button
                      key={d.id}
                      type="button"
                      className={`pill-btn ${settings.ditherMode === d.id ? 'active' : ''}`}
                      onClick={() => onUpdateSettings({ ditherMode: d.id })}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-despeckle">{t.despeckleLabel}</label>
                  <span className="mono-val">
                    {t.despeckleLevel(settings.despeckleLevel)}
                  </span>
                </div>
                <input
                  id="slider-despeckle"
                  type="range"
                  min={0}
                  max={3}
                  step={1}
                  value={settings.despeckleLevel}
                  onChange={(e) =>
                    onUpdateSettings({ despeckleLevel: Number(e.target.value) })
                  }
                />
                <span style={{ fontSize: '11px', color: 'var(--ink-secondary)' }}>
                  {t.despeckleHint}
                </span>
              </div>
            </div>
          </>
        )}

        {tab === 'image' && (
          <>
            <div className="control-section">
              <div className="section-label">
                <span>{t.cropSection}</span>
              </div>
              <div className="preset-pills">
                {t.aspectPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`pill-btn ${activeAspectLabel === preset.id ? 'active' : ''}`}
                    onClick={() => {
                      setActiveAspectLabel(preset.id);
                      onApplyAspectCrop(preset.ratio);
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="field-row" style={{ marginTop: 12 }}>
                <div className="field-header">
                  <label htmlFor="slider-crop-zoom">{t.cropZoomLabel}</label>
                  <span className="mono-val">
                    {Math.round((1 / Math.max(0.25, adjustments.crop.w)) * 100)}%
                  </span>
                </div>
                <input
                  id="slider-crop-zoom"
                  type="range"
                  min={100}
                  max={250}
                  step={5}
                  value={Math.round((1 / Math.max(0.25, adjustments.crop.w)) * 100)}
                  onChange={(e) => {
                    const zoom = Number(e.target.value) / 100;
                    const curAspect =
                      adjustments.crop.w / Math.max(0.05, adjustments.crop.h);
                    let nw = Math.min(1, 1 / zoom);
                    let nh = nw / curAspect;
                    if (nh > 1) {
                      nh = 1;
                      nw = Math.min(1, nh * curAspect);
                    }
                    const cx = adjustments.crop.x + adjustments.crop.w / 2;
                    const cy = adjustments.crop.y + adjustments.crop.h / 2;
                    const nx = Math.max(0, Math.min(1 - nw, cx - nw / 2));
                    const ny = Math.max(0, Math.min(1 - nh, cy - nh / 2));
                    onUpdateAdjustments({ crop: { x: nx, y: ny, w: nw, h: nh } });
                  }}
                />
              </div>

              {(adjustments.crop.w < 0.99 || adjustments.crop.h < 0.99) && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <div className="field-row">
                    <div className="field-header">
                      <label htmlFor="slider-crop-x">{t.cropXLabel}</label>
                    </div>
                    <input
                      id="slider-crop-x"
                      type="range"
                      min={0}
                      max={Math.max(0.001, 1 - adjustments.crop.w)}
                      step={0.01}
                      value={adjustments.crop.x}
                      onChange={(e) =>
                        onUpdateAdjustments({
                          crop: { ...adjustments.crop, x: Number(e.target.value) },
                        })
                      }
                    />
                  </div>
                  <div className="field-row">
                    <div className="field-header">
                      <label htmlFor="slider-crop-y">{t.cropYLabel}</label>
                    </div>
                    <input
                      id="slider-crop-y"
                      type="range"
                      min={0}
                      max={Math.max(0.001, 1 - adjustments.crop.h)}
                      step={0.01}
                      value={adjustments.crop.y}
                      onChange={(e) =>
                        onUpdateAdjustments({
                          crop: { ...adjustments.crop, y: Number(e.target.value) },
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="control-section">
              <div className="section-label">
                <span>{t.toneSection}</span>
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => {
                    setActiveAspectLabel('orig');
                    onResetAdjustments();
                  }}
                  title={t.resetTitle}
                >
                  <RotateCcw size={11} /> {t.resetBtn}
                </button>
              </div>

              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-smoothing">{t.smoothingLabel}</label>
                  <span className="mono-val">{adjustments.smoothing}</span>
                </div>
                <input
                  id="slider-smoothing"
                  type="range"
                  min={0}
                  max={4}
                  step={1}
                  value={adjustments.smoothing}
                  onChange={(e) =>
                    onUpdateAdjustments({ smoothing: Number(e.target.value) })
                  }
                />
                <span style={{ fontSize: '11px', color: 'var(--ink-secondary)' }}>
                  {t.smoothingHint}
                </span>
              </div>

              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-contrast">{t.contrastLabel}</label>
                  <span className="mono-val">{adjustments.contrast}</span>
                </div>
                <input
                  id="slider-contrast"
                  type="range"
                  min={-45}
                  max={45}
                  step={1}
                  value={adjustments.contrast}
                  onChange={(e) =>
                    onUpdateAdjustments({ contrast: Number(e.target.value) })
                  }
                />
              </div>

              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-saturation">{t.saturationLabel}</label>
                  <span className="mono-val">{adjustments.saturation}</span>
                </div>
                <input
                  id="slider-saturation"
                  type="range"
                  min={-45}
                  max={50}
                  step={1}
                  value={adjustments.saturation}
                  onChange={(e) =>
                    onUpdateAdjustments({ saturation: Number(e.target.value) })
                  }
                />
              </div>

              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-brightness">{t.brightnessLabel}</label>
                  <span className="mono-val">{adjustments.brightness}</span>
                </div>
                <input
                  id="slider-brightness"
                  type="range"
                  min={-45}
                  max={45}
                  step={1}
                  value={adjustments.brightness}
                  onChange={(e) =>
                    onUpdateAdjustments({ brightness: Number(e.target.value) })
                  }
                />
              </div>

              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-warmth">{t.warmthLabel}</label>
                  <span className="mono-val">{adjustments.warmth}</span>
                </div>
                <input
                  id="slider-warmth"
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={adjustments.warmth}
                  onChange={(e) =>
                    onUpdateAdjustments({ warmth: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="control-section">
              <div className="section-label">
                <span>{t.aiSection}</span>
              </div>
              <button
                id="btn-ai-stylize"
                type="button"
                className="btn-secondary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={handleAiPresetClick}
              >
                <Sparkles size={14} />
                <span>{t.aiButton}</span>
              </button>
              {aiStatusMsg && (
                <div className="hint-box" style={{ marginTop: 8 }}>
                  {aiStatusMsg}
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'palette' && (
          <>
            <div className="control-section">
              <div className="section-label">
                <span>{t.paletteModeSection}</span>
              </div>
              <div className="option-stack">
                <button
                  id="btn-palette-catalog"
                  type="button"
                  className={`option-card ${settings.paletteMode === 'catalog' ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ paletteMode: 'catalog' })}
                >
                  <div className="option-card-title">
                    <span>{t.catalogCardTitle(matMeta.title)}</span>
                  </div>
                  <span className="option-card-desc">{t.catalogCardDesc}</span>
                </button>
                <button
                  id="btn-palette-adaptive"
                  type="button"
                  className={`option-card ${settings.paletteMode === 'adaptive' ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ paletteMode: 'adaptive' })}
                >
                  <div className="option-card-title">
                    <span>{t.adaptiveCardTitle}</span>
                  </div>
                  <span className="option-card-desc">{t.adaptiveCardDesc}</span>
                </button>
              </div>

              {settings.paletteMode === 'adaptive' && (
                <div className="field-row" style={{ marginTop: 12 }}>
                  <div className="field-header">
                    <label htmlFor="slider-adaptive-k">{t.adaptiveCountLabel}</label>
                    <span className="mono-val">
                      {settings.adaptiveColorCount} {t.colorsUnit}
                    </span>
                  </div>
                  <input
                    id="slider-adaptive-k"
                    type="range"
                    min={6}
                    max={32}
                    step={1}
                    value={settings.adaptiveColorCount}
                    onChange={(e) =>
                      onUpdateSettings({
                        adaptiveColorCount: Number(e.target.value),
                      })
                    }
                  />
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
                    onClick={onSnapAdaptiveToCatalog}
                  >
                    {t.snapAdaptiveBtn(matMeta.title.toLowerCase())}
                  </button>
                </div>
              )}
            </div>

            <div className="control-section">
              <div className="section-label">
                <span>{t.economySection}</span>
              </div>
              <div className="field-row">
                <div className="field-header">
                  <label htmlFor="slider-min-tiles">{t.minTilesLabel}</label>
                  <span className="mono-val">
                    {settings.minTilesPerColor} {t.pcsUnit}
                  </span>
                </div>
                <input
                  id="slider-min-tiles"
                  type="range"
                  min={0}
                  max={25}
                  step={1}
                  value={settings.minTilesPerColor}
                  onChange={(e) =>
                    onUpdateSettings({
                      minTilesPerColor: Number(e.target.value),
                    })
                  }
                />
                <span style={{ fontSize: '11px', color: 'var(--ink-secondary)' }}>
                  {t.minTilesHint}
                </span>
              </div>
            </div>

            <div className="control-section">
              <div className="section-label">
                <span>
                  {t.activeColorsLabel(
                    palette.filter((p) => p.enabled).length,
                    palette.length
                  )}
                </span>
                <button
                  type="button"
                  className="pill-btn"
                  onClick={onEnableAllColors}
                >
                  {t.enableAllBtn}
                </button>
              </div>
              <p
                style={{
                  margin: '0 0 8px',
                  fontSize: '11px',
                  color: 'var(--ink-secondary)',
                }}
              >
                {t.swatchInstructions}
              </p>

              <div className="palette-grid">
                {palette.map((c) => {
                  const displayName = getColorName(c, locale);
                  return (
                    <div key={c.id} className="swatch-chip-wrap">
                      <button
                        type="button"
                        title={`${c.code} ${displayName} (${c.hex})`}
                        className={`swatch-chip ${!c.enabled ? 'disabled' : ''} ${activePaintColorId === c.id ? 'selected-brush' : ''}`}
                        onClick={() => onSelectPaintColor(c.id)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          onToggleColor(c.id);
                        }}
                      >
                        <span
                          className="swatch-color-bar"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span className="swatch-code">{c.code}</span>
                      </button>
                      <button
                        type="button"
                        className={`swatch-stock-toggle ${!c.enabled ? 'off' : ''}`}
                        title={t.stockToggleTitle(c.enabled)}
                        aria-label={`${c.code}: ${t.stockToggleTitle(c.enabled)}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleColor(c.id);
                        }}
                      >
                        {c.enabled ? '✓' : '×'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  marginTop: 12,
                  display: 'flex',
                  gap: 6,
                  alignItems: 'center',
                }}
              >
                <input
                  type="color"
                  value={customHex}
                  onChange={(e) => setCustomHex(e.target.value)}
                  style={{
                    width: 32,
                    height: 32,
                    padding: 0,
                    border: '1px solid var(--border-strong)',
                    borderRadius: 5,
                    cursor: 'pointer',
                  }}
                />
                <input
                  type="text"
                  placeholder={t.customColorPlaceholder}
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: '1px solid var(--border-strong)',
                    fontSize: '12px',
                    minWidth: 0,
                  }}
                />
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    onAddCustomColor(
                      customHex,
                      customName.trim() || t.customColorFallback(customHex)
                    );
                    setCustomName('');
                  }}
                >
                  <Plus size={13} /> {t.addBtn}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
