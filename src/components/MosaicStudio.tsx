'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Brush,
  Columns2,
  Download,
  Eraser,
  Eye,
  FileCode2,
  FileSpreadsheet,
  FlipHorizontal2,
  FolderOpen,
  Grid,
  Grid2X2,
  MousePointer,
  PaintBucket,
  Pipette,
  Printer,
  Redo2,
  RotateCcw,
  Save,
  Scissors,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  findNearestColor,
  hexToRgb,
  rgbToLab,
} from '@/lib/colorScience';
import {
  loadPreferredLocale,
  loadStudioDraft,
  savePreferredLocale,
  saveStudioDraft,
} from '@/lib/draftStorage';
import {
  exportHighResPng,
  exportMosaicSvg,
  exportShoppingCsv,
  openActualSize1to1TiledPrint,
  openPrintableAssemblyGuide,
} from '@/lib/exporters';
import { DEFAULT_LOCALE, getCopy } from '@/lib/i18n';
import {
  getColorName,
  getReferenceBudgetDefaults,
  MATERIAL_CATALOGS,
  SAMPLE_ARTWORKS,
} from '@/lib/palettes';
import { renderMosaicToCanvas } from '@/lib/renderer';
import {
  BudgetSettings,
  EditorTool,
  FlowStroke,
  ImageAdjustments,
  Locale,
  MosaicCell,
  MosaicSettings,
  PaletteColor,
  ViewMode,
} from '@/lib/types';
import { useMosaicCompute } from '@/lib/useMosaicCompute';
import DistanceSimulator from './DistanceSimulator';
import LeftConfigSidebar from './LeftConfigSidebar';
import { NipInspectorCard } from './NipInspectorCard';
import RightBomSidebar from './RightBomSidebar';

const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  brightness: 0,
  contrast: 6,
  saturation: 10,
  warmth: 0,
  smoothing: 1,
  crop: { x: 0, y: 0, w: 1, h: 1 },
};

const DEFAULT_SETTINGS: MosaicSettings = {
  engineMode: 'tessacut',
  material: 'glass',
  stockShape: 'square_tile',
  cutSkill: 'craft',
  subjectFlow: 'contour_andamento',
  backgroundStyle: 'echo_waves',
  posterZones: 9,
  maskSensitivity: 26,
  flowDirectionDeg: 25,
  invertMask: false,
  technique: 'tessellatum_split',
  panelWidthCm: 35,
  tileSizeMm: 20,
  groutMm: 2.0,
  groutHex: '#3B3B3D',
  paletteMode: 'catalog',
  adaptiveColorCount: 16,
  ditherMode: 'soft',
  despeckleLevel: 1,
  minTilesPerColor: 4,
  splitSensitivity: 38,
  quarterDetailLevel: 1,
  mirrorForIndirect: false,
  reservePercent: 15,
  packSizeTiles: 100,
  sectorSizeTiles: 15,
};

const DEFAULT_BUDGET: BudgetSettings = {
  currency: 'EUR',
  ...getReferenceBudgetDefaults('glass', 100, 20, 'EUR'),
  customPriceLocked: false,
};

type OverrideMap = Map<string, Partial<MosaicCell>>;

