"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  ImagePlus,
  Sparkles,
  Trash2,
  Globe,
  Tag,
  CheckCircle2,
  Loader2,
  AlertCircle,
  RefreshCw,
  BookOpen,
} from "lucide-react";
import { ITEM_CONDITIONS, type ItemCondition } from "@/lib/types";
import { DEMO_PRESETS } from "@/lib/demo";

export interface CapturedPhoto {
  id: string;
  dataUrl: string;
  base64: string;
  mimeType: string;
  thumbnailDataUrl: string;
  label: "Main Item" | "Brand / Label Close-up";
}

interface CaptureStepProps {
  photos: CapturedPhoto[];
  condition: ItemCondition;
  useSearchGrounding: boolean;
  isAnalyzing: boolean;
  loadingStage: string;
  errorMessage: string | null;
  onAddPhoto: (file: File, slotIndex: 0 | 1) => void;
  onRemovePhoto: (slotIndex: 0 | 1) => void;
  onConditionChange: (condition: ItemCondition) => void;
  onToggleGrounding: (enabled: boolean) => void;
  onAnalyze: () => void;
  onManualPrice: () => void;
  onIsbnLookup: (isbn: string) => void;
  onRunDemo: (presetIndex: number) => void;
}

const CAMERA_STORAGE_KEY = "tagright_preferred_camera_v1";

