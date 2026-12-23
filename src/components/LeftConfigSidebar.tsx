'use client';

import React, { useState } from 'react';
import {
  Eye,
  FlipHorizontal2,
  Grid3X3,
  Layers,
  Palette,
  Plus,
  RotateCcw,
  Ruler,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  MATERIAL_PHYSICS,
  STOCK_FORMATS,
  getEffectiveMaxCuts,
} from '@/lib/cutPhysics';
import { getCopy } from '@/lib/i18n';
import {
  getColorName,
  getMaterialMeta,
  GROUT_PRESETS,
} from '@/lib/palettes';
import {
  BackgroundStyle,
  CutSkillLevel,
  DitherMode,
  EditorTool,
  ImageAdjustments,
  Locale,
  MaterialType,
  MosaicSettings,
  PaletteColor,
  StockShapeType,
  SubjectFlowStyle,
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
  activeTool: EditorTool;
  onSelectTool: (tool: EditorTool) => void;
  flowStrokesCount: number;
  onClearFlowStrokes: () => void;
  maskToggleCount: number;
  onResetMaskToggles: () => void;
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
  activeTool,
  onSelectTool,
  flowStrokesCount,
  onClearFlowStrokes,
  maskToggleCount,
  onResetMaskToggles,
}: LeftConfigSidebarProps) {
  const [tab, setTab] = useState<ConfigTab>('material');
  const [customHex, setCustomHex] = useState('#D96B27');
  const [customName, setCustomName] = useState('');
  const [aiStatusMsg, setAiStatusMsg] = useState<string | null>(null);
  const [activeAspectLabel, setActiveAspectLabel] = useState<string>('orig');

  const isUk = locale === 'uk';
  const t = getCopy(locale).left;
  const matMeta = getMaterialMeta(settings.material, locale);
  const physics = MATERIAL_PHYSICS[settings.material];
  const effectiveMaxCuts = getEffectiveMaxCuts(settings.material, settings.cutSkill);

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
            {/* Engine Mode Switcher: TESSACUT Cut-by-Numbers vs Classic Pixel Grid */}
            <div className="control-section">
              <div className="section-label">
                <span>{isUk ? 'Режим студії' : 'Studio Engine'}</span>
                <span className="mono-val">
                  {settings.engineMode === 'tessacut' ? 'TESSACUT v2' : 'Grid'}
                </span>
              </div>
              <div className="engine-mode-switch">
                <button
                  id="btn-engine-tessacut"
                  type="button"
                  className={`engine-mode-btn ${settings.engineMode === 'tessacut' ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ engineMode: 'tessacut' })}
                >
                  <Scissors size={13} />
                  <span>{isUk ? 'TESSACUT Крій' : 'TESSACUT Cut-Flow'}</span>
                </button>
                <button
                  id="btn-engine-classic"
                  type="button"
                  className={`engine-mode-btn ${settings.engineMode === 'classic_grid' ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ engineMode: 'classic_grid' })}
                >
                  <Grid3X3 size={13} />
                  <span>{isUk ? 'Класична сітка' : 'Classic Grid'}</span>
                </button>
              </div>
            </div>

            {settings.engineMode === 'tessacut' && (
              <>
                {/* 1. Posterizer & Subject / Background Mask */}
                <div className="control-section">
                  <div className="section-label">
                    <span>{isUk ? '1. Постеризація та Маска' : '1. Poster & Subject Mask'}</span>
                    <span className="mono-val">{settings.posterZones} {isUk ? 'зон' : 'zones'}</span>
                  </div>

                  <div className="field-row">
                    <div className="field-header">
                      <label htmlFor="slider-poster-zones">
                        {isUk ? 'Кольорові зони (анти-шум)' : 'Clean Color Zones'}
                      </label>
                      <span className="mono-val">{settings.posterZones}</span>
                    </div>
                    <input
                      id="slider-poster-zones"
                      type="range"
                      min={5}
                      max={14}
                      step={1}
                      value={settings.posterZones}
                      onChange={(e) =>
                        onUpdateSettings({ posterZones: Number(e.target.value) })
                      }
                    />
                  </div>

                  <div className="field-row" style={{ marginTop: 8 }}>
                    <div className="field-header">
                      <label htmlFor="slider-mask-sens">
                        {isUk ? 'Чутливість авто-фону' : 'Auto-Background Split'}
                      </label>
                      <span className="mono-val">{settings.maskSensitivity}</span>
                    </div>
                    <input
                      id="slider-mask-sens"
                      type="range"
                      min={10}
                      max={60}
                      step={2}
                      value={settings.maskSensitivity}
                      onChange={(e) =>
                        onUpdateSettings({ maskSensitivity: Number(e.target.value) })
                      }
                    />
                  </div>

                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
                    <button
                      id="btn-tool-mask-sidebar"
                      type="button"
                      className={`pill-btn ${activeTool === 'mask_toggle' ? 'active' : ''}`}
                      onClick={() =>
                        onSelectTool(activeTool === 'mask_toggle' ? 'inspect' : 'mask_toggle')
                      }
                    >
                      <Layers size={11} />{' '}
                      {isUk ? 'Маска (клік по зоні)' : 'Edit Mask (Click Zone)'}
                    </button>
                    <button
                      id="btn-invert-mask"
                      type="button"
                      className={`pill-btn ${settings.invertMask ? 'active' : ''}`}
                      onClick={() =>
                        onUpdateSettings({ invertMask: !settings.invertMask })
                      }
                    >
                      {isUk ? 'Інвертувати' : 'Invert'}
                    </button>
                    {maskToggleCount > 0 && (
                      <button
                        type="button"
                        className="pill-btn"
                        onClick={onResetMaskToggles}
                      >
                        <RotateCcw size={10} /> {isUk ? 'Скинути' : 'Reset'}
                      </button>
                    )}
                  </div>
                </div>

                {/* 2. Stock Shape & Cut Complexity */}
                <div className="control-section">
                  <div className="section-label">
                    <span>{isUk ? '2. Форма заготовки та Різи' : '2. Stock Shape & Cuts'}</span>
                    <span className="mono-val">≤{effectiveMaxCuts} {isUk ? 'різ.' : 'nips'}</span>
                  </div>

                  <div className="option-stack">
                    {(
                      [
                        'square_tile',
                        'rect_strip',
                        'sheet_glass',
                        'large_ceramic',
                        'penny_round',
                      ] as StockShapeType[]
                    ).map((shapeId) => {
                      const st = STOCK_FORMATS[shapeId];
                      return (
                        <button
                          key={shapeId}
                          id={`btn-stock-${shapeId}`}
                          type="button"
                          className={`option-card ${settings.stockShape === shapeId ? 'active' : ''}`}
                          onClick={() => onUpdateSettings({ stockShape: shapeId })}
                        >
                          <div className="option-card-title">
                            <span>{isUk ? st.titleUk : st.titleEn}</span>
                          </div>
                          <span className="option-card-desc">
                            {isUk ? st.subtitleUk : st.subtitleEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="field-row" style={{ marginTop: 10 }}>
                    <div className="field-header">
                      <span>{isUk ? 'Складність кусачок' : 'Nipping Complexity'}</span>
                      <span className="mono-val">
                        {isUk ? `Мін. ${physics.minWidthMm} мм / ≥${physics.minAngleDeg}°` : `Min ${physics.minWidthMm}mm / ≥${physics.minAngleDeg}°`}
                      </span>
                    </div>
                    <div className="preset-pills">
                      {(
                        [
                          { id: 'beginner', en: 'Easy (0–1 nip)', uk: 'Легко (0–1)' },
                          { id: 'craft', en: 'Craft (2–3)', uk: 'Майстер (2–3)' },
                          { id: 'pro', en: 'Pro (4+)', uk: 'Профі (4+)' },
                        ] as { id: CutSkillLevel; en: string; uk: string }[]
                      ).map((sk) => (
                        <button
                          key={sk.id}
                          id={`btn-skill-${sk.id}`}
                          type="button"
                          className={`pill-btn ${settings.cutSkill === sk.id ? 'active' : ''}`}
                          onClick={() => onUpdateSettings({ cutSkill: sk.id })}
                        >
                          {isUk ? sk.uk : sk.en}
                        </button>
                      ))}
                    </div>
                    <div className="hint-box" style={{ marginTop: 6 }}>
                      {isUk ? physics.noteUk : physics.noteEn}
                    </div>
                  </div>
                </div>

                {/* 3. Dual-Layer Flow: Subject & Background */}
                <div className="control-section">
                  <div className="section-label">
                    <span>{isUk ? '3. Потік Об’єкта та Фону' : '3. Subject & Background Flow'}</span>
                  </div>

                  <div className="field-row">
                    <div className="field-header">
                      <span>{isUk ? 'Укладка Об’єкта' : 'Subject Style'}</span>
                    </div>
                    <div className="preset-pills">
                      {(
                        [
                          { id: 'contour_andamento', en: 'Contour Andamento', uk: 'Контурний потік' },
                          { id: 'stained_shards', en: 'Stained Shards', uk: 'Вітражні уламки' },
                        ] as { id: SubjectFlowStyle; en: string; uk: string }[]
                      ).map((sf) => (
                        <button
                          key={sf.id}
                          id={`btn-subject-${sf.id}`}
                          type="button"
                          className={`pill-btn ${settings.subjectFlow === sf.id ? 'active' : ''}`}
                          onClick={() => onUpdateSettings({ subjectFlow: sf.id })}
                        >
                          {isUk ? sf.uk : sf.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field-row" style={{ marginTop: 10 }}>
                    <div className="field-header">
                      <span>{isUk ? 'Окремий стиль Фону' : 'Background Style'}</span>
                    </div>
                    <div className="option-stack">
                      {(
                        [
                          {
                            id: 'echo_waves',
                            en: 'Echo Waves (Ravenna)',
                            uk: 'Ехо-хвилі (Равенна)',
                            descEn: 'Rows ripple smoothly outward from the subject silhouette',
                            descUk: 'Ряди плавно розходяться хвилями від контуру об’єкта',
                          },
                          {
                            id: 'directional_flow',
                            en: 'Van Gogh Flow / Custom Strokes',
                            uk: 'Потік / Власні криві',
                            descEn: 'Organic wave flow — or draw your own direction curves on canvas',
                            descUk: 'Плавна хвиля або намалюй власні напрямні лінії на полотні',
                          },
                          {
                            id: 'calm_grid',
                            en: 'Calm Grid (0-nip fast)',
                            uk: 'Спокійна сітка (0 різів)',
                            descEn: 'Whole uncut squares in background — 3× faster DIY assembly',
                            descUk: 'Цілі нерізані квадрати на фоні — збирається в 3 рази швидше',
                          },
                          {
                            id: 'calm_brick',
                            en: 'Calm Brick (Running bond)',
                            uk: 'Цеглинка (Running bond)',
                            descEn: 'Offset whole-tile rows that frame the organic subject',
                            descUk: 'Ціла плитка в розбіжку підкреслює плавність головного об’єкта',
                          },
                          {
                            id: 'gaudi_shards',
                            en: 'Gaudí Shards (Trencadís)',
                            uk: 'Уламки Гауді (Тренкадіс)',
                            descEn: 'Bold irregular polygons with safe blunt angles',
                            descUk: 'Крупні виразні багатокутники без гострих кутів',
                          },
                          {
                            id: 'cutout_none',
                            en: 'No Background (Silhouette)',
                            uk: 'Силует без фону',
                            descEn: 'Lay ONLY the subject on painted wood/MDF — ideal 1st project!',
                            descUk: 'Викладай ЛИШЕ об’єкт на фанері — ідеально для першої роботи!',
                          },
                        ] as {
                          id: BackgroundStyle;
                          en: string;
                          uk: string;
                          descEn: string;
                          descUk: string;
                        }[]
                      ).map((bg) => (
                        <button
                          key={bg.id}
                          id={`btn-bg-${bg.id}`}
                          type="button"
                          className={`option-card ${settings.backgroundStyle === bg.id ? 'active' : ''}`}
                          onClick={() => onUpdateSettings({ backgroundStyle: bg.id })}
                        >
                          <div className="option-card-title">
                            <span>{isUk ? bg.uk : bg.en}</span>
                          </div>
                          <span className="option-card-desc">
                            {isUk ? bg.descUk : bg.descEn}
                          </span>
                        </button>
                      ))}
                    </div>

                    {settings.backgroundStyle === 'directional_flow' && (
                      <div style={{ marginTop: 8 }}>
                        <div className="field-header">
                          <label htmlFor="slider-flow-angle">
                            {isUk ? 'Кут потоку фону' : 'Base Flow Angle'}
                          </label>
                          <span className="mono-val">{settings.flowDirectionDeg}°</span>
                        </div>
                        <input
                          id="slider-flow-angle"
                          type="range"
                          min={0}
                          max={180}
                          step={5}
                          value={settings.flowDirectionDeg}
                          onChange={(e) =>
                            onUpdateSettings({ flowDirectionDeg: Number(e.target.value) })
                          }
                        />
                        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                          <button
                            id="btn-tool-flow-sidebar"
                            type="button"
                            className={`pill-btn ${activeTool === 'flow_stroke' ? 'active' : ''}`}
                            onClick={() =>
                              onSelectTool(
                                activeTool === 'flow_stroke' ? 'inspect' : 'flow_stroke'
                              )
                            }
                          >
                            <Wand2 size={11} />{' '}
                            {isUk ? 'Малювати потік' : 'Draw Flow Lines'}
                          </button>
                          {flowStrokesCount > 0 && (
                            <button
                              type="button"
                              className="pill-btn"
                              onClick={onClearFlowStrokes}
                            >
                              <RotateCcw size={10} /> {isUk ? 'Очистити' : 'Clear'} ({flowStrokesCount})
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            <div className="control-section">
              <div className="section-label">
                <span>{t.materialSection}</span>
              </div>
              <div className="option-stack">
                {(
                  ['glass', 'stained_glass', 'smalti', 'ceramic', 'stone'] as MaterialType[]
                ).map((matId) => {
                  const m = getMaterialMeta(matId, locale);
                  return (
                    <button
                      key={matId}
                      id={`btn-material-${matId}`}
                      type="button"
                      className={`option-card ${settings.material === matId ? 'active' : ''}`}
                      onClick={() =>
                        onUpdateSettings({
                          material: matId,
                          stockShape: MATERIAL_PHYSICS[matId].defaultStock,
                        })
                      }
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
                })}
              </div>
              <div className="hint-box">
                <strong>{t.buyingHintPrefix(matMeta.title.toLowerCase())}</strong>{' '}
                {matMeta.buyingHint}
              </div>
            </div>

            {settings.engineMode === 'classic_grid' && (
              <>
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
