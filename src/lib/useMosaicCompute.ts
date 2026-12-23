'use client';

import { useEffect, useRef, useState } from 'react';
import {
  extractAdaptivePalette,
  preprocessImageBuffer,
} from './colorScience';
import { buildMosaic } from './mosaicEngine';
import { MATERIAL_CATALOGS } from './palettes';
import type {
  WorkerComputeRequest,
  WorkerComputeResponse,
} from './mosaicWorker';
import {
  FlowStroke,
  ImageAdjustments,
  Locale,
  MosaicCell,
  MosaicResult,
  MosaicSettings,
  PaletteColor,
} from './types';

interface ComputeInputs {
  croppedBuffer: {
    data: Uint8ClampedArray;
    width: number;
    height: number;
  } | null;
  adjustments: ImageAdjustments;
  settings: MosaicSettings;
  disabledColorIds: Set<string>;
  customColors: PaletteColor[];
  overrides: Map<string, Partial<MosaicCell>>;
  flowStrokes: FlowStroke[];
  maskTogglePoints: { xNorm: number; yNorm: number; forceSubject: boolean }[];
  locale: Locale;
}

export function useMosaicCompute({
  croppedBuffer,
  adjustments,
  settings,
  disabledColorIds,
  customColors,
  overrides,
  flowStrokes,
  maskTogglePoints,
  locale,
}: ComputeInputs): {
  mosaicResult: MosaicResult | null;
  activePalette: PaletteColor[];
  isComputing: boolean;
} {
  const [state, setState] = useState<{
    mosaicResult: MosaicResult | null;
    activePalette: PaletteColor[];
    completedReqId: number;
  }>({
    mosaicResult: null,
    activePalette: MATERIAL_CATALOGS.glass,
    completedReqId: 0,
  });

  const [dispatchedReqId, setDispatchedReqId] = useState<number>(0);

  const workerRef = useRef<Worker | null>(null);
  const workerFailedRef = useRef<boolean>(false);
  const busyRef = useRef<boolean>(false);
  const inFlightReqRef = useRef<WorkerComputeRequest | null>(null);
  const pendingReqRef = useRef<WorkerComputeRequest | null>(null);
  const seqRef = useRef<number>(0);

  const runSyncCompute = (req: WorkerComputeRequest) => {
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
    const result = buildMosaic(
      processed,
      req.width,
      req.height,
      activePalette,
      req.settings,
      new Map(req.overridesEntries),
      req.locale,
      {
        flowStrokes: req.flowStrokes,
        maskTogglePoints: req.maskTogglePoints,
      }
    );
    setState({
      mosaicResult: result,
      activePalette,
      completedReqId: req.requestId,
    });
  };

  // Initialize Web Worker once on mount
  useEffect(() => {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      workerFailedRef.current = true;
      return;
    }
    try {
      const worker = new Worker(
        new URL('./mosaicWorker.ts', import.meta.url),
        { type: 'module' }
      );
      worker.onmessage = (e: MessageEvent<WorkerComputeResponse>) => {
        const { requestId, result, activePalette } = e.data;
        inFlightReqRef.current = null;
        setState({
          mosaicResult: result,
          activePalette,
          completedReqId: requestId,
        });
        if (pendingReqRef.current) {
          const next = pendingReqRef.current;
          pendingReqRef.current = null;
          inFlightReqRef.current = next;
          worker.postMessage(next);
        } else {
          busyRef.current = false;
        }
      };
      worker.onerror = () => {
        workerFailedRef.current = true;
        busyRef.current = false;
        const recoverReq = pendingReqRef.current ?? inFlightReqRef.current;
        pendingReqRef.current = null;
        inFlightReqRef.current = null;
        if (recoverReq) {
          window.setTimeout(() => runSyncCompute(recoverReq), 0);
        }
      };
      workerRef.current = worker;
      return () => {
        worker.terminate();
        workerRef.current = null;
        busyRef.current = false;
        inFlightReqRef.current = null;
      };
    } catch {
      workerFailedRef.current = true;
    }
  }, []);

  // Dispatch computation whenever inputs change (coalescing intermediate slider frames while worker is busy)
  useEffect(() => {
    if (!croppedBuffer) return;

    const reqId = ++seqRef.current;
    const req: WorkerComputeRequest = {
      requestId: reqId,
      rawRgba: croppedBuffer.data,
      width: croppedBuffer.width,
      height: croppedBuffer.height,
      adjustments,
      settings,
      disabledColorIds: Array.from(disabledColorIds),
      customColors,
      overridesEntries: Array.from(overrides.entries()),
      flowStrokes,
      maskTogglePoints,
      locale,
    };

    const worker = workerRef.current;
    if (worker && !workerFailedRef.current) {
      const timer = window.setTimeout(() => setDispatchedReqId(reqId), 0);
      if (busyRef.current) {
        // Coalesce: overwrite pending request so we never build a backlog of stale frames
        pendingReqRef.current = req;
      } else {
        busyRef.current = true;
        inFlightReqRef.current = req;
        try {
          worker.postMessage(req);
        } catch {
          workerFailedRef.current = true;
          busyRef.current = false;
          inFlightReqRef.current = null;
          window.setTimeout(() => runSyncCompute(req), 0);
        }
      }
      return () => window.clearTimeout(timer);
    }

    // Fallback synchronous computation scheduled cleanly via timeout callback
    const fallbackTimer = window.setTimeout(() => {
      setDispatchedReqId(reqId);
      runSyncCompute(req);
    }, 0);

    return () => window.clearTimeout(fallbackTimer);
  }, [
    croppedBuffer,
    adjustments,
    settings,
    disabledColorIds,
    customColors,
    overrides,
    flowStrokes,
    maskTogglePoints,
    locale,
  ]);

  return {
    mosaicResult: state.mosaicResult,
    activePalette: state.activePalette,
    isComputing: dispatchedReqId > state.completedReqId,
  };
}
