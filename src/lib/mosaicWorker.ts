import {
  extractAdaptivePalette,
  preprocessImageBuffer,
} from './colorScience';
import { MATERIAL_CATALOGS } from './palettes';
import { buildMosaic } from './mosaicEngine';
import {
  FlowStroke,
  ImageAdjustments,
  Locale,
  MosaicCell,
  MosaicResult,
  MosaicSettings,
  PaletteColor,
} from './types';

export interface WorkerComputeRequest {
  requestId: number;
  rawRgba: Uint8ClampedArray;
  width: number;
  height: number;
  adjustments: ImageAdjustments;
  settings: MosaicSettings;
  disabledColorIds: string[];
  customColors: PaletteColor[];
  overridesEntries: [string, Partial<MosaicCell>][];
  flowStrokes?: FlowStroke[];
  maskTogglePoints?: { xNorm: number; yNorm: number; forceSubject: boolean }[];
  locale: Locale;
}

export interface WorkerComputeResponse {
  requestId: number;
  result: MosaicResult;
  activePalette: PaletteColor[];
}

self.onmessage = (event: MessageEvent<WorkerComputeRequest>) => {
  const req = event.data;
  const processed = preprocessImageBuffer(
    req.rawRgba,
    req.width,
    req.height,
    req.adjustments
  );

  const baseList =
    req.settings.paletteMode === 'adaptive'
      ? extractAdaptivePalette(
          processed,
          req.width,
          req.height,
          req.settings.adaptiveColorCount
        )
      : MATERIAL_CATALOGS[req.settings.material];

  const disabledSet = new Set(req.disabledColorIds);
  const activePalette = [...baseList, ...req.customColors].map((c) => ({
    ...c,
    enabled: !disabledSet.has(c.id),
  }));

  const overridesMap = new Map<string, Partial<MosaicCell>>(
    req.overridesEntries
  );

  const result = buildMosaic(
    processed,
    req.width,
    req.height,
    activePalette,
    req.settings,
    overridesMap,
    req.locale,
    {
      flowStrokes: req.flowStrokes,
      maskTogglePoints: req.maskTogglePoints,
    }
  );

  const resp: WorkerComputeResponse = {
    requestId: req.requestId,
    result,
    activePalette,
  };
  self.postMessage(resp);
};