export default function MosaicStudio() {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE);
  const copy = getCopy(locale);

  const [activeSampleId, setActiveSampleId] = useState<string>('lemons');
  const [imageSrc, setImageSrc] = useState<string>(SAMPLE_ARTWORKS[0].src);
  const [projectName, setProjectName] = useState<string>('mediterranean-lemons');

  const [settings, setSettings] = useState<MosaicSettings>(DEFAULT_SETTINGS);
  const [adjustments, setAdjustments] =
    useState<ImageAdjustments>(DEFAULT_ADJUSTMENTS);
  const [budget, setBudget] = useState<BudgetSettings>(DEFAULT_BUDGET);

  const [disabledColorIds, setDisabledColorIds] = useState<Set<string>>(
    () => new Set()
  );
  const [customColorsByScope, setCustomColorsByScope] = useState<
    Record<string, PaletteColor[]>
  >({});

  const [rawImageEl, setRawImageEl] = useState<HTMLImageElement | null>(null);
  const [draftHydrated, setDraftHydrated] = useState<boolean>(false);
  const [draftSavedTick, setDraftSavedTick] = useState<number>(0);

  // View & Editor states
  const [viewMode, setViewMode] = useState<ViewMode>('realistic');
  const [compareSplitPct, setCompareSplitPct] = useState<number>(50);
  const [manualZoomPitchPx, setManualZoomPitchPx] = useState<number | null>(
    null
  );
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 640,
    height: 520,
  });
  const [spacePressed, setSpacePressed] = useState<boolean>(false);
  const [isPanning, setIsPanning] = useState<boolean>(false);

  const [showSectorGrid, setShowSectorGrid] = useState<boolean>(false);
  const [showCodesOnBlueprint, setShowCodesOnBlueprint] = useState<boolean>(true);

  const [editorTool, setEditorTool] = useState<EditorTool>('inspect');
  const [selectedPaintColorId, setSelectedPaintColorId] = useState<
    string | null
  >(MATERIAL_CATALOGS.glass[7].id);
  const [highlightColorId, setHighlightColorId] = useState<string | null>(null);
  const [completedColors, setCompletedColors] = useState<Set<string>>(
    () => new Set()
  );
  const [hoveredCell, setHoveredCell] = useState<{
    row: number;
    col: number;
  } | null>(null);

  // TESSACUT v2 interactive flow strokes, subject/background mask overrides & Nip Inspector hover
  const [flowStrokes, setFlowStrokes] = useState<FlowStroke[]>([]);
  const [maskTogglePoints, setMaskTogglePoints] = useState<
    { xNorm: number; yNorm: number; forceSubject: boolean }[]
  >([]);
  const [hoveredPieceNumber, setHoveredPieceNumber] = useState<number | null>(
    null
  );
  const activeFlowDraftRef = useRef<FlowStroke | null>(null);

  // Undo / Redo stack for manual cell edits
  const [overridesHistory, setOverridesHistory] = useState<OverrideMap[]>([
    new Map(),
  ]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);
  const currentOverrides = overridesHistory[historyIndex];

  const isPaintingRef = useRef<boolean>(false);
  const panOriginRef = useRef<{
    clientX: number;
    clientY: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasStageRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const projectInputRef = useRef<HTMLInputElement | null>(null);

  // Hydrate persisted draft + preferred locale on initial mount (async callback)
  useEffect(() => {
    let active = true;
    const savedLoc = loadPreferredLocale();
    loadStudioDraft().then((draft) => {
      if (!active) return;
      if (draft) {
        const { meta, imageSrc: savedImg } = draft;
        setLocale(savedLoc ?? meta.locale ?? DEFAULT_LOCALE);
        setActiveSampleId(meta.activeSampleId ?? '');
        setProjectName(meta.projectName || 'mediterranean-lemons');
        if (savedImg) setImageSrc(savedImg);
        if (meta.settings)
          setSettings((prev) => ({ ...prev, ...meta.settings }));
        if (meta.adjustments)
          setAdjustments((prev) => ({ ...prev, ...meta.adjustments }));
        if (meta.budget) setBudget((prev) => ({ ...prev, ...meta.budget }));
        if (Array.isArray(meta.disabledColorIds)) {
          setDisabledColorIds(new Set(meta.disabledColorIds));
        }
        if (meta.customColorsByScope) {
          setCustomColorsByScope(meta.customColorsByScope);
        }
        if (Array.isArray(meta.overrides)) {
          setOverridesHistory([new Map(meta.overrides)]);
          setHistoryIndex(0);
        }
        if (Array.isArray(meta.completedColors)) {
          setCompletedColors(new Set(meta.completedColors));
        }
        if (Array.isArray(meta.flowStrokes)) {
          setFlowStrokes(meta.flowStrokes);
        }
        if (Array.isArray(meta.maskTogglePoints)) {
          setMaskTogglePoints(meta.maskTogglePoints);
        }
      } else if (savedLoc) {
        setLocale(savedLoc);
      }
      setDraftHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Sync <html lang>, document.title, and persist preferred locale
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = copy.meta.pageTitle;
    if (draftHydrated) {
      savePreferredLocale(locale);
    }
  }, [locale, copy.meta.pageTitle, draftHydrated]);

  // Debounced auto-save of draft to localStorage + IndexedDB
  useEffect(() => {
    if (!draftHydrated) return;
    const timer = window.setTimeout(() => {
      saveStudioDraft(
        {
          locale,
          activeSampleId,
          projectName,
          hasCustomImage: imageSrc.startsWith('data:'),
          settings,
          adjustments,
          budget,
          disabledColorIds: Array.from(disabledColorIds),
          customColorsByScope,
          overrides: Array.from(currentOverrides.entries()),
          completedColors: Array.from(completedColors),
          flowStrokes,
          maskTogglePoints,
        },
        imageSrc
      ).then(() => {
        setDraftSavedTick(Date.now());
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [
    draftHydrated,
    locale,
    activeSampleId,
    projectName,
    imageSrc,
    settings,
    adjustments,
    budget,
    disabledColorIds,
    customColorsByScope,
    currentOverrides,
    completedColors,
    flowStrokes,
    maskTogglePoints,
  ]);

  // Spacebar listener for Figma-style Space+Drag canvas panning
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
        setIsPanning(false);
        panOriginRef.current = null;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Measure workbench canvas stage via ResizeObserver
  useEffect(() => {
    const el = canvasStageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.round(entry.contentRect.width);
      const h = Math.round(entry.contentRect.height);
      if (w > 0 && h > 0) {
        setStageSize((prev) =>
          prev.width === w && prev.height === h ? prev : { width: w, height: h }
        );
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewMode]);

  const updateSettings = useCallback((patch: Partial<MosaicSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      // Auto-sync EU/DE reference pack price if user hasn't locked a custom store price
      if (
        patch.material !== undefined ||
        patch.packSizeTiles !== undefined ||
        patch.tileSizeMm !== undefined
      ) {
        setBudget((b) => {
          if (b.customPriceLocked) return b;
          const defs = getReferenceBudgetDefaults(
            next.material,
            next.packSizeTiles,
            next.tileSizeMm,
            b.currency
          );
          return { ...b, ...defs };
        });
      }
      return next;
    });
  }, []);

  const updateBudget = useCallback(
    (patch: Partial<BudgetSettings>) => {
      setBudget((prev) => {
        const next = { ...prev, ...patch };
        if (patch.currency && patch.currency !== prev.currency && !prev.customPriceLocked) {
          const defs = getReferenceBudgetDefaults(
            settings.material,
            settings.packSizeTiles,
            settings.tileSizeMm,
            patch.currency
          );
          return { ...next, ...defs };
        }
        return next;
      });
    },
    [settings.material, settings.packSizeTiles, settings.tileSizeMm]
  );

  const resetBudgetDefaults = useCallback(() => {
    setBudget((prev) => ({
      currency: prev.currency,
      ...getReferenceBudgetDefaults(
        settings.material,
        settings.packSizeTiles,
        settings.tileSizeMm,
        prev.currency
      ),
      customPriceLocked: false,
    }));
  }, [settings.material, settings.packSizeTiles, settings.tileSizeMm]);

  const updateAdjustments = useCallback((patch: Partial<ImageAdjustments>) => {
    setAdjustments((prev) => ({ ...prev, ...patch }));
  }, []);

  const clearManualEdits = useCallback(() => {
    setOverridesHistory([new Map()]);
    setHistoryIndex(0);
  }, []);

  // Load image element whenever imageSrc changes
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    if (imageSrc.startsWith('http://') || imageSrc.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (!cancelled) {
        setRawImageEl(img);
      }
    };
    img.src = imageSrc;
    return () => {
      cancelled = true;
    };
  }, [imageSrc]);

  // Derive cropped & scaled buffer via useMemo (including mirrored preview URL when indirect mirror is enabled)
  const croppedBuffer = useMemo(() => {
    if (!rawImageEl || typeof document === 'undefined') return null;
    const natW = rawImageEl.naturalWidth || rawImageEl.width;
    const natH = rawImageEl.naturalHeight || rawImageEl.height;
    if (!natW || !natH) return null;

    const sx = Math.round(adjustments.crop.x * natW);
    const sy = Math.round(adjustments.crop.y * natH);
    const sw = Math.max(16, Math.round(adjustments.crop.w * natW));
    const sh = Math.max(16, Math.round(adjustments.crop.h * natH));

    const maxWorkDim = 440;
    const scale = Math.min(1, maxWorkDim / Math.max(sw, sh));
    const workW = Math.max(16, Math.round(sw * scale));
    const workH = Math.max(16, Math.round(sh * scale));

    const off = document.createElement('canvas');
    off.width = workW;
    off.height = workH;
    const ctx = off.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(rawImageEl, sx, sy, sw, sh, 0, 0, workW, workH);
    const imgData = ctx.getImageData(0, 0, workW, workH);

    // Build preview URL matching mirror orientation for 1:1 Compare overlay
    let previewUrl = '';
    if (settings.mirrorForIndirect) {
      const mOff = document.createElement('canvas');
      mOff.width = workW;
      mOff.height = workH;
      const mCtx = mOff.getContext('2d');
      if (mCtx) {
        mCtx.translate(workW, 0);
        mCtx.scale(-1, 1);
        mCtx.drawImage(off, 0, 0);
        previewUrl = mOff.toDataURL('image/jpeg', 0.92);
      }
    } else {
      previewUrl = off.toDataURL('image/jpeg', 0.92);
    }

    return {
      data: imgData.data,
      width: workW,
      height: workH,
      previewUrl,
    };
  }, [rawImageEl, adjustments.crop, settings.mirrorForIndirect]);

  const paletteScope =
    settings.paletteMode === 'adaptive' ? 'adaptive' : settings.material;
  const currentCustomColors = useMemo(
    () => customColorsByScope[paletteScope] ?? [],
    [customColorsByScope, paletteScope]
  );

  // Offload bilateral filtering + posterizer + andamento flow engine to background Web Worker
  const { mosaicResult, activePalette, isComputing } = useMosaicCompute({
    croppedBuffer,
    adjustments,
    settings,
    disabledColorIds,
    customColors: currentCustomColors,
    overrides: currentOverrides,
    flowStrokes,
    maskTogglePoints,
    locale,
  });

  const activePaintColor = useMemo(() => {
    if (activePalette.length === 0) return null;
    return (
      activePalette.find((p) => p.id === selectedPaintColorId) ??
      activePalette.find((p) => p.enabled) ??
      activePalette[0]
    );
  }, [activePalette, selectedPaintColorId]);
  const activePaintColorId = activePaintColor?.id ?? null;

  // Auto-Fit zoom pitch
  const autoPitchPx = useMemo(() => {
    if (!mosaicResult) return 15;
    const rulerOffset = viewMode === 'blueprint' ? 24 : 0;
    const availW = Math.max(200, stageSize.width - 44 - rulerOffset);
    const availH = Math.max(200, stageSize.height - 44 - rulerOffset);
    const fit = Math.floor(
      Math.min(availW / mosaicResult.cols, availH / mosaicResult.rows)
    );
    const clampedFit = Math.max(5, Math.min(34, fit));
    return viewMode === 'blueprint' ? Math.max(18, clampedFit) : clampedFit;
  }, [mosaicResult, stageSize.width, stageSize.height, viewMode]);

  const zoomPitchPx = manualZoomPitchPx ?? autoPitchPx;
  const zoomPitchRef = useRef<number>(zoomPitchPx);
  useEffect(() => {
    zoomPitchRef.current = zoomPitchPx;
  }, [zoomPitchPx]);

  // Ctrl + Wheel / Pinch cursor-centered smooth zoom on canvas stage
  useEffect(() => {
    const stage = canvasStageRef.current;
    if (!stage) return;
    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const oldPitch = zoomPitchRef.current;
      const factor = e.deltaY < 0 ? 1.15 : 0.87;
      const nextPitch = Math.max(
        4,
        Math.min(54, Math.round(oldPitch * factor + (e.deltaY < 0 ? 0.6 : -0.4)))
      );
      if (nextPitch === oldPitch) return;

      const rect = stage.getBoundingClientRect();
      const offsetX = e.clientX - rect.left + stage.scrollLeft;
      const offsetY = e.clientY - rect.top + stage.scrollTop;
      const ratio = nextPitch / oldPitch;

      setManualZoomPitchPx(nextPitch);
      requestAnimationFrame(() => {
        stage.scrollLeft = offsetX * ratio - (e.clientX - rect.left);
        stage.scrollTop = offsetY * ratio - (e.clientY - rect.top);
      });
    };
    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, [viewMode]);

  // Render Canvas whenever mosaicResult or view options change
  useEffect(() => {
    if (!mosaicResult || viewMode === 'distance') return;
    const canvas = mainCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderMosaicToCanvas(ctx, mosaicResult, settings, zoomPitchPx, {
      viewMode: viewMode === 'compare' ? 'realistic' : viewMode,
      highlightColorId,
      showSectorGrid,
      showCodesOnBlueprint,
      hoveredCell,
      hoveredPieceNumber,
      showMaskOverlay: editorTool === 'mask_toggle',
      flowStrokes,
    });
  }, [
    mosaicResult,
    settings,
    zoomPitchPx,
    viewMode,
    highlightColorId,
    showSectorGrid,
    showCodesOnBlueprint,
    hoveredCell,
    hoveredPieceNumber,
    editorTool,
    flowStrokes,
  ]);

  const handleApplyAspectCrop = useCallback(
    (targetRatio: number | null) => {
      if (!rawImageEl || targetRatio === null) {
        updateAdjustments({ crop: { x: 0, y: 0, w: 1, h: 1 } });
        return;
      }
      const natW = rawImageEl.naturalWidth || 1;
      const natH = rawImageEl.naturalHeight || 1;
      const imgRatio = natW / natH;

      let w = 1;
      let h = 1;
      if (imgRatio > targetRatio) {
        w = targetRatio / imgRatio;
        h = 1;
      } else {
        w = 1;
        h = imgRatio / targetRatio;
      }
      updateAdjustments({
        crop: {
          x: (1 - w) / 2,
          y: (1 - h) / 2,
          w,
          h,
        },
      });
    },
    [rawImageEl, updateAdjustments]
  );

  const handleToggleColor = useCallback(
    (colorId: string) => {
      setDisabledColorIds((prev) => {
        const next = new Set(prev);
        if (next.has(colorId)) {
          next.delete(colorId);
          return next;
        }
        const enabledNow = activePalette.filter((c) => !prev.has(c.id)).length;
        if (enabledNow <= 2) return prev;
        next.add(colorId);
        return next;
      });
    },
    [activePalette]
  );

  const handleEnableAllColors = useCallback(() => {
    setDisabledColorIds((prev) => {
      const next = new Set(prev);
      for (const c of activePalette) {
        next.delete(c.id);
      }
      return next;
    });
  }, [activePalette]);

  const handleAddCustomColor = useCallback(
    (hex: string, name: string) => {
      const rgb = hexToRgb(hex);
      const lab = rgbToLab(rgb[0], rgb[1], rgb[2]);
      const newColor: PaletteColor = {
        id: `custom-${paletteScope}-${Date.now()}`,
        code: `U${String(activePalette.length + 1).padStart(2, '0')}`,
        name,
        hex: hex.toUpperCase(),
        rgb,
        lab,
        enabled: true,
        isCustom: true,
      };
      setCustomColorsByScope((prev) => ({
        ...prev,
        [paletteScope]: [...(prev[paletteScope] ?? []), newColor],
      }));
      setSelectedPaintColorId(newColor.id);
    },
    [activePalette.length, paletteScope]
  );

  const handleSnapAdaptiveToCatalog = useCallback(() => {
    const catalog = MATERIAL_CATALOGS[settings.material];
    const matchedIds = new Set<string>();
    for (const ad of activePalette) {
      if (!ad.enabled) continue;
      const nearest = findNearestColor(ad.lab, catalog);
      matchedIds.add(nearest.id);
    }
    if (matchedIds.size >= 2) {
      setDisabledColorIds((prev) => {
        const next = new Set(prev);
        for (const catColor of catalog) {
          if (matchedIds.has(catColor.id)) next.delete(catColor.id);
          else next.add(catColor.id);
        }
        return next;
      });
      updateSettings({ paletteMode: 'catalog' });
    }
  }, [activePalette, settings.material, updateSettings]);

  const pushOverrideChange = useCallback(
    (mutator: (next: OverrideMap) => void) => {
      setOverridesHistory((prev) => {
        const base = prev[historyIndex] ?? new Map();
        const cloned: OverrideMap = new Map(base);
        mutator(cloned);
        const sliced = prev.slice(0, historyIndex + 1);
        sliced.push(cloned);
        return sliced.slice(-40);
      });
      setHistoryIndex((idx) => Math.min(39, idx + 1));
    },
    [historyIndex]
  );

  const getGridPointFromPointer = useCallback(
    (clientX: number, clientY: number): { gx: number; gy: number; xNorm: number; yNorm: number } | null => {
      if (!mosaicResult || !mainCanvasRef.current) return null;
      const rect = mainCanvasRef.current.getBoundingClientRect();
      const scaleX = mainCanvasRef.current.width / rect.width;
      const scaleY = mainCanvasRef.current.height / rect.height;
      const rulerOffset = viewMode === 'blueprint' ? 24 : 0;
      const x = (clientX - rect.left) * scaleX - rulerOffset;
      const y = (clientY - rect.top) * scaleY - rulerOffset;
      const gx = x / zoomPitchPx;
      const gy = y / zoomPitchPx;
      if (gx < 0 || gy < 0 || gx >= mosaicResult.cols || gy >= mosaicResult.rows) {
        return null;
      }
      const rawXNorm = gx / mosaicResult.cols;
      return {
        gx,
        gy,
        xNorm: settings.mirrorForIndirect ? 1 - rawXNorm : rawXNorm,
        yNorm: gy / mosaicResult.rows,
      };
    },
    [mosaicResult, viewMode, zoomPitchPx, settings.mirrorForIndirect]
  );

  const findTessacutPieceAtGrid = useCallback(
    (gx: number, gy: number): MosaicCell | null => {
      if (!mosaicResult || mosaicResult.engineMode !== 'tessacut') return null;
      let best: MosaicCell | null = null;
      let bestDistSq = 1.6 * 1.6;
      for (let i = 0; i < mosaicResult.cells.length; i++) {
        const cell = mosaicResult.cells[i];
        if (!cell.centerGrid) continue;
        const dx = cell.centerGrid[0] - gx;
        const dy = cell.centerGrid[1] - gy;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          best = cell;
        }
      }
      return best;
    },
    [mosaicResult]
  );

  // Accurate cell / Voronoi shard / contour-chain hit-testing for mouse & touch pointer events
  const getCellCoordsFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      if (!mosaicResult || !mainCanvasRef.current) return null;
      const rect = mainCanvasRef.current.getBoundingClientRect();
      const scaleX = mainCanvasRef.current.width / rect.width;
      const scaleY = mainCanvasRef.current.height / rect.height;

      const rulerOffset = viewMode === 'blueprint' ? 24 : 0;
      const x = (clientX - rect.left) * scaleX - rulerOffset;
      const y = (clientY - rect.top) * scaleY - rulerOffset;

      const gx = x / zoomPitchPx;
      const gy = y / zoomPitchPx;
      if (gx < 0 || gy < 0 || gx >= mosaicResult.cols || gy >= mosaicResult.rows) {
        return null;
      }

      const approxRow = Math.floor(gy);
      const approxCol = Math.floor(gx);

      // Nearest-seed lookup in 3x3 neighborhood for irregular Voronoi shards & contour chains
      if (
        settings.technique === 'palladianum' ||
        settings.technique === 'vermiculatum'
      ) {
        let bestR = approxRow;
        let bestC = approxCol;
        let bestDist = Infinity;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = approxRow + dr;
            const nc = approxCol + dc;
            if (
              nr < 0 ||
              nr >= mosaicResult.rows ||
              nc < 0 ||
              nc >= mosaicResult.cols
            ) {
              continue;
            }
            const cand = mosaicResult.cells[nr * mosaicResult.cols + nc];
            const cg = cand?.centerGrid ?? [nc + 0.5, nr + 0.5];
            const d = (cg[0] - gx) ** 2 + (cg[1] - gy) ** 2;
            if (d < bestDist) {
              bestDist = d;
              bestR = nr;
              bestC = nc;
            }
          }
        }
        return { row: bestR, col: bestC };
      }

      const isRegOdd =
        settings.technique === 'regulatum' && approxRow % 2 === 1;
      if (isRegOdd && x >= 0 && x < zoomPitchPx * 0.5) {
        return { row: approxRow, col: 0 };
      }
      const shift = isRegOdd ? zoomPitchPx * 0.5 : 0;
      const col = Math.floor((x - shift) / zoomPitchPx);
      if (col < 0 || col >= mosaicResult.cols) return null;

      return { row: approxRow, col };
    },
    [mosaicResult, viewMode, zoomPitchPx, settings.technique]
  );

  const applyToolAtCell = useCallback(
    (row: number, col: number, isDrag = false) => {
      if (!mosaicResult) return;
      const cell = mosaicResult.cells[row * mosaicResult.cols + col];
      if (!cell) return;

      if (editorTool === 'inspect') return;

      if (editorTool === 'eyedropper') {
        setSelectedPaintColorId(cell.colorId);
        setEditorTool('brush');
        return;
      }

      if (editorTool === 'brush' && activePaintColorId) {
        if (
          cell.colorId === activePaintColorId &&
          !cell.isSplit &&
          !cell.isQuarter
        ) {
          return;
        }
        pushOverrideChange((map) => {
          map.set(`${row}:${col}`, {
            colorId: activePaintColorId,
            isSplit: false,
            colorId2: undefined,
            isQuarter: false,
            quarterColorIds: undefined,
          });
        });
        return;
      }

      if (editorTool === 'quarter_toggle') {
        if (
          settings.technique === 'palladianum' ||
          settings.technique === 'vermiculatum'
        ) {
          return;
        }
        // On drag, only subdivide whole/split cells into 1/4 detail; on single click, toggle 1/4 on/off
        if (isDrag && cell.isQuarter) return;
        pushOverrideChange((map) => {
          map.set(`${row}:${col}`, {
            colorId: cell.colorId,
            isQuarter: isDrag ? true : !cell.isQuarter,
            isSplit: false,
          });
        });
        return;
      }

      if (editorTool === 'restore') {
        const key = `${row}:${col}`;
        if (!currentOverrides.has(key)) return;
        pushOverrideChange((map) => {
          map.delete(key);
        });
        return;
      }

      if (!isDrag && editorTool === 'split_toggle' && activePaintColorId) {
        if (settings.technique === 'palladianum') return;
        pushOverrideChange((map) => {
          const key = `${row}:${col}`;
          if (!cell.isSplit) {
            const secondColor =
              activePaintColorId !== cell.colorId
                ? activePaintColorId
                : activePalette.find((p) => p.id !== cell.colorId)?.id ??
                  cell.colorId;
            map.set(key, {
              colorId: cell.colorId,
              isSplit: true,
              splitDir: 'bl-tr',
              colorId2: secondColor,
              isQuarter: false,
            });
          } else if (cell.splitDir === 'bl-tr') {
            map.set(key, {
              colorId: cell.colorId,
              isSplit: true,
              splitDir: 'tl-br',
              colorId2: cell.colorId2,
              isQuarter: false,
            });
          } else {
            map.set(key, {
              colorId: cell.colorId,
              isSplit: false,
              colorId2: undefined,
              isQuarter: false,
            });
          }
        });
        return;
      }

      if (!isDrag && editorTool === 'bucket' && activePaintColorId) {
        const targetColor = cell.colorId;
        if (targetColor === activePaintColorId) return;

        const visited = new Set<number>();
        const queue: [number, number][] = [[row, col]];
        const toPaint: [number, number][] = [];

        while (queue.length > 0 && toPaint.length < 2500) {
          const [cr, cc] = queue.shift()!;
          const idx = cr * mosaicResult.cols + cc;
          if (visited.has(idx)) continue;
          visited.add(idx);

          const cCell = mosaicResult.cells[idx];
          if (!cCell || cCell.colorId !== targetColor) continue;
          toPaint.push([cr, cc]);

          if (cr > 0) queue.push([cr - 1, cc]);
          if (cr < mosaicResult.rows - 1) queue.push([cr + 1, cc]);
          if (cc > 0) queue.push([cr, cc - 1]);
          if (cc < mosaicResult.cols - 1) queue.push([cr, cc + 1]);
        }

        if (toPaint.length > 0) {
          pushOverrideChange((map) => {
            for (const [pr, pc] of toPaint) {
              map.set(`${pr}:${pc}`, {
                colorId: activePaintColorId,
                isSplit: false,
                colorId2: undefined,
                isQuarter: false,
              });
            }
          });
        }
      }
    },
    [
      mosaicResult,
      editorTool,
      activePaintColorId,
      activePalette,
      currentOverrides,
      pushOverrideChange,
      settings.technique,
    ]
  );

  const handleFileUpload = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setActiveSampleId('');
        setImageSrc(reader.result);
        setProjectName(
          file.name.replace(/\.[^.]+$/, '').toLowerCase() || 'my-mosaic'
        );
        clearManualEdits();
        setCompletedColors(new Set());
        setAdjustments(DEFAULT_ADJUSTMENTS);
        setManualZoomPitchPx(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProjectJson = () => {
    const payload = {
      version: 3,
      locale,
      projectName,
      imageSrc,
      settings,
      adjustments,
      budget,
      disabledColorIds: Array.from(disabledColorIds),
      customColorsByScope,
      overrides: Array.from(currentOverrides.entries()),
      completedColors: Array.from(completedColors),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName}.mosaic.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleLoadProjectJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed.locale === 'en' || parsed.locale === 'uk') {
          setLocale(parsed.locale);
        }
        if (parsed.imageSrc) setImageSrc(parsed.imageSrc);
        if (parsed.projectName) setProjectName(parsed.projectName);
        if (parsed.settings) setSettings((s) => ({ ...s, ...parsed.settings }));
        if (parsed.adjustments)
          setAdjustments((a) => ({ ...a, ...parsed.adjustments }));
        if (parsed.budget) setBudget((b) => ({ ...b, ...parsed.budget }));
        if (Array.isArray(parsed.disabledColorIds)) {
          setDisabledColorIds(new Set(parsed.disabledColorIds));
        }
        if (
          parsed.customColorsByScope &&
          typeof parsed.customColorsByScope === 'object'
        ) {
          setCustomColorsByScope(parsed.customColorsByScope);
        }
        if (Array.isArray(parsed.overrides)) {
          setOverridesHistory([new Map(parsed.overrides)]);
          setHistoryIndex(0);
        }
        if (Array.isArray(parsed.completedColors)) {
          setCompletedColors(new Set(parsed.completedColors));
        }
        setActiveSampleId('');
        setManualZoomPitchPx(null);
      } catch {
        alert(copy.workbench.invalidProjectAlert);
      }
    };
    reader.readAsText(file);
  };

  const handleRunAiStylizePreset = async (): Promise<string> => {
    updateAdjustments({
      smoothing: 3,
      contrast: 15,
      saturation: 14,
    });
    updateSettings({
      despeckleLevel: 2,
      ditherMode: 'soft',
      technique: 'tessellatum_split',
      quarterDetailLevel: 1,
    });
    try {
      const res = await fetch('/api/ai-prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'roman_simplification', locale }),
      });
      const data = await res.json();
      return data.message || copy.left.aiFallbackMsg;
    } catch {
      return copy.left.aiFallbackMsg;
    }
  };

  const hoveredCellDetails = useMemo(() => {
    if (!hoveredCell || !mosaicResult) return null;
    const cell =
      mosaicResult.cells[hoveredCell.row * mosaicResult.cols + hoveredCell.col];
    if (!cell) return null;
    const c1 = activePalette.find((p) => p.id === cell.colorId);
    const c2 =
      cell.isSplit && cell.colorId2
        ? activePalette.find((p) => p.id === cell.colorId2)
        : null;
    const sec = Math.max(5, settings.sectorSizeTiles);
    const secLetter = String.fromCharCode(
      65 + (Math.floor(hoveredCell.row / sec) % 26)
    );
    const secNum = Math.floor(hoveredCell.col / sec) + 1;

    let label = `${c1?.code ?? ''} ${c1 ? getColorName(c1, locale) : ''}`;
    if (cell.isQuarter && cell.quarterColorIds) {
      const qCodes = cell.quarterColorIds
        .map((id) => activePalette.find((p) => p.id === id)?.code ?? '')
        .join('·');
      label = `[${qCodes}] ${copy.workbench.statusQuarterSuffix}`;
    } else if (c2) {
      label = `${c1?.code} / ${c2.code} ${copy.workbench.statusSplitSuffix}`;
    }

    return {
      row: hoveredCell.row + 1,
      col: hoveredCell.col + 1,
      sector: `${secLetter}${secNum}`,
      label,
    };
  }, [
    hoveredCell,
    mosaicResult,
    activePalette,
    settings.sectorSizeTiles,
    copy.workbench.statusSplitSuffix,
    copy.workbench.statusQuarterSuffix,
    locale,
  ]);

  return (
    <div
      className="studio-shell"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const file = e.dataTransfer.files?.[0];
        if (file) handleFileUpload(file);
      }}
    >
      {/* Top Studio Header */}
      <header className="studio-header">
        <div className="brand-group">
          <div className="brand-emblem" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="brand-title-wrap">
            <h1>TESSACUT</h1>
            <span className="brand-subtitle">
              {locale === 'uk' ? 'Мозаїка за номерами під різ' : 'Cut-by-Numbers Mosaic Studio'}
            </span>
          </div>
          {(isComputing || draftSavedTick > 0) && (
            <span className="draft-pill">
              {isComputing ? copy.header.computing : copy.header.draftSaved}
            </span>
          )}
        </div>

        {/* Image Upload & Sample Artworks */}
        <div className="source-bar">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileUpload(f);
            }}
          />
          <button
            id="btn-upload-photo"
            type="button"
            className="btn-upload"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={13} />
            <span>{copy.header.uploadPhoto}</span>
          </button>

          {SAMPLE_ARTWORKS.map((sample) => (
            <button
              key={sample.id}
              id={`btn-sample-${sample.id}`}
              type="button"
              className={`sample-chip ${activeSampleId === sample.id ? 'active' : ''}`}
              onClick={() => {
                setActiveSampleId(sample.id);
                setImageSrc(sample.src);
                setProjectName(sample.id);
                clearManualEdits();
                setCompletedColors(new Set());
                setAdjustments(DEFAULT_ADJUSTMENTS);
                setManualZoomPitchPx(null);
                updateSettings({
                  material: sample.recommendedMaterial,
                  tileSizeMm: sample.recommendedTileMm,
                  panelWidthCm: sample.recommendedWidthCm,
                });
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={sample.src}
                alt={locale === 'uk' ? sample.titleUk : sample.title}
                className="sample-thumb"
              />
              <span>
                {locale === 'uk' ? sample.shortLabelUk : sample.shortLabel}
              </span>
            </button>
          ))}
        </div>

        {/* View Mode Switcher */}
        <div
          className="view-switcher"
          role="tablist"
          aria-label={copy.header.viewModeAriaLabel}
        >
          <button
            id="view-btn-realistic"
            type="button"
            className={`view-tab ${viewMode === 'realistic' ? 'active' : ''}`}
            onClick={() => {
              setViewMode('realistic');
              setManualZoomPitchPx(null);
            }}
          >
            <span>{copy.header.viewMosaic}</span>
          </button>
          <button
            id="view-btn-blueprint"
            type="button"
            className={`view-tab ${viewMode === 'blueprint' ? 'active' : ''}`}
            onClick={() => {
              setViewMode('blueprint');
              setManualZoomPitchPx(null);
            }}
          >
            <Grid size={13} />
            <span>{copy.header.viewBlueprint}</span>
          </button>
          <button
            id="view-btn-compare"
            type="button"
            className={`view-tab ${viewMode === 'compare' ? 'active' : ''}`}
            onClick={() => {
              setViewMode('compare');
              setManualZoomPitchPx(null);
            }}
          >
            <Columns2 size={13} />
            <span>{copy.header.viewCompare}</span>
          </button>
          <button
            id="view-btn-distance"
            type="button"
            className={`view-tab ${viewMode === 'distance' ? 'active' : ''}`}
            onClick={() => setViewMode('distance')}
          >
            <Eye size={13} />
            <span>{copy.header.viewDistance}</span>
          </button>
        </div>

        {/* Language Toggle & Exports */}
        <div className="export-group">
          <div
            className="lang-switcher"
            role="group"
            aria-label={copy.header.langAriaLabel}
          >
            <button
              id="lang-btn-en"
              type="button"
              className={`lang-btn ${locale === 'en' ? 'active' : ''}`}
              onClick={() => setLocale('en')}
            >
              EN
            </button>
            <button
              id="lang-btn-uk"
              type="button"
              className={`lang-btn ${locale === 'uk' ? 'active' : ''}`}
              onClick={() => setLocale('uk')}
            >
              UA
            </button>
          </div>

          <input
            ref={projectInputRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleLoadProjectJson(f);
            }}
          />
          <button
            id="btn-save-project"
            type="button"
            className="btn-secondary"
            title={copy.header.saveProjectTitle}
            onClick={handleSaveProjectJson}
          >
            <Save size={13} />
          </button>
          <button
            id="btn-load-project"
            type="button"
            className="btn-secondary"
            title={copy.header.loadProjectTitle}
            onClick={() => projectInputRef.current?.click()}
          >
            <FolderOpen size={13} />
          </button>
          <button
            id="btn-export-png"
            type="button"
            className="btn-secondary"
            title={copy.header.exportPngTitle}
            onClick={() =>
              mosaicResult &&
              exportHighResPng(mosaicResult, settings, projectName)
            }
          >
            <Download size={13} />
            <span>PNG</span>
          </button>
          <button
            id="btn-export-svg"
            type="button"
            className="btn-secondary"
            title={copy.header.exportSvgTitle}
            onClick={() =>
              mosaicResult &&
              exportMosaicSvg(mosaicResult, settings, projectName)
            }
          >
            <FileCode2 size={13} />
            <span>SVG 1:1</span>
          </button>
          <button
            id="btn-export-csv"
            type="button"
            className="btn-secondary"
            title={copy.header.exportCsvTitle}
            onClick={() =>
              mosaicResult &&
              exportShoppingCsv(
                mosaicResult,
                settings,
                projectName,
                locale,
                budget
              )
            }
          >
            <FileSpreadsheet size={13} />
            <span>{copy.header.exportCsvLabel}</span>
          </button>
          <button
            id="btn-export-1to1"
            type="button"
            className="btn-secondary"
            title={copy.header.export1to1Title}
            onClick={() =>
              mosaicResult &&
              openActualSize1to1TiledPrint(mosaicResult, settings, locale)
            }
          >
            <Scissors size={13} />
            <span>{copy.header.export1to1Label}</span>
          </button>
          <button
            id="btn-export-print"
            type="button"
            className="btn-primary"
            title={copy.header.exportPrintTitle}
            onClick={() =>
              mosaicResult &&
              openPrintableAssemblyGuide(
                mosaicResult,
                settings,
                locale,
                budget
              )
            }
          >
            <Printer size={13} />
            <span>{copy.header.exportPrintLabel}</span>
          </button>
        </div>
      </header>

      {/* Main 3-Column Body */}
      <div className="studio-body">
        <LeftConfigSidebar
          locale={locale}
          settings={settings}
          onUpdateSettings={updateSettings}
          adjustments={adjustments}
          onUpdateAdjustments={updateAdjustments}
          onResetAdjustments={() => setAdjustments(DEFAULT_ADJUSTMENTS)}
          onApplyAspectCrop={handleApplyAspectCrop}
          palette={activePalette}
          onToggleColor={handleToggleColor}
          onEnableAllColors={handleEnableAllColors}
          onAddCustomColor={handleAddCustomColor}
          onSnapAdaptiveToCatalog={handleSnapAdaptiveToCatalog}
          activePaintColorId={activePaintColorId}
          onSelectPaintColor={(id) => {
            setSelectedPaintColorId(id);
            if (editorTool === 'inspect') setEditorTool('brush');
          }}
          analysis={mosaicResult?.analysis ?? null}
          onOpenDistanceSimulator={() => setViewMode('distance')}
          onRunAiStylizePreset={handleRunAiStylizePreset}
          activeTool={editorTool}
          onSelectTool={setEditorTool}
          flowStrokesCount={flowStrokes.length}
          onClearFlowStrokes={() => setFlowStrokes([])}
          maskToggleCount={maskTogglePoints.length}
          onResetMaskToggles={() => setMaskTogglePoints([])}
        />

        {/* Center Workbench */}
        <main className="workbench">
          {viewMode !== 'distance' && (
            <div className="workbench-toolbar">
              <div
                className="tool-cluster"
                role="toolbar"
                aria-label={copy.workbench.toolbarAriaLabel}
              >
                <button
                  id="tool-inspect"
                  type="button"
                  className={`tool-btn ${editorTool === 'inspect' ? 'active' : ''}`}
                  onClick={() => setEditorTool('inspect')}
                  title={copy.workbench.toolInspectTitle}
                >
                  <MousePointer size={13} />
                  <span>{copy.workbench.toolInspect}</span>
                </button>
                <button
                  id="tool-brush"
                  type="button"
                  className={`tool-btn ${editorTool === 'brush' ? 'active' : ''}`}
                  onClick={() => setEditorTool('brush')}
                  title={copy.workbench.toolBrushTitle}
                >
                  <Brush size={13} />
                  <span>{copy.workbench.toolBrush}</span>
                </button>
                <button
                  id="tool-split"
                  type="button"
                  disabled={settings.technique === 'palladianum'}
                  className={`tool-btn ${editorTool === 'split_toggle' ? 'active' : ''}`}
                  onClick={() => setEditorTool('split_toggle')}
                  title={copy.workbench.toolSplitTitle}
                >
                  <Scissors size={13} />
                  <span>{copy.workbench.toolSplit}</span>
                </button>
                <button
                  id="tool-quarter"
                  type="button"
                  disabled={
                    settings.technique === 'palladianum' ||
                    settings.technique === 'vermiculatum'
                  }
                  className={`tool-btn ${editorTool === 'quarter_toggle' ? 'active' : ''}`}
                  onClick={() => setEditorTool('quarter_toggle')}
                  title={copy.workbench.toolQuarterTitle}
                >
                  <Grid2X2 size={13} />
                  <span>{copy.workbench.toolQuarter}</span>
                </button>
                <button
                  id="tool-bucket"
                  type="button"
                  className={`tool-btn ${editorTool === 'bucket' ? 'active' : ''}`}
                  onClick={() => setEditorTool('bucket')}
                  title={copy.workbench.toolBucketTitle}
                >
                  <PaintBucket size={13} />
                  <span>{copy.workbench.toolBucket}</span>
                </button>
                <button
                  id="tool-eyedropper"
                  type="button"
                  className={`tool-btn ${editorTool === 'eyedropper' ? 'active' : ''}`}
                  onClick={() => setEditorTool('eyedropper')}
                  title={copy.workbench.toolEyedropperTitle}
                >
                  <Pipette size={13} />
                </button>
                <button
                  id="tool-restore"
                  type="button"
                  className={`tool-btn ${editorTool === 'restore' ? 'active' : ''}`}
                  onClick={() => setEditorTool('restore')}
                  title={copy.workbench.toolRestoreTitle}
                >
                  <Eraser size={13} />
                </button>

                {activePaintColor && (
                  <div
                    className="active-paint-indicator"
                    title={copy.workbench.activeColorTitle}
                  >
                    <span
                      className="paint-dot"
                      style={{ backgroundColor: activePaintColor.hex }}
                    />
                    <span>
                      {activePaintColor.code} •{' '}
                      {getColorName(activePaintColor, locale)}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  className="tool-btn"
                  disabled={historyIndex <= 0}
                  onClick={() => setHistoryIndex((i) => Math.max(0, i - 1))}
                  title={copy.workbench.undoTitle}
                >
                  <Undo2 size={13} />
                </button>
                <button
                  type="button"
                  className="tool-btn"
                  disabled={historyIndex >= overridesHistory.length - 1}
                  onClick={() =>
                    setHistoryIndex((i) =>
                      Math.min(overridesHistory.length - 1, i + 1)
                    )
                  }
                  title={copy.workbench.redoTitle}
                >
                  <Redo2 size={13} />
                </button>

                {currentOverrides.size > 0 && (
                  <button
                    id="btn-reset-edits"
                    type="button"
                    className="pill-btn"
                    onClick={clearManualEdits}
                    title={copy.workbench.resetEditsTitle}
                  >
                    <RotateCcw size={11} /> {copy.workbench.resetEditsBtn}
                  </button>
                )}
              </div>

              <div className="tool-cluster">
                <button
                  id="btn-toolbar-mirror"
                  type="button"
                  className={`mirror-toggle-pill ${settings.mirrorForIndirect ? 'active' : ''}`}
                  title={copy.workbench.mirrorToggleTitle}
                  onClick={() =>
                    updateSettings({
                      mirrorForIndirect: !settings.mirrorForIndirect,
                    })
                  }
                >
                  <FlipHorizontal2 size={12} />
                  <span>
                    {settings.mirrorForIndirect
                      ? copy.workbench.mirrorBadge
                      : 'Mirror'}
                  </span>
                </button>

                {viewMode === 'blueprint' ? (
                  <button
                    type="button"
                    className={`pill-btn ${showCodesOnBlueprint ? 'active' : ''}`}
                    onClick={() => setShowCodesOnBlueprint((v) => !v)}
                  >
                    {copy.workbench.cellCodesBtn}
                  </button>
                ) : (
                  <button
                    id="btn-toggle-sectors"
                    type="button"
                    className={`pill-btn ${showSectorGrid ? 'active' : ''}`}
                    onClick={() => setShowSectorGrid((v) => !v)}
                  >
                    {copy.workbench.sectorsBtn(settings.sectorSizeTiles)}
                  </button>
                )}

                <button
                  type="button"
                  className={`pill-btn ${manualZoomPitchPx === null ? 'active' : ''}`}
                  onClick={() => setManualZoomPitchPx(null)}
                  title={copy.workbench.fitTitle}
                >
                  {copy.workbench.fitBtn}
                </button>
                <button
                  type="button"
                  className="tool-btn"
                  onClick={() =>
                    setManualZoomPitchPx(
                      Math.max(4, Math.round(zoomPitchPx * 0.82))
                    )
                  }
                  title={copy.workbench.zoomOutTitle}
                >
                  <ZoomOut size={14} />
                </button>
                <span className="mono-val">{zoomPitchPx}px</span>
                <button
                  type="button"
                  className="tool-btn"
                  onClick={() =>
                    setManualZoomPitchPx(
                      Math.min(54, Math.round(zoomPitchPx * 1.22) + 1)
                    )
                  }
                  title={copy.workbench.zoomInTitle}
                >
                  <ZoomIn size={14} />
                </button>
              </div>
            </div>
          )}

          {viewMode === 'distance' && mosaicResult ? (
            <DistanceSimulator
              locale={locale}
              result={mosaicResult}
              settings={settings}
            />
          ) : (
            <div
              ref={canvasStageRef}
              className="canvas-stage"
              style={{
                cursor: isPanning
                  ? 'grabbing'
                  : spacePressed
                    ? 'grab'
                    : undefined,
              }}
              onPointerDown={(e) => {
                // Space + Drag or Middle-Mouse button pans the canvas stage
                if (spacePressed || e.button === 1) {
                  e.preventDefault();
                  const st = canvasStageRef.current;
                  if (!st) return;
                  st.setPointerCapture(e.pointerId);
                  setIsPanning(true);
                  panOriginRef.current = {
                    clientX: e.clientX,
                    clientY: e.clientY,
                    scrollLeft: st.scrollLeft,
                    scrollTop: st.scrollTop,
                  };
                }
              }}
              onPointerMove={(e) => {
                if (isPanning && panOriginRef.current && canvasStageRef.current) {
                  const dx = e.clientX - panOriginRef.current.clientX;
                  const dy = e.clientY - panOriginRef.current.clientY;
                  canvasStageRef.current.scrollLeft =
                    panOriginRef.current.scrollLeft - dx;
                  canvasStageRef.current.scrollTop =
                    panOriginRef.current.scrollTop - dy;
                }
              }}
              onPointerUp={(e) => {
                if (isPanning) {
                  if (canvasStageRef.current?.hasPointerCapture(e.pointerId)) {
                    canvasStageRef.current.releasePointerCapture(e.pointerId);
                  }
                  setIsPanning(false);
                  panOriginRef.current = null;
                }
              }}
            >
              <div className="canvas-frame">
                <canvas
                  id="mosaic-main-canvas"
                  ref={mainCanvasRef}
                  style={{
                    touchAction: editorTool === 'inspect' ? 'auto' : 'none',
                    cursor: isPanning
                      ? 'grabbing'
                      : spacePressed
                        ? 'grab'
                        : editorTool === 'inspect'
                          ? 'default'
                          : 'crosshair',
                  }}
                  onPointerDown={(e) => {
                    if (spacePressed || e.button === 1) return;
                    if (e.button !== 0) return;
                    if (editorTool !== 'inspect') {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }
                    if (mosaicResult?.engineMode === 'tessacut') {
                      const gp = getGridPointFromPointer(e.clientX, e.clientY);
                      if (!gp) return;

                      if (editorTool === 'mask_toggle' && mosaicResult.posterMask && mosaicResult.posterW && mosaicResult.posterH) {
                        const px = Math.min(mosaicResult.posterW - 1, Math.max(0, Math.floor(gp.xNorm * mosaicResult.posterW)));
                        const py = Math.min(mosaicResult.posterH - 1, Math.max(0, Math.floor(gp.yNorm * mosaicResult.posterH)));
                        const currentlySub = mosaicResult.posterMask[py * mosaicResult.posterW + px] === 1;
                        setMaskTogglePoints((prev) => [
                          ...prev,
                          { xNorm: gp.xNorm, yNorm: gp.yNorm, forceSubject: !currentlySub },
                        ]);
                        return;
                      }

                      if (editorTool === 'flow_stroke') {
                        isPaintingRef.current = true;
                        const newStroke: FlowStroke = {
                          id: `stroke-${Date.now()}`,
                          points: [[gp.xNorm, gp.yNorm]],
                        };
                        activeFlowDraftRef.current = newStroke;
                        return;
                      }

                      const hitPiece = findTessacutPieceAtGrid(gp.gx, gp.gy);
                      if (hitPiece && hitPiece.pieceNumber) {
                        setHoveredPieceNumber(hitPiece.pieceNumber);
                        if (editorTool === 'eyedropper') {
                          setSelectedPaintColorId(hitPiece.colorId);
                          setEditorTool('brush');
                        } else if (editorTool === 'brush' && activePaintColorId) {
                          isPaintingRef.current = true;
                          pushOverrideChange((map) => {
                            map.set(`p-${hitPiece.pieceNumber}`, {
                              colorId: activePaintColorId,
                            });
                          });
                        } else if (editorTool === 'restore') {
                          pushOverrideChange((map) => {
                            map.delete(`p-${hitPiece.pieceNumber}`);
                          });
                        }
                      }
                      return;
                    }

                    isPaintingRef.current = true;
                    const pt = getCellCoordsFromPointer(e.clientX, e.clientY);
                    if (pt) applyToolAtCell(pt.row, pt.col, false);
                  }}
                  onPointerMove={(e) => {
                    if (isPanning || spacePressed) return;
                    if (mosaicResult?.engineMode === 'tessacut') {
                      const gp = getGridPointFromPointer(e.clientX, e.clientY);
                      if (!gp) {
                        setHoveredPieceNumber(null);
                        return;
                      }
                      if (isPaintingRef.current && editorTool === 'flow_stroke' && activeFlowDraftRef.current) {
                        const pts = activeFlowDraftRef.current.points;
                        const last = pts[pts.length - 1];
                        if (Math.hypot(gp.xNorm - last[0], gp.yNorm - last[1]) >= 0.025) {
                          pts.push([gp.xNorm, gp.yNorm]);
                        }
                        return;
                      }
                      const hitPiece = findTessacutPieceAtGrid(gp.gx, gp.gy);
                      setHoveredPieceNumber(hitPiece?.pieceNumber ?? null);
                      if (isPaintingRef.current && editorTool === 'brush' && activePaintColorId && hitPiece?.pieceNumber) {
                        pushOverrideChange((map) => {
                          map.set(`p-${hitPiece.pieceNumber}`, {
                            colorId: activePaintColorId,
                          });
                        });
                      }
                      return;
                    }
                    const pt = getCellCoordsFromPointer(e.clientX, e.clientY);
                    setHoveredCell(pt);
                    if (isPaintingRef.current && pt) {
                      applyToolAtCell(pt.row, pt.col, true);
                    }
                  }}
                  onPointerUp={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    }
                    if (activeFlowDraftRef.current) {
                      const finished = activeFlowDraftRef.current;
                      activeFlowDraftRef.current = null;
                      if (finished.points.length >= 2) {
                        setFlowStrokes((prev) => [...prev.slice(-7), finished]);
                      }
                    }
                    isPaintingRef.current = false;
                  }}
                  onPointerLeave={() => {
                    isPaintingRef.current = false;
                    activeFlowDraftRef.current = null;
                    setHoveredCell(null);
                    setHoveredPieceNumber(null);
                  }}
                />

                {isComputing && (
                  <div className="canvas-computing-badge" role="status">
                    <span className="computing-dot" />
                    <span>{copy.header.computing}</span>
                  </div>
                )}

                {viewMode === 'compare' && croppedBuffer && mosaicResult && (
                  <div
                    className="compare-overlay"
                    style={{ width: `${compareSplitPct}%` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={croppedBuffer.previewUrl}
                      alt={copy.workbench.compareOriginal}
                      style={{
                        width: mosaicResult.cols * zoomPitchPx,
                        height: mosaicResult.rows * zoomPitchPx,
                        maxWidth: 'none',
                        display: 'block',
                        objectFit: 'fill',
                      }}
                    />
                  </div>
                )}
              </div>

              {mosaicResult?.engineMode === 'tessacut' &&
                hoveredPieceNumber !== null &&
                (() => {
                  const pCell = mosaicResult.cells.find(
                    (c) => c.pieceNumber === hoveredPieceNumber
                  );
                  const pColor = pCell
                    ? activePalette.find((c) => c.id === pCell.colorId)
                    : undefined;
                  return pCell && pColor ? (
                    <NipInspectorCard
                      cell={pCell}
                      color={pColor}
                      tileSizeMm={settings.tileSizeMm}
                      locale={locale}
                    />
                  ) : null;
                })()}

              {viewMode === 'compare' && (
                <div className="compare-slider-bar">
                  <span>{copy.workbench.compareOriginal}</span>
                  <input
                    id="slider-compare-split"
                    type="range"
                    min={0}
                    max={100}
                    value={compareSplitPct}
                    onChange={(e) => setCompareSplitPct(Number(e.target.value))}
                    style={{ width: 170 }}
                  />
                  <span>{copy.workbench.compareMosaic}</span>
                </div>
              )}
            </div>
          )}

          {/* Bottom Workbench Status Bar */}
          <footer className="workbench-statusbar">
            <div className="status-pill">
              {hoveredCellDetails ? (
                <span>
                  {copy.workbench.statusSector}{' '}
                  <b>{hoveredCellDetails.sector}</b> •{' '}
                  {copy.workbench.statusRow} <b>{hoveredCellDetails.row}</b>,{' '}
                  {copy.workbench.statusCol} <b>{hoveredCellDetails.col}</b> •{' '}
                  {hoveredCellDetails.label}
                </span>
              ) : (
                <span>{copy.workbench.statusHint}</span>
              )}
            </div>

            {mosaicResult && (
              <div className="status-pill">
                <span>
                  {copy.workbench.statusPanel}:{' '}
                  <b>
                    {mosaicResult.analysis.actualWidthCm}×
                    {mosaicResult.analysis.actualHeightCm} {copy.left.cmUnit}
                  </b>{' '}
                  • {copy.workbench.statusGrid}:{' '}
                  <b>
                    {mosaicResult.cols}×{mosaicResult.rows}
                  </b>{' '}
                  ({mosaicResult.analysis.totalCells}{' '}
                  {copy.workbench.statusCells}
                  {mosaicResult.analysis.splitCellsCount > 0
                    ? copy.workbench.statusDiagonalNote(
                        mosaicResult.analysis.splitCellsCount
                      )
                    : ''}
                  {mosaicResult.analysis.quarterCellsCount > 0
                    ? copy.workbench.statusQuarterNote(
                        mosaicResult.analysis.quarterCellsCount
                      )
                    : ''}
                  ) • {copy.workbench.statusEdits}:{' '}
                  <b>{currentOverrides.size}</b>
                </span>
              </div>
            )}
          </footer>
        </main>

        <RightBomSidebar
          locale={locale}
          result={mosaicResult}
          settings={settings}
          onUpdateSettings={updateSettings}
          budget={budget}
          onUpdateBudget={updateBudget}
          onResetBudgetDefaults={resetBudgetDefaults}
          highlightColorId={highlightColorId}
          onToggleHighlightColor={setHighlightColorId}
          completedColors={completedColors}
          onToggleCompletedColor={(colorId) => {
            setCompletedColors((prev) => {
              const next = new Set(prev);
              if (next.has(colorId)) next.delete(colorId);
              else next.add(colorId);
              return next;
            });
          }}
          onSelectPaintColor={setSelectedPaintColorId}
          onExportCsv={() =>
            mosaicResult &&
            exportShoppingCsv(
              mosaicResult,
              settings,
              projectName,
              locale,
              budget
            )
          }
          onOpen1to1Print={() =>
            mosaicResult &&
            openActualSize1to1TiledPrint(mosaicResult, settings, locale)
          }
          onOpenPrintGuide={() =>
            mosaicResult &&
            openPrintableAssemblyGuide(
              mosaicResult,
              settings,
              locale,
              budget
            )
          }
        />
      </div>
    </div>
  );
}