export function CaptureStep({
  photos,
  condition,
  useSearchGrounding,
  isAnalyzing,
  loadingStage,
  errorMessage,
  onAddPhoto,
  onRemovePhoto,
  onConditionChange,
  onToggleGrounding,
  onAnalyze,
  onManualPrice,
  onIsbnLookup,
  onRunDemo,
}: CaptureStepProps) {
  const [isbnInput, setIsbnInput] = useState("");
  const galleryMainRef = useRef<HTMLInputElement | null>(null);
  const galleryLabelRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [cameraState, setCameraState] = useState<
    "starting" | "live" | "paused" | "error"
  >("starting");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [flashActive, setFlashActive] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (preferredId?: string) => {
      stopStream();
      setCameraError(null);
      setCameraState("starting");

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraState("error");
        setCameraError(
          "Live camera preview requires HTTPS (or localhost) and a supported browser."
        );
        return;
      }

      try {
        const videoConstraints: MediaTrackConstraints = preferredId
          ? {
              deviceId: { exact: preferredId },
              width: { ideal: 1280 },
              height: { ideal: 960 },
            }
          : {
              facingMode: { ideal: "environment" },
              width: { ideal: 1280 },
              height: { ideal: 960 },
            };

        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        streamRef.current = stream;

        const activeTrack = stream.getVideoTracks()[0];
        const activeDeviceId = activeTrack?.getSettings()?.deviceId || "";

        // Enumerate cameras now that permission is granted so labels are populated
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = allDevices.filter((d) => d.kind === "videoinput");
        setCameras(videoInputs);

        if (activeDeviceId) {
          setSelectedDeviceId(activeDeviceId);
          try {
            window.localStorage.setItem(CAMERA_STORAGE_KEY, activeDeviceId);
          } catch {
            // ignore storage errors
          }
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState("live");
      } catch (err) {
        // If saved deviceId is no longer connected, fall back to default camera once
        if (preferredId) {
          try {
            window.localStorage.removeItem(CAMERA_STORAGE_KEY);
          } catch {
            // ignore
          }
          startCamera(undefined);
          return;
        }
        setCameraState("error");
        const msg =
          err instanceof Error && err.name === "NotAllowedError"
            ? "Camera permission was blocked. Allow camera access in your browser address bar, then click Retry."
            : err instanceof Error && err.name === "NotFoundError"
            ? "No webcam detected. Connect an external USB camera or upload a photo below."
            : "Could not start live camera. Check that no other app is using the webcam.";
        setCameraError(msg);
      }
    },
    [stopStream]
  );

  // Auto-start live camera on mount for laptop / external webcam workflow
  useEffect(() => {
    let savedId = "";
    try {
      savedId = window.localStorage.getItem(CAMERA_STORAGE_KEY) || "";
    } catch {
      // ignore
    }
    startCamera(savedId || undefined);
    return () => {
      stopStream();
    };
  }, [startCamera, stopStream]);

  // Keep video element attached when stream is live
  useEffect(() => {
    if (cameraState === "live" && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().catch(() => {});
      }
    }
  }, [cameraState, photos.length]);

  const handleCaptureFrame = (slotIndex: 0 | 1) => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Quick shutter flash feedback
    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 160);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File(
          [blob],
          slotIndex === 0 ? "main-item.jpg" : "label-closeup.jpg",
          { type: "image/jpeg" }
        );
        onAddPhoto(file, slotIndex);
      },
      "image/jpeg",
      0.88
    );
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    slotIndex: 0 | 1
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      onAddPhoto(file, slotIndex);
    }
    e.target.value = "";
  };

  const mainPhoto = photos[0];
  const labelPhoto = photos[1];
  const nextSlot: 0 | 1 = !mainPhoto ? 0 : 1;

  return (
    <div className="space-y-5">
      {/* Hidden gallery fallback inputs */}
      <input
        ref={galleryMainRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFileChange(e, 0)}
      />
      <input
        ref={galleryLabelRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFileChange(e, 1)}
      />

      {/* Live Camera Viewfinder Card */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 space-y-3.5">
        {/* Camera Controls Header */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                cameraState === "live"
                  ? "bg-emerald-500 animate-pulse"
                  : cameraState === "starting"
                  ? "bg-amber-400 animate-pulse"
                  : "bg-slate-300"
              }`}
            />
            <h2 className="text-sm font-bold text-[#102A43] uppercase tracking-wide">
              {cameraState === "live"
                ? "Live Camera View"
                : cameraState === "starting"
                ? "Starting Camera..."
                : cameraState === "paused"
                ? "Camera Paused"
                : "Camera Unavailable"}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            {cameras.length > 1 && (
              <select
                aria-label="Select camera device"
                value={selectedDeviceId}
                disabled={isAnalyzing}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedDeviceId(id);
                  startCamera(id);
                }}
                className="max-w-[180px] text-xs font-semibold text-[#102A43] bg-[#F7F5F0] border border-slate-300 rounded-lg px-2 py-1.5 truncate"
              >
                {cameras.map((cam, idx) => (
                  <option key={cam.deviceId || idx} value={cam.deviceId}>
                    {cam.label || `Camera ${idx + 1}`}
                  </option>
                ))}
              </select>
            )}

            {cameraState === "live" ? (
              <button
                type="button"
                onClick={() => {
                  stopStream();
                  setCameraState("paused");
                }}
                title="Pause camera"
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
              >
                <CameraOff className="w-3.5 h-3.5" />
                <span>Pause</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startCamera(selectedDeviceId || undefined)}
                className="px-2.5 py-1.5 rounded-lg bg-[#E6F4F1] hover:bg-[#d5ece7] text-[#0F4C5C] text-xs font-bold flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{cameraState === "paused" ? "Resume" : "Retry"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Video Feed */}
        {(!mainPhoto || !labelPhoto) && (
          <div className="space-y-3">
            <div className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-[4/3] border-2 border-[#0F4C5C]/25">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${
                  cameraState === "live" ? "opacity-100" : "opacity-0"
                }`}
              />

              {/* Shutter flash overlay */}
              {flashActive && (
                <div className="absolute inset-0 bg-white/80 pointer-events-none transition-opacity" />
              )}

              {/* Subtle framing guide when live */}
              {cameraState === "live" && (
                <div className="absolute inset-3 border border-white/30 rounded-xl pointer-events-none flex items-end justify-between p-2">
                  <span className="bg-slate-900/70 text-white text-[11px] font-semibold px-2 py-0.5 rounded-md">
                    {!mainPhoto
                      ? "Hold item in frame & click Snap"
                      : "Optional: hold brand/care label up to camera"}
                  </span>
                </div>
              )}

              {/* Starting / Paused / Error Overlay */}
              {cameraState !== "live" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center text-white bg-slate-900/90 gap-2.5">
                  {cameraState === "starting" ? (
                    <>
                      <Loader2 className="w-8 h-8 animate-spin text-teal-300" />
                      <p className="text-xs sm:text-sm text-slate-200 font-medium">
                        Connecting to webcam...
                      </p>
                    </>
                  ) : cameraState === "paused" ? (
                    <>
                      <CameraOff className="w-8 h-8 text-slate-400" />
                      <p className="text-xs sm:text-sm text-slate-300">
                        Camera paused to save battery. Click Resume above when ready.
                      </p>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-8 h-8 text-amber-400" />
                      <p className="text-xs sm:text-sm text-slate-200 max-w-xs leading-snug">
                        {cameraError}
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Capture & Upload Actions */}
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isAnalyzing || cameraState !== "live"}
                onClick={() => handleCaptureFrame(nextSlot)}
                className="flex-1 min-h-[54px] rounded-xl bg-[#0F4C5C] hover:bg-[#0B3948] disabled:opacity-50 active:scale-[0.99] text-white font-extrabold text-sm sm:text-base shadow-md flex items-center justify-center gap-2 px-4 transition cursor-pointer"
              >
                <Camera className="w-5 h-5 shrink-0" />
                <span>
                  {!mainPhoto
                    ? "Snap Item Photo"
                    : "Snap Label Close-up (Optional)"}
                </span>
              </button>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() =>
                  (!mainPhoto ? galleryMainRef : galleryLabelRef).current?.click()
                }
                title="Upload image file instead"
                className="px-3.5 min-h-[54px] rounded-xl border-2 border-slate-200 bg-[#F7F5F0] hover:bg-slate-100 active:scale-[0.99] text-[#102A43] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition shrink-0"
              >
                <ImagePlus className="w-4 h-4 text-[#0F4C5C]" />
                <span>Upload</span>
              </button>
            </div>
          </div>
        )}

        {/* Captured Photo Previews */}
        {mainPhoto && (
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#102A43] uppercase tracking-wide">
                Captured Photos ({photos.length}/2)
              </span>
              <span className="text-[11px] font-medium text-slate-500">
                Click bin icon to retake
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Slot 1: Main Item */}
              <div className="relative rounded-xl overflow-hidden border-2 border-[#0F4C5C] bg-slate-100 aspect-[4/3]">
                <img
                  src={mainPhoto.dataUrl}
                  alt="Main donated item"
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1.5 left-1.5 bg-[#0F4C5C]/90 text-white text-[11px] font-bold px-2 py-0.5 rounded-md">
                  1. Main Item
                </span>
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => onRemovePhoto(0)}
                  aria-label="Remove main photo"
                  className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Slot 2: Brand / Care Label */}
              {labelPhoto ? (
                <div className="relative rounded-xl overflow-hidden border-2 border-[#0F4C5C] bg-slate-100 aspect-[4/3]">
                  <img
                    src={labelPhoto.dataUrl}
                    alt="Brand or care label close-up"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1.5 left-1.5 bg-[#0F4C5C]/90 text-white text-[11px] font-bold px-2 py-0.5 rounded-md">
                    2. Label / Mark
                  </span>
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => onRemovePhoto(1)}
                    aria-label="Remove label photo"
                    className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-slate-900/75 text-white flex items-center justify-center hover:bg-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border-2 border-dashed border-slate-300 bg-[#F7F5F0] aspect-[4/3] p-2 flex flex-col items-center justify-center gap-1 text-center">
                  <Tag className="w-5 h-5 text-[#0F4C5C]" />
                  <div className="text-xs font-bold text-[#102A43] leading-tight">
                    Label Close-up
                  </div>
                  <div className="text-[11px] text-slate-500 leading-tight">
                    Optional — snap above or skip straight to pricing
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Condition Selector */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-[#102A43] uppercase tracking-wide">
            Item Condition
          </h2>
          <span className="text-xs font-semibold text-[#0F4C5C]">
            Adjusts UK price guide
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {ITEM_CONDITIONS.map((item) => {
            const selected = condition === item.value;
            return (
              <button
                key={item.value}
                type="button"
                disabled={isAnalyzing}
                onClick={() => onConditionChange(item.value)}
                className={`min-h-[60px] p-3 rounded-xl border-2 text-left transition flex flex-col justify-center relative ${
                  selected
                    ? "border-[#0F4C5C] bg-[#E6F4F1] text-[#0B3948] shadow-sm"
                    : "border-slate-200 bg-white text-[#102A43] hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-sm leading-tight">
                    {item.shortLabel}
                  </span>
                  {selected && (
                    <CheckCircle2 className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                  )}
                </div>
                <span className="text-[11px] text-slate-600 mt-0.5 leading-tight">
                  {item.helper}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Google Search Grounding Toggle */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm px-4 py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#E6F4F1] text-[#0F4C5C] flex items-center justify-center shrink-0 mt-0.5">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#102A43]">
              Live UK Market Search
            </div>
            <p className="text-xs text-slate-600 leading-snug">
              Optional Google Search check — turn on only for rare or vintage items (off saves AI cost)
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={useSearchGrounding}
          disabled={isAnalyzing}
          onClick={() => onToggleGrounding(!useSearchGrounding)}
          className={`w-14 h-8 rounded-full p-1 transition-colors shrink-0 ${
            useSearchGrounding ? "bg-[#0F4C5C]" : "bg-slate-300"
          }`}
        >
          <span
            className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
              useSearchGrounding ? "translate-x-6" : "translate-x-0"
            }`}
          />
        </button>
      </section>

      {/* Error banner */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-red-900"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm leading-snug">
            <div className="font-bold">Could not complete AI scan</div>
            <p className="mt-0.5 text-red-800">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Primary Action CTA when photo is ready */}
      {mainPhoto && (
        <button
          type="button"
          disabled={isAnalyzing}
          onClick={onAnalyze}
          className="w-full min-h-[58px] rounded-2xl bg-[#0F4C5C] hover:bg-[#0B3948] disabled:opacity-80 active:scale-[0.99] text-white font-extrabold text-base shadow-md flex items-center justify-center gap-2.5 px-5 transition"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin shrink-0" />
              <span>{loadingStage}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 shrink-0" />
              <span>Identify &amp; Get UK Price</span>
            </>
          )}
        </button>
      )}

      {/* Zero-AI Manual Quick-Price CTA */}
      <button
        type="button"
        disabled={isAnalyzing}
        onClick={onManualPrice}
        className="w-full min-h-[50px] rounded-2xl bg-white hover:bg-[#E6F4F1] border-2 border-[#0F4C5C]/30 text-[#0F4C5C] font-bold text-sm shadow-sm flex items-center justify-center gap-2 px-4 transition active:scale-[0.99]"
      >
        <Tag className="w-4 h-4 shrink-0" />
        <span>Price Manually &amp; Print Tag (No AI • Free)</span>
      </button>

      {/* Free ISBN / Book Barcode Lookup (Zero AI Cost — works with USB barcode scanner!) */}
      <section className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#102A43]">
            <BookOpen className="w-4 h-4 text-[#0F4C5C]" />
            <span>Book / ISBN Lookup (Free • No AI)</span>
          </div>
          <span className="text-[11px] text-slate-500">Type or USB scan</span>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isbnInput.trim()) {
              onIsbnLookup(isbnInput.trim());
            }
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            inputMode="numeric"
            value={isbnInput}
            onChange={(e) => setIsbnInput(e.target.value)}
            disabled={isAnalyzing}
            placeholder="Scan or enter ISBN (e.g. 9780141036144)"
            className="flex-1 h-11 px-3 rounded-xl border border-slate-300 text-sm text-[#102A43] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
          />
          <button
            type="submit"
            disabled={isAnalyzing || isbnInput.trim().length < 10}
            className="px-4 h-11 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3948] disabled:opacity-45 text-white text-xs sm:text-sm font-bold shrink-0"
          >
            Lookup
          </button>
        </form>
      </section>

      {/* Quick Demo Scan Bar for training / testing without API key */}
      <section className="rounded-2xl bg-[#F0ECE3] border border-[#E2DACB] p-3.5">
        <div className="text-xs font-bold text-[#102A43] mb-2 flex items-center justify-between">
          <span>Volunteer Training / Quick Demo</span>
          <span className="text-[11px] font-medium text-slate-600">
            No camera needed
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {DEMO_PRESETS.map((preset, idx) => (
            <button
              key={preset.label}
              type="button"
              disabled={isAnalyzing}
              onClick={() => onRunDemo(idx)}
              className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-[#0F4C5C] hover:bg-[#E6F4F1] active:scale-95 transition"
            >
              Try: {preset.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
