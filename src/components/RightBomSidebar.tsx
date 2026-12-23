'use client';

import React from 'react';
import {
  EyeOff,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Scissors,
} from 'lucide-react';
import { getContrastTextColor } from '@/lib/colorScience';
import { getCopy } from '@/lib/i18n';
import { CURRENCY_SYMBOLS, getColorName } from '@/lib/palettes';
import {
  BudgetSettings,
  CurrencyCode,
  Locale,
  MosaicResult,
  MosaicSettings,
} from '@/lib/types';

interface RightBomSidebarProps {
  locale: Locale;
  result: MosaicResult | null;
  settings: MosaicSettings;
  onUpdateSettings: (patch: Partial<MosaicSettings>) => void;
  budget: BudgetSettings;
  onUpdateBudget: (patch: Partial<BudgetSettings>) => void;
  onResetBudgetDefaults: () => void;
  highlightColorId: string | null;
  onToggleHighlightColor: (colorId: string | null) => void;
  completedColors: Set<string>;
  onToggleCompletedColor: (colorId: string) => void;
  onSelectPaintColor: (colorId: string) => void;
  onExportCsv: () => void;
  onOpen1to1Print: () => void;
  onOpenPrintGuide: () => void;
}

export default function RightBomSidebar({
  locale,
  result,
  settings,
  onUpdateSettings,
  budget,
  onUpdateBudget,
  onResetBudgetDefaults,
  highlightColorId,
  onToggleHighlightColor,
  completedColors,
  onToggleCompletedColor,
  onSelectPaintColor,
  onExportCsv,
  onOpen1to1Print,
  onOpenPrintGuide,
}: RightBomSidebarProps) {
  const isUk = locale === 'uk';
  const copy = getCopy(locale);
  const t = copy.bom;
  const pcsUnit = copy.left.pcsUnit;
  const gUnit = copy.left.gUnit;

  const bom = result?.bom ?? [];
  const totalWithReserve = bom.reduce((acc, i) => acc + i.tilesWithReserve, 0);
  const totalPacks = bom.reduce((acc, i) => acc + i.packsNeeded, 0);

  const sym = CURRENCY_SYMBOLS[budget.currency];
  const estTotalCost =
    totalPacks * Math.max(0, budget.pricePerPack) +
    Math.max(0, budget.adhesiveGroutCost);

  return (
    <aside className="sidebar-right" aria-label={t.ariaLabel}>
      <div className="bom-header">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 8,
          }}
        >
          <h2 style={{ margin: 0 }}>{t.heading}</h2>
          {highlightColorId && (
            <button
              type="button"
              className="pill-btn"
              onClick={() => onToggleHighlightColor(null)}
              title={t.showAllTitle}
            >
              <EyeOff size={11} /> {t.showAllBtn}
            </button>
          )}
        </div>

        <div className="bom-summary-strip">
          <div className="bom-stat">
            <span>{t.statColors}</span>
            <strong>{bom.length}</strong>
          </div>
          <div className="bom-stat">
            <span>{t.statOrder(settings.reservePercent)}</span>
            <strong>
              {totalWithReserve} {pcsUnit}
            </strong>
          </div>
          <div className="bom-stat">
            <span>{t.statGrout}</span>
            <strong>
              ~{result ? result.analysis.groutWeightGrams : 0} {gUnit}
            </strong>
          </div>
        </div>

        {result?.engineMode === 'tessacut' && (
          <div className="tessacut-nip-summary">
            <Scissors size={12} />
            <span>
              {isUk
                ? `${result.cells.length} деталей (${result.subjectPiecesCount ?? 0} об'єкт + ${result.backgroundPiecesCount ?? 0} фон) · ${result.totalCutsCount ?? 0} різів`
                : `${result.cells.length} pieces (${result.subjectPiecesCount ?? 0} subj + ${result.backgroundPiecesCount ?? 0} bg) · ${result.totalCutsCount ?? 0} nips`}
            </span>
          </div>
        )}
      </div>

      {/* EU / Germany Online DIY Budget Estimator */}
      <div className="budget-strip">
        <div className="budget-top-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <strong style={{ fontSize: '11.5px' }}>{t.budgetTitle}</strong>
            <div className="lang-switcher" role="group">
              {(['EUR', 'USD', 'UAH'] as CurrencyCode[]).map((cur) => (
                <button
                  key={cur}
                  id={`btn-currency-${cur}`}
                  type="button"
                  className={`lang-btn ${budget.currency === cur ? 'active' : ''}`}
                  onClick={() => onUpdateBudget({ currency: cur })}
                >
                  {CURRENCY_SYMBOLS[cur]}
                </button>
              ))}
            </div>
          </div>

          <span id="budget-total-display" className="budget-total-val">
            {sym}
            {budget.currency === 'UAH'
              ? Math.round(estTotalCost)
              : estTotalCost.toFixed(2)}
          </span>
        </div>

        <div className="budget-inputs-row">
          <label htmlFor="input-pack-price">
            <span>
              {t.budgetPackPrice} ({sym})
            </span>
            <input
              id="input-pack-price"
              type="number"
              min={0}
              step={budget.currency === 'UAH' ? 5 : 0.1}
              value={budget.pricePerPack}
              onChange={(e) =>
                onUpdateBudget({
                  pricePerPack: Math.max(0, Number(e.target.value)),
                  customPriceLocked: true,
                })
              }
            />
          </label>
          <label htmlFor="input-glue-cost">
            <span>
              {t.budgetGlueGrout} ({sym})
            </span>
            <input
              id="input-glue-cost"
              type="number"
              min={0}
              step={budget.currency === 'UAH' ? 10 : 0.5}
              value={budget.adhesiveGroutCost}
              onChange={(e) =>
                onUpdateBudget({
                  adhesiveGroutCost: Math.max(0, Number(e.target.value)),
                  customPriceLocked: true,
                })
              }
            />
          </label>
          <button
            type="button"
            className="pill-btn"
            style={{ height: 27, padding: '0 7px' }}
            title={t.budgetResetDefaultTitle}
            onClick={onResetBudgetDefaults}
          >
            <RotateCcw size={12} />
          </button>
        </div>
        <div
          style={{
            fontSize: '10px',
            color: 'var(--ink-muted)',
            marginTop: 4,
            lineHeight: 1.35,
          }}
        >
          {t.budgetHintEu}
        </div>
      </div>

      <div className="bom-settings-bar">
        <label htmlFor="select-reserve">
          <span>{t.reserveLabel}</span>
          <select
            id="select-reserve"
            value={settings.reservePercent}
            onChange={(e) =>
              onUpdateSettings({ reservePercent: Number(e.target.value) })
            }
          >
            {t.reserveOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor="select-pack-size">
          <span>{t.packSizeLabel}</span>
          <select
            id="select-pack-size"
            value={settings.packSizeTiles}
            onChange={(e) =>
              onUpdateSettings({ packSizeTiles: Number(e.target.value) })
            }
          >
            {t.packSizeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor="select-sector-size" style={{ gridColumn: '1 / -1' }}>
          <span>{t.sectorSizeLabel}</span>
          <select
            id="select-sector-size"
            value={settings.sectorSizeTiles}
            onChange={(e) =>
              onUpdateSettings({ sectorSizeTiles: Number(e.target.value) })
            }
          >
            {t.sectorSizeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div
        style={{
          padding: '6px 14px',
          fontSize: '10.5px',
          color: 'var(--ink-secondary)',
          borderBottom: '1px solid var(--border-hairline)',
          background: 'var(--bg-panel)',
        }}
      >
        {t.highlightHintBefore}
        <b>{t.highlightHintBold}</b>
        {t.highlightHintAfter}
      </div>

      <div className="bom-list" role="list">
        {bom.map((item) => {
          const isHl = highlightColorId === item.color.id;
          const isDone = completedColors.has(item.color.id);
          const textColor = getContrastTextColor(item.color.rgb);
          const itemCost = item.packsNeeded * budget.pricePerPack;

          return (
            <div
              key={item.color.id}
              role="listitem"
              className={`bom-row ${isHl ? 'highlighted' : ''} ${isDone ? 'completed' : ''}`}
              onClick={() => {
                onSelectPaintColor(item.color.id);
                onToggleHighlightColor(isHl ? null : item.color.id);
              }}
            >
              <input
                type="checkbox"
                className="bom-check"
                checked={isDone}
                title={t.markDoneTitle}
                onClick={(e) => e.stopPropagation()}
                onChange={() => onToggleCompletedColor(item.color.id)}
              />

              <div
                className="bom-swatch"
                style={{
                  backgroundColor: item.color.hex,
                  color: textColor,
                }}
              >
                {item.color.code}
              </div>

              <div style={{ minWidth: 0 }}>
                <div className="bom-info-title">
                  {getColorName(item.color, locale)}
                </div>
                <div className="bom-info-sub">
                  {result?.engineMode === 'tessacut' && item.cutBreakdown ? (
                    <>
                      {item.cutBreakdown.whole} {isUk ? 'ціл.' : 'whole'}
                      {item.cutBreakdown.singleCut > 0
                        ? ` · ${item.cutBreakdown.singleCut}×1-${isUk ? 'різ' : 'nip'}`
                        : ''}
                      {item.cutBreakdown.multiCut > 0
                        ? ` · ${item.cutBreakdown.multiCut}×2+${isUk ? 'різ' : 'nip'}`
                        : ''}{' '}
                      • {item.areaCm2} cm² (~{item.weightGrams} {gUnit})
                    </>
                  ) : (
                    <>
                      {item.wholeTiles} {t.wholeShort}
                      {item.halfTriangles > 0
                        ? ` + ${item.halfTriangles}×${t.halfShort}`
                        : ''}
                      {item.quarterTiles > 0
                        ? ` + ${item.quarterTiles}×${t.quarterShort}`
                        : ''}{' '}
                      • {item.percentage}%
                    </>
                  )}
                </div>
              </div>

              <div className="bom-qty">
                <strong>
                  {item.tilesWithReserve} {pcsUnit}
                </strong>
                <span>
                  {item.packsNeeded} {t.packsShort} • {sym}
                  {budget.currency === 'UAH'
                    ? Math.round(itemCost)
                    : itemCost.toFixed(1)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          padding: '9px 12px',
          borderTop: '1px solid var(--border-hairline)',
          background: 'var(--bg-panel-subtle)',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 5,
        }}
      >
        <button
          id="btn-sidebar-csv"
          type="button"
          className="btn-secondary"
          style={{ justifyContent: 'center', padding: '6px 6px', fontSize: '11px' }}
          onClick={onExportCsv}
          title={t.exportCsvTitle(totalPacks)}
        >
          <FileSpreadsheet size={13} />
          <span>CSV</span>
        </button>
        <button
          id="btn-sidebar-1to1"
          type="button"
          className="btn-secondary"
          style={{ justifyContent: 'center', padding: '6px 6px', fontSize: '11px' }}
          onClick={onOpen1to1Print}
          title={copy.header.export1to1Title}
        >
          <Scissors size={13} />
          <span>{t.export1to1Btn}</span>
        </button>
        <button
          id="btn-sidebar-print"
          type="button"
          className="btn-primary"
          style={{ justifyContent: 'center', padding: '6px 6px', fontSize: '11px' }}
          onClick={onOpenPrintGuide}
        >
          <Printer size={13} />
          <span>{t.exportPrintBtn}</span>
        </button>
      </div>
    </aside>
  );
}
