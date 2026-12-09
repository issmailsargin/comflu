import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  RefreshCw,
  Image as ImageIcon,
  ExternalLink,
  ShoppingBag,
  ShieldCheck,
  X,
  AlertCircle,
  Truck,
  Flashlight,
  FlashlightOff,
  RotateCcw,
  Star,
  Check,
  Tag,
  Search,
} from 'lucide-react';
import { useComflu } from '../../store/ComfluContext';
import { formatUSD, getBestOffer, getMaxSavings, getTotalPrice } from '../../utils/pricing';
import {
  refineScanResultByQuery,
  scanImageClientSide,
} from '../../utils/visualScanner';
import { CameraScanResult } from '../../types/commerce';

const RECENT_SCANS_KEY = 'comflu_recent_scans_v1';

interface FocusPoint {
  x: number;
  y: number;
  pulseKey: number;
}

export const CameraScannerView: React.FC = () => {
  const { state, setCameraResult, addCustomItemToBag, isInBag, pushToast } = useComflu();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const viewfinderRef = useRef<HTMLDivElement | null>(null);
  const lastMatchedNameRef = useRef<string | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Flashlight / Torch state (real hardware LED torch + studio fill-light fallback)
  const [torchOn, setTorchOn] = useState(false);
  const [hardwareTorchSupported, setHardwareTorchSupported] = useState(false);
  const [fillLightActive, setFillLightActive] = useState(false);

  // Optical / Digital Zoom (1x or 2x)
  const [zoomLevel, setZoomLevel] = useState<1 | 2>(1);
  const [hardwareZoomSupported, setHardwareZoomSupported] = useState(false);

  // Tap-to-focus reticle position (percentages 0-100)
  const [focusPoint, setFocusPoint] = useState<FocusPoint>({ x: 50, y: 46, pulseKey: 0 });

  // Scan execution state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [previewSnapshot, setPreviewSnapshot] = useState<string | null>(null);
  const [resultTab, setResultTab] = useState<'stores' | 'dupes'>('stores');
  const [shutterFlash, setShutterFlash] = useState(false);
  const [refineQuery, setRefineQuery] = useState('');

  // Recent scans history (kept lightweight in session/localStorage)
  const [recentScans, setRecentScans] = useState<CameraScanResult[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SCANS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.slice(0, 4);
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    setCameraReady(false);
    setTorchOn(false);
    setFillLightActive(false);
    setHardwareTorchSupported(false);
    setHardwareZoomSupported(false);
  };

  useEffect(() => {
    let active = true;

    async function startCamera() {
      stopCamera();
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Live camera is unavailable here. Pick any photo from your gallery below.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 1920 },
          },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          try {
            const caps = videoTrack.getCapabilities() as Record<string, any>;
            setHardwareTorchSupported(Boolean(caps?.torch));
            setHardwareZoomSupported(Boolean(caps?.zoom));
          } catch {
            setHardwareTorchSupported(false);
            setHardwareZoomSupported(false);
          }
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          const p = videoRef.current.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
        setCameraReady(true);
      } catch {
        if (!active) return;
        setCameraError('Camera permission is off or unavailable. Upload any product photo below.');
      }
    }

    startCamera();
    return () => {
      active = false;
      stopCamera();
    };
  }, [facingMode]);

  // Real LED flashlight toggle with graceful softbox fill-light fallback
  const handleToggleFlashlight = async () => {
    const nextState = !torchOn;
    const videoTrack = streamRef.current?.getVideoTracks?.()[0];

    if (videoTrack && hardwareTorchSupported) {
      try {
        await videoTrack.applyConstraints({
          advanced: [{ torch: nextState } as any],
        });
        setTorchOn(nextState);
        setFillLightActive(false);
        pushToast(nextState ? 'Flashlight on' : 'Flashlight off', undefined, 'cyan');
        return;
      } catch {
        // Fallback smoothly to studio fill-light if device rejects torch constraint
      }
    }

    setTorchOn(nextState);
    setFillLightActive(nextState);
    pushToast(
      nextState ? 'Studio light on' : 'Studio light off',
      nextState ? 'Screen bezel illuminated for low-light capture' : undefined,
      'cyan'
    );
  };

  // Toggle 1x / 2x zoom (native camera zoom if available, digital crop otherwise)
  const handleSetZoom = async (targetZoom: 1 | 2) => {
    setZoomLevel(targetZoom);
    const videoTrack = streamRef.current?.getVideoTracks?.()[0];
    if (videoTrack && hardwareZoomSupported) {
      try {
        const caps = videoTrack.getCapabilities() as Record<string, any>;
        const minZ = Number(caps?.zoom?.min) || 1;
        const maxZ = Number(caps?.zoom?.max) || 2;
        const clamped = targetZoom === 1 ? minZ : Math.min(maxZ, Math.max(minZ, 2));
        await videoTrack.applyConstraints({
          advanced: [{ zoom: clamped } as any],
        });
      } catch {
        // Digital zoom fallback stays active via CSS & canvas crop
      }
    }
  };

  const handleTapToFocus = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isAnalyzing || state.cameraResult) return;
    const rect = viewfinderRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(14, Math.min(86, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(16, Math.min(76, ((e.clientY - rect.top) / rect.height) * 100));
    setFocusPoint((prev) => ({ x, y, pulseKey: prev.pulseKey + 1 }));
  };

  const persistRecentScan = (scan: CameraScanResult) => {
    setRecentScans((prev) => {
      const next = [scan, ...prev.filter((item) => item.name !== scan.name)].slice(0, 4);
      try {
        localStorage.setItem(RECENT_SCANS_KEY, JSON.stringify(next));
      } catch {
        // Quota exceeded on large thumbnails - skip persistence silently
      }
      return next;
    });
  };

  const identifyImageBase64 = async (
    dataUrl: string,
    coords?: { x: number; y: number },
    hint?: string
  ) => {
    setIsAnalyzing(true);
    setScanError(null);
    setPreviewSnapshot(dataUrl);
    setResultTab('stores');
    setRefineQuery('');

    try {
      const matched = await scanImageClientSide(dataUrl, {
        focusX: coords?.x ?? 50,
        focusY: coords?.y ?? 46,
        hint,
        lastMatchedName: lastMatchedNameRef.current,
      });

      lastMatchedNameRef.current = matched.name;
      setCameraResult(matched);
      persistRecentScan(matched);
      pushToast(`Matched · ${matched.brand}`, matched.name, 'cyan');
    } catch {
      setScanError('Unable to scan this frame. Hold steady and try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRefineProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = refineQuery.trim();
    if (!cleaned || !state.cameraResult) return;
    const updated = refineScanResultByQuery(
      cleaned,
      state.cameraResult.capturedImageUrl || previewSnapshot || ''
    );
    lastMatchedNameRef.current = updated.name;
    setCameraResult(updated);
    persistRecentScan(updated);
    setRefineQuery('');
    pushToast(`Updated · ${updated.brand}`, updated.name, 'cyan');
  };

  const handleCaptureFrame = () => {
    const videoEl = videoRef.current;
    if (!videoEl || !cameraReady || isAnalyzing) return;

    const vw = videoEl.videoWidth || 720;
    const vh = videoEl.videoHeight || 1280;
    if (vw === 0 || vh === 0) return;

    // Brief tactile shutter pulse
    setShutterFlash(true);
    window.setTimeout(() => setShutterFlash(false), 160);

    const canvas = document.createElement('canvas');
    const maxW = 960;

    // If digital zoom is active (2x without hardware zoom), crop centered around viewport
    const useDigitalCrop = zoomLevel === 2 && !hardwareZoomSupported;
    const cropFactor = useDigitalCrop ? 0.62 : 1;
    const srcW = vw * cropFactor;
    const srcH = vh * cropFactor;
    const srcX = (vw - srcW) / 2;
    const srcY = (vh - srcH) / 2;

    const scale = srcW > maxW ? maxW / srcW : 1;
    canvas.width = Math.round(srcW * scale);
    canvas.height = Math.round(srcH * scale);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Mirror selfie capture cleanly if front camera is active
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(videoEl, srcX, srcY, srcW, srcH, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    identifyImageBase64(dataUrl, { x: focusPoint.x, y: focusPoint.y });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fileHint = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 960;
        const scale = img.width > maxW ? maxW / img.width : 1;
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        identifyImageBase64(canvas.toDataURL('image/jpeg', 0.86), undefined, fileHint);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleResetScan = () => {
    setCameraResult(null);
    setPreviewSnapshot(null);
    setScanError(null);
    setFocusPoint({ x: 50, y: 46, pulseKey: Date.now() });
    // Ensure live video resumes cleanly if paused by mobile Safari
    if (videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      const p = videoRef.current.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  };

  const result = state.cameraResult;
  const bestOffer = result ? getBestOffer(result.offers) : null;
  const maxSavings = result ? getMaxSavings(result.offers) : 0;
  const primaryInBag = result ? isInBag(result.id) : false;

  const digitalZoomActive = zoomLevel === 2 && !hardwareZoomSupported;

  return (
    <div className="relative flex h-full w-full items-center justify-center bg-[#09090B] sm:py-3">
      {/* Studio Softbox Fill-Light Outer Glow when Torch falls back to screen illumination */}
      <div
        className={`relative flex h-full w-full max-w-[440px] flex-col overflow-hidden bg-black transition-shadow duration-300 sm:aspect-[9/16] sm:w-auto sm:rounded-3xl sm:border ${
          fillLightActive
            ? 'sm:border-amber-100/80 shadow-[0_0_90px_rgba(255,250,235,0.45)]'
            : 'sm:border-white/[0.1] shadow-[0_24px_80px_rgba(0,0,0,0.85)]'
        }`}
      >
        {/* Viewfinder Canvas */}
        <div
          ref={viewfinderRef}
          onClick={handleTapToFocus}
          className="relative flex-1 cursor-crosshair select-none overflow-hidden bg-zinc-950"
        >
          {/* ALWAYS-MOUNTED Live Video Stream (prevents black screen on reset) */}
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`h-full w-full object-cover transition-transform duration-300 ease-out ${
              facingMode === 'user' ? '-scale-x-100' : ''
            } ${digitalZoomActive ? 'scale-[1.62]' : 'scale-100'}`}
          />

          {/* Captured Frozen Frame Overlay during Analysis or Result View */}
          {previewSnapshot && (isAnalyzing || result) && (
            <img
              src={previewSnapshot}
              alt="Scanned product frame"
              referrerPolicy="no-referrer"
              className="absolute inset-0 z-[2] h-full w-full object-cover"
            />
          )}

          {/* Softbox Screen Fill-Light Bezel (active only when hardware torch is unavailable) */}
          {fillLightActive && !result && (
            <div className="pointer-events-none absolute inset-0 z-[4] border-[14px] border-amber-50/90 shadow-[inset_0_0_48px_rgba(255,252,240,0.7)] transition-opacity duration-200" />
          )}

          {/* Brief Shutter Flash Feedback */}
          {shutterFlash && (
            <div className="pointer-events-none absolute inset-0 z-[18] bg-white/35 transition-opacity duration-150" />
          )}

          {/* Subtle Editorial Scrims for High-Contrast Legibility */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[5] h-28 bg-gradient-to-b from-black/80 via-black/35 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-52 bg-gradient-to-t from-black/92 via-black/55 to-transparent" />

          {/* Optical Sweep Beam while Analyzing */}
          {isAnalyzing && (
            <div className="pointer-events-none absolute inset-0 z-[12] overflow-hidden bg-black/20">
              <div className="animate-scan-beam h-24 w-full bg-gradient-to-b from-transparent via-cyan-400/30 to-transparent border-b border-cyan-300/70 shadow-[0_8px_28px_rgba(34,211,238,0.45)]" />
            </div>
          )}

          {/* Top Floating Utility Header: Title + Flashlight + Flip Camera */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 px-4 pt-4"
          >
            <div className="min-w-0">
              <h1 className="font-display text-sm font-semibold tracking-tight text-zinc-50">
                Product Scanner
              </h1>
              <p className="text-[11px] text-zinc-300/80">
                {torchOn
                  ? hardwareTorchSupported
                    ? 'Flashlight active · Tap item to focus'
                    : 'Studio light active · Tap item to focus'
                  : 'Tap any object to lock focus'}
              </p>
            </div>

            {!result && (
              <div className="flex items-center gap-2 shrink-0">
                {/* Flashlight / Torch Button (44x44 touch target) */}
                <button
                  type="button"
                  onClick={handleToggleFlashlight}
                  aria-label={torchOn ? 'Turn flashlight off' : 'Turn flashlight on'}
                  aria-pressed={torchOn}
                  className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-all active:scale-95 ${
                    torchOn
                      ? 'border-amber-300/75 bg-amber-400 text-zinc-950 shadow-[0_0_24px_rgba(251,191,36,0.55)]'
                      : 'border-white/[0.16] bg-zinc-950/70 text-zinc-100 hover:border-white/30 hover:bg-zinc-900'
                  }`}
                >
                  {torchOn ? (
                    <Flashlight className="h-[18px] w-[18px]" />
                  ) : (
                    <FlashlightOff className="h-[18px] w-[18px]" />
                  )}
                </button>

                {/* Flip Rear/Front Camera Button (44x44 touch target) */}
                {cameraReady && (
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                    }
                    aria-label="Switch camera"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.16] bg-zinc-950/70 text-zinc-100 backdrop-blur-md transition-all hover:border-white/30 hover:bg-zinc-900 active:scale-95"
                  >
                    <RefreshCw className="h-[18px] w-[18px]" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Interactive Precision Optical Aperture Reticle */}
          {!result && (
            <div className="pointer-events-none absolute inset-0 z-10">
              <div
                key={focusPoint.pulseKey}
                style={{ left: `${focusPoint.x}%`, top: `${focusPoint.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-300 ease-out"
              >
                <div className="relative flex h-44 w-44 items-center justify-center">
                  {/* Sleek Minimalist Precision Frame Corners + Concentric Optics */}
                  <svg
                    viewBox="0 0 140 140"
                    className={`h-full w-full ${isAnalyzing ? 'animate-reticle-orbit' : ''}`}
                    fill="none"
                  >
                    {/* Corner precision brackets */}
                    <path
                      d="M18 38 V22 Q18 18 22 18 H38"
                      stroke={isAnalyzing ? '#22D3EE' : 'rgba(255,255,255,0.88)'}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M102 18 H118 Q122 18 122 22 V38"
                      stroke={isAnalyzing ? '#22D3EE' : 'rgba(255,255,255,0.88)'}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M122 102 V118 Q122 122 118 122 H102"
                      stroke={isAnalyzing ? '#22D3EE' : 'rgba(255,255,255,0.88)'}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M38 122 H22 Q18 122 18 118 V102"
                      stroke={isAnalyzing ? '#22D3EE' : 'rgba(255,255,255,0.88)'}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />

                    {/* Subtle Inner Optical Ring */}
                    <circle
                      cx="70"
                      cy="70"
                      r="34"
                      stroke={isAnalyzing ? 'rgba(34,211,238,0.85)' : 'rgba(255,255,255,0.22)'}
                      strokeWidth="1"
                      strokeDasharray={isAnalyzing ? '12 8' : '6 6'}
                    />
                    {/* Fine crosshair ticks */}
                    <line x1="70" y1="54" x2="70" y2="62" stroke="#22D3EE" strokeWidth="1.4" />
                    <line x1="70" y1="78" x2="70" y2="86" stroke="#22D3EE" strokeWidth="1.4" />
                    <line x1="54" y1="70" x2="62" y2="70" stroke="#22D3EE" strokeWidth="1.4" />
                    <line x1="78" y1="70" x2="86" y2="70" stroke="#22D3EE" strokeWidth="1.4" />
                  </svg>

                  {/* Center Optical Point */}
                  <span
                    className={`absolute h-1.5 w-1.5 rounded-full transition-colors ${
                      isAnalyzing
                        ? 'bg-cyan-300 shadow-[0_0_16px_rgba(34,211,238,1)]'
                        : 'bg-cyan-400/90 shadow-[0_0_10px_rgba(34,211,238,0.8)]'
                    }`}
                  />
                </div>
              </div>

              {/* Status / Error Feedback positioned cleanly below reticle */}
              <div className="absolute inset-x-6 bottom-44 flex flex-col items-center gap-2.5">
                {isAnalyzing && (
                  <div className="flex items-center gap-2.5 rounded-2xl border border-cyan-400/35 bg-zinc-950/90 px-4 py-2.5 text-xs font-medium text-zinc-100 shadow-2xl backdrop-blur-xl">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
                    <span>Recognizing item &amp; comparing cheapest stores...</span>
                  </div>
                )}

                {cameraError && !isAnalyzing && !previewSnapshot && (
                  <div className="pointer-events-auto max-w-xs rounded-2xl border border-white/[0.12] bg-zinc-950/88 px-4 py-3 text-center text-xs leading-relaxed text-zinc-300 backdrop-blur-xl">
                    {cameraError}
                  </div>
                )}

                {scanError && !isAnalyzing && (
                  <div className="pointer-events-auto flex max-w-xs items-start gap-2.5 rounded-2xl border border-red-400/35 bg-zinc-950/94 px-4 py-3 text-xs leading-relaxed text-red-200 shadow-2xl backdrop-blur-xl">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                    <div className="min-w-0 flex-1">
                      <p>{scanError}</p>
                      <button
                        type="button"
                        onClick={handleResetScan}
                        className="mt-2 inline-flex items-center gap-1 font-semibold text-cyan-300 hover:text-cyan-200"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Try again</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Bottom Ergonomic Thumb-Zone Dock (Zoom + Recent Scans + Shutter) */}
          {!result && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3.5 px-5 pb-5 pt-3"
            >
              {/* Optical Zoom Segmented Control + Quick Recent Thumbnails */}
              <div className="flex w-full items-center justify-between gap-2">
                {/* Recent Scans Strip */}
                <div className="flex items-center gap-1.5 min-w-[76px]">
                  {recentScans.length > 0 && !isAnalyzing && (
                    <div className="flex items-center gap-1.5">
                      {recentScans.slice(0, 3).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setPreviewSnapshot(item.capturedImageUrl);
                            setCameraResult(item);
                            setResultTab('stores');
                          }}
                          title={`Reopen ${item.name}`}
                          className="h-9 w-9 overflow-hidden rounded-xl border border-white/25 bg-zinc-900 shadow-md transition-transform hover:scale-105 active:scale-95"
                        >
                          <img
                            src={item.capturedImageUrl}
                            alt={item.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 1x / 2x Zoom Control */}
                {cameraReady && !isAnalyzing && (
                  <div className="flex items-center gap-1 rounded-full border border-white/[0.14] bg-zinc-950/75 p-1 backdrop-blur-md">
                    {([1, 2] as const).map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => handleSetZoom(z)}
                        className={`h-7 min-w-[34px] rounded-full px-2 font-mono text-[11px] font-semibold tabular-nums transition-all ${
                          zoomLevel === z
                            ? 'bg-zinc-100 text-zinc-950'
                            : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        {z}×
                      </button>
                    ))}
                  </div>
                )}

                <div className="min-w-[76px]" />
              </div>

              {/* Main Shutter Row: Gallery | Precision Shutter | Reset / Torch Status */}
              <div className="grid w-full grid-cols-3 items-center">
                {/* Gallery Upload (opens photo library without forcing camera) */}
                <div className="flex justify-start">
                  <label className="flex h-12 min-w-[48px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/[0.16] bg-zinc-950/80 px-4 text-xs font-medium text-zinc-100 backdrop-blur-md transition-all hover:border-cyan-400/50 active:scale-95">
                    <ImageIcon className="h-4 w-4 text-cyan-400" />
                    <span className="whitespace-nowrap">Gallery</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Primary Precision Shutter Button */}
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleCaptureFrame}
                    disabled={!cameraReady || isAnalyzing}
                    aria-label="Scan product now"
                    className="group relative flex h-[72px] w-[72px] items-center justify-center rounded-full border-[2.5px] border-white/85 bg-white/10 p-1.5 shadow-[0_0_32px_rgba(34,211,238,0.28)] backdrop-blur-sm transition-transform active:scale-95 disabled:opacity-40"
                  >
                    <span
                      className={`flex h-full w-full items-center justify-center rounded-full transition-colors ${
                        isAnalyzing
                          ? 'bg-cyan-400/80 text-zinc-950'
                          : 'bg-white text-zinc-950 group-hover:bg-cyan-300'
                      }`}
                    >
                      <Camera className="h-6 w-6" />
                    </span>
                  </button>
                </div>

                {/* Right Slot: Reset frame or Quick Torch Toggle */}
                <div className="flex justify-end">
                  {previewSnapshot && !isAnalyzing ? (
                    <button
                      type="button"
                      onClick={handleResetScan}
                      className="flex h-12 items-center gap-1.5 rounded-2xl border border-white/[0.16] bg-zinc-950/80 px-4 text-xs font-medium text-zinc-100 backdrop-blur-md transition-all hover:border-white/30 active:scale-95"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Retry</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleToggleFlashlight}
                      className={`flex h-12 items-center gap-1.5 rounded-2xl border px-3.5 text-xs font-medium backdrop-blur-md transition-all active:scale-95 ${
                        torchOn
                          ? 'border-amber-300/60 bg-amber-400/20 text-amber-200'
                          : 'border-white/[0.14] bg-zinc-950/75 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {torchOn ? (
                        <Flashlight className="h-4 w-4 text-amber-300" />
                      ) : (
                        <FlashlightOff className="h-4 w-4 text-zinc-400" />
                      )}
                      <span className="whitespace-nowrap">{torchOn ? 'Light On' : 'Light'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Slide-Up Match Results Bottom Sheet */}
        {result && bestOffer && (
          <div className="animate-sheet-rise absolute inset-x-0 bottom-0 z-30 flex max-h-[82%] flex-col overflow-hidden rounded-t-3xl border-t border-white/[0.14] bg-[#0B0B0F]/97 backdrop-blur-2xl shadow-[0_-20px_60px_rgba(0,0,0,0.85)]">
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/20" />

            {/* Result Header */}
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-3.5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                  <span className="text-cyan-300">{result.brand}</span>
                  <span aria-hidden="true">·</span>
                  <span>{result.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-zinc-300">
                    {result.confidence.toFixed(0)}% match
                  </span>
                </div>
                <h2 className="mt-0.5 font-display text-base font-semibold leading-snug text-zinc-50">
                  {result.name}
                </h2>
                <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                  {result.description}
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetScan}
                aria-label="Close and scan another item"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] text-zinc-300 transition-colors hover:bg-white/[0.1] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Comparison Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {/* Quick Refine Bar for Exact Model Lookup */}
              <form onSubmit={handleRefineProduct} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={refineQuery}
                    onChange={(e) => setRefineQuery(e.target.value)}
                    placeholder="Refine product name or model..."
                    aria-label="Refine product name or model"
                    className="h-9 w-full rounded-xl border border-white/[0.1] bg-zinc-900/75 pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 outline-none focus:border-cyan-400/55"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!refineQuery.trim()}
                  className="h-9 shrink-0 rounded-xl border border-white/[0.12] bg-white/[0.06] px-3 text-xs font-medium text-zinc-100 transition-colors hover:border-cyan-400/50 hover:bg-white/[0.12] disabled:opacity-40"
                >
                  Match
                </button>
              </form>

              {/* Verified Lowest Price Spotlight */}
              <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-amber-500/[0.1] via-zinc-900/60 to-zinc-950/90 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">Lowest Price · {bestOffer.store}</span>
                    </div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-mono text-2xl font-bold tabular-nums text-zinc-50">
                        {formatUSD(getTotalPrice(bestOffer))}
                      </span>
                      {maxSavings > 0 && (
                        <span className="text-xs font-medium text-cyan-300">
                          Save {formatUSD(maxSavings)}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      {bestOffer.deliveryEstimate} ·{' '}
                      {bestOffer.shippingCost === 0
                        ? 'Free shipping'
                        : `+${formatUSD(bestOffer.shippingCost)} shipping`}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col gap-1.5">
                    <a
                      href={bestOffer.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-cyan-400 px-4 text-xs font-semibold text-zinc-950 transition-colors hover:bg-cyan-300 active:scale-95"
                    >
                      <span>Shop Now</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        addCustomItemToBag({
                          productId: result.id,
                          productName: result.name,
                          brand: result.brand,
                          imageUrl: result.capturedImageUrl,
                          store: bestOffer.store,
                          price: bestOffer.price,
                          shippingCost: bestOffer.shippingCost,
                          deliveryEstimate: bestOffer.deliveryEstimate,
                          url: bestOffer.url,
                        })
                      }
                      className={`flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-[11px] font-medium transition-colors ${
                        primaryInBag
                          ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                          : 'border-white/[0.12] bg-white/[0.05] text-zinc-200 hover:bg-white/[0.1]'
                      }`}
                    >
                      {primaryInBag ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>In Bag</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="h-3.5 w-3.5" />
                          <span>Save to Bag</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Clean Segmented Switch: Cheapest Stores vs. Cheaper Alternatives */}
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-zinc-900/70 p-1">
                <button
                  type="button"
                  onClick={() => setResultTab('stores')}
                  className={`h-9 rounded-lg text-xs font-medium transition-all ${
                    resultTab === 'stores'
                      ? 'bg-zinc-100 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  Stores ({result.offers.length})
                </button>
                <button
                  type="button"
                  onClick={() => setResultTab('dupes')}
                  className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-all ${
                    resultTab === 'dupes'
                      ? 'bg-cyan-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <Tag className="h-3.5 w-3.5" />
                  <span>Cheaper Picks ({result.alternatives.length})</span>
                </button>
              </div>

              {/* Tab 1: Retailer Offers */}
              {resultTab === 'stores' && (
                <div className="space-y-2 pb-1">
                  {result.offers.map((offer, index) => {
                    const isCheapest = index === 0;
                    return (
                      <div
                        key={offer.id}
                        className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 transition-colors ${
                          isCheapest
                            ? 'border-amber-400/30 bg-amber-500/[0.05]'
                            : 'border-white/[0.07] bg-zinc-900/45'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-display text-sm font-semibold text-zinc-100">
                              {offer.store}
                            </span>
                            {isCheapest && (
                              <span className="text-[11px] font-medium text-amber-300">
                                · Best deal
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-zinc-400">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            <span className="font-mono tabular-nums">
                              {offer.rating.toFixed(1)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <Truck className="h-3 w-3" />
                            <span className="truncate">{offer.deliveryEstimate}</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5">
                          <div className="text-right">
                            <span className="block font-mono text-sm font-semibold tabular-nums text-zinc-50">
                              {formatUSD(getTotalPrice(offer))}
                            </span>
                            <span className="block text-[10px] text-zinc-500">
                              {offer.shippingCost === 0
                                ? 'Free ship'
                                : `+${formatUSD(offer.shippingCost)}`}
                            </span>
                          </div>
                          <a
                            href={offer.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-9 items-center gap-1 whitespace-nowrap rounded-xl border border-white/[0.14] bg-white/[0.06] px-3 text-xs font-medium text-zinc-100 transition-colors hover:border-cyan-400/50 hover:bg-white/[0.12]"
                          >
                            <span>Go</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Tab 2: Cheaper Alternatives / Value Dupes */}
              {resultTab === 'dupes' && (
                <div className="space-y-2.5 pb-1">
                  {result.alternatives.map((alt) => {
                    const bestPrice = getTotalPrice(bestOffer);
                    const pctOff =
                      bestPrice > alt.price
                        ? Math.round(((bestPrice - alt.price) / bestPrice) * 100)
                        : 0;
                    const altSaved = isInBag(alt.id);

                    return (
                      <div
                        key={alt.id}
                        className="rounded-2xl border border-cyan-400/20 bg-cyan-500/[0.04] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                              <span className="font-medium text-zinc-200">{alt.brand}</span>
                              <span aria-hidden="true">·</span>
                              <span>{alt.store}</span>
                              {pctOff >= 5 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono font-semibold text-cyan-300">
                                    {pctOff}% less
                                  </span>
                                </>
                              )}
                            </div>
                            <h3 className="mt-0.5 text-sm font-semibold leading-snug text-zinc-50">
                              {alt.name}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                              {alt.reason}
                            </p>
                          </div>

                          <span className="shrink-0 font-mono text-base font-bold tabular-nums text-cyan-300">
                            {formatUSD(alt.price)}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-end gap-2 border-t border-white/[0.06] pt-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              addCustomItemToBag({
                                productId: alt.id,
                                productName: alt.name,
                                brand: alt.brand,
                                imageUrl: result.capturedImageUrl,
                                store: alt.store,
                                price: alt.price,
                                shippingCost: 0,
                                deliveryEstimate: '2-Day Shipping',
                                url: alt.url,
                              })
                            }
                            className={`flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
                              altSaved
                                ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                                : 'border-white/[0.12] bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]'
                            }`}
                          >
                            <ShoppingBag className="h-3.5 w-3.5" />
                            <span>{altSaved ? 'In Bag' : 'Bag'}</span>
                          </button>
                          <a
                            href={alt.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl bg-zinc-100 px-3.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-white"
                          >
                            <span>Shop on {alt.store}</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pinned Bottom Action Bar inside Result Sheet */}
            <div className="border-t border-white/[0.08] bg-[#0B0B0F] px-5 py-3">
              <button
                type="button"
                onClick={handleResetScan}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.14] bg-white/[0.05] text-xs font-semibold text-zinc-100 transition-colors hover:bg-white/[0.1] active:scale-[0.99]"
              >
                <Camera className="h-4 w-4 text-cyan-400" />
                <span>Scan Another Product</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
