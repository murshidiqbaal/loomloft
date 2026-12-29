"use client";

import React, { useState, useRef, useCallback, useId, useEffect } from "react";
import Image from "next/image";
import {
  Upload,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Star,
  GripVertical,
  RotateCcw,
  ImageOff,
  Database,
  RefreshCw,
} from "lucide-react";
import { convertFileToWebP } from "@/lib/client-image-converter";
import type { StorageDestination, StorageProvider } from "@/lib/storage/storage-types";

type UploadStatus = "idle" | "converting" | "uploading" | "done" | "error";

export interface StorageImageEntry {
  localId: string;
  file?: File;
  previewUrl: string;
  progress: number;
  status: UploadStatus;
  errorMessage?: string;
  storagePath?: string;
  publicUrl?: string;
  provider?: StorageProvider;
  bucket?: string;
  fileSize?: number;
  altText: string;
  isPrimary: boolean;
}

interface SupabaseImageUploaderProps {
  initialImages?: {
    publicUrl: string;
    storagePath?: string;
    provider?: StorageProvider;
    altText?: string;
    isPrimary?: boolean;
  }[];
  folder?: "products" | "offer-products" | "categories" | "collections" | "banners" | "general";
  entityId?: string;
  productCategory?: string;
  maxImages?: number;
  maxFileSizeMb?: number;
  onChange?: (images: StorageImageEntry[]) => void;
  className?: string;
  label?: string;
}

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function formatBytes(bytes?: number) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export default function SupabaseImageUploader({
  initialImages = [],
  folder = "products",
  entityId,
  productCategory,
  maxImages = 10,
  maxFileSizeMb = 10,
  onChange,
  className = "",
  label = "Product Images",
}: SupabaseImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetId = useRef<string | null>(null);
  const activeXhrs = useRef<Map<string, XMLHttpRequest>>(new Map());
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);
  const dropZoneId = useId();

  const [destination, setDestination] = useState<StorageDestination>("auto");
  const [images, setImages] = useState<StorageImageEntry[]>(() =>
    initialImages.map((img, idx) => ({
      localId: uid(),
      previewUrl: img.publicUrl,
      progress: 100,
      status: "done" as UploadStatus,
      storagePath: img.storagePath,
      publicUrl: img.publicUrl,
      provider:
        img.provider ??
        (img.publicUrl.includes("neon.tech") || img.publicUrl.includes("neon-proxy")
          ? "neon"
          : "supabase"),
      altText: img.altText ?? "",
      isPrimary: img.isPrimary ?? idx === 0,
    }))
  );
  const [isDragOver, setIsDragOver] = useState(false);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  const didMountRef = useRef(false);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    onChangeRef.current?.(images);
  }, [images]);

  const notify = useCallback((updated: StorageImageEntry[]) => {
    setImages(updated);
  }, []);

  const uploadFile = useCallback(
    async (
      file: File,
      localId: string,
      overrideDestination?: StorageDestination,
      batchOffset?: { supabasePlanned: number; neonPlanned: number }
    ): Promise<StorageProvider | null> => {
      const maxBytes = maxFileSizeMb * 1024 * 1024;
      const targetDest = overrideDestination ?? destination;

      const patch = (partial: Partial<StorageImageEntry>) =>
        setImages((prev) =>
          prev.map((img) => (img.localId === localId ? { ...img, ...partial } : img))
        );

      try {
        patch({ status: "converting", progress: 5, errorMessage: undefined });

        let uploadReady = file;
        let uploadType: string = file.type;
        if (!file.type.includes("webp")) {
          const result = await convertFileToWebP(file);
          if (result.converted) {
            uploadReady = result.file;
            uploadType = "image/webp";
          }
        }

        if (uploadReady.size > maxBytes) {
          patch({
            status: "error",
            errorMessage: `File too large (${(uploadReady.size / 1024 / 1024).toFixed(1)} MB). Max ${maxFileSizeMb} MB.`,
          });
          return null;
        }

        const contentType = uploadType || "image/webp";
        patch({ status: "uploading", progress: 15, fileSize: uploadReady.size });

        const presignRes = await fetch("/api/storage/presign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contentType,
            folder,
            entityId,
            productCategory,
            fileSizeHint: uploadReady.size,
            destination: targetDest,
            batchOffset,
          }),
        });

        const presignData = await presignRes.json();
        if (!presignRes.ok || !presignData.success) {
          throw new Error(presignData.error ?? "Failed to get upload URL.");
        }

        const {
          presignedUrl,
          objectKey,
          publicUrl,
          provider,
          bucket,
        }: {
          presignedUrl: string;
          objectKey: string;
          publicUrl: string;
          provider: StorageProvider;
          bucket: string;
        } = presignData;

        patch({ progress: 25, provider, bucket });

        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          activeXhrs.current.set(localId, xhr);
          xhr.open("PUT", presignedUrl);
          xhr.setRequestHeader("Content-Type", contentType);
          if (provider === "supabase") {
            xhr.setRequestHeader("x-upsert", "false");
          }

          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) {
              const pct = Math.round(25 + (e.loaded / e.total) * 65);
              patch({ progress: pct });
            }
          };

          xhr.onload = () => {
            activeXhrs.current.delete(localId);
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve();
            } else {
              reject(new Error(`${provider.toUpperCase()} upload failed: HTTP ${xhr.status}`));
            }
          };

          xhr.onerror = () => {
            activeXhrs.current.delete(localId);
            reject(new Error(`Network error uploading to ${provider.toUpperCase()}.`));
          };

          xhr.onabort = () => {
            activeXhrs.current.delete(localId);
            reject(new Error("Upload cancelled."));
          };

          xhr.send(uploadReady);
        });

        // Register metadata in Supabase PostgreSQL (non-blocking if tables not yet created)
        await fetch("/api/storage/metadata", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assetType: folder === "products" ? "product" : folder === "collections" ? "collection" : folder === "banners" ? "banner" : "general",
            entityId,
            provider,
            bucket,
            objectKey,
            publicUrl,
            fileName: uploadReady.name,
            mimeType: contentType,
            fileSize: uploadReady.size,
            altText: "",
            isPrimary: false,
          }),
        }).catch(() => {});

        setImages((prev) =>
          prev.map((img) =>
            img.localId === localId
              ? {
                  ...img,
                  status: "done" as UploadStatus,
                  progress: 100,
                  storagePath: objectKey,
                  publicUrl,
                  previewUrl: publicUrl,
                  provider,
                  bucket,
                  fileSize: uploadReady.size,
                }
              : img
          )
        );

        return provider;
      } catch (err: unknown) {
        patch({
          status: "error",
          progress: 0,
          errorMessage: err instanceof Error ? err.message : "Upload failed.",
        });
        return null;
      }
    },
    [destination, folder, entityId, productCategory, maxFileSizeMb, onChange]
  );

  const addFiles = useCallback(
    async (files: File[]) => {
      const remaining = maxImages - images.length;
      if (remaining <= 0) return;

      const toProcess = files
        .filter(
          (f) =>
            f.type.startsWith("image/") &&
            !f.type.includes("gif") &&
            !f.type.includes("svg")
        )
        .slice(0, remaining);

      if (toProcess.length === 0) return;

      const newEntries: StorageImageEntry[] = toProcess.map((file, idx) => ({
        localId: uid(),
        file,
        previewUrl: URL.createObjectURL(file),
        progress: 0,
        status: "idle" as UploadStatus,
        fileSize: file.size,
        altText: "",
        isPrimary: images.length === 0 && idx === 0,
      }));

      setImages((prev) => [...prev, ...newEntries]);

      let supabasePlanned = 0;
      let neonPlanned = 0;
      for (const entry of newEntries) {
        const chosen = await uploadFile(entry.file!, entry.localId, destination, {
          supabasePlanned,
          neonPlanned,
        });
        if (chosen === "supabase") supabasePlanned += 1;
        if (chosen === "neon") neonPlanned += 1;
      }
    },
    [images.length, maxImages, uploadFile, destination]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) addFiles(files);
    e.target.value = "";
  };

  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replaceTargetId.current;
    e.target.value = "";
    if (!file || !targetId) return;

    const existing = images.find((i) => i.localId === targetId);
    if (existing?.storagePath && existing?.provider) {
      fetch("/api/storage/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: existing.provider,
          objectKey: existing.storagePath,
          bucket: existing.bucket,
        }),
      }).catch(() => {});
    }

    setImages((prev) =>
      prev.map((img) =>
        img.localId === targetId
          ? {
              ...img,
              file,
              previewUrl: URL.createObjectURL(file),
              status: "idle",
              progress: 0,
              fileSize: file.size,
            }
          : img
      )
    );
    await uploadFile(file, targetId);
  };

  const handleDropZoneDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  const handleDragStart = (idx: number) => { dragItem.current = idx; };
  const handleDragEnterItem = (idx: number) => { dragOverItem.current = idx; };
  const handleDropItem = () => {
    if (dragItem.current === null || dragOverItem.current === null) return;
    if (dragItem.current === dragOverItem.current) return;
    const updated = [...images];
    const [moved] = updated.splice(dragItem.current, 1);
    updated.splice(dragOverItem.current, 0, moved);
    dragItem.current = null;
    dragOverItem.current = null;
    notify(updated);
  };

  const cancelUpload = (localId: string) => {
    const xhr = activeXhrs.current.get(localId);
    if (xhr) xhr.abort();
  };

  const removeImage = async (localId: string) => {
    cancelUpload(localId);
    const img = images.find((i) => i.localId === localId);
    if (img?.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(img.previewUrl);

    if (img?.storagePath) {
      try {
        await fetch("/api/storage/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            provider: img.provider ?? "supabase",
            objectKey: img.storagePath,
            bucket: img.bucket,
          }),
        });
      } catch {}
    }

    const updated = images.filter((i) => i.localId !== localId);
    if (updated.length > 0 && !updated.some((i) => i.isPrimary)) {
      updated[0].isPrimary = true;
    }
    notify(updated);
  };

  const retryUpload = (localId: string, fallbackDest?: StorageDestination) => {
    const img = images.find((i) => i.localId === localId);
    if (img?.file) {
      uploadFile(img.file, localId, fallbackDest);
    }
  };

  const setPrimary = (localId: string) => {
    notify(images.map((img) => ({ ...img, isPrimary: img.localId === localId })));
  };

  const updateAlt = (localId: string, altText: string) => {
    notify(images.map((img) => (img.localId === localId ? { ...img, altText } : img)));
  };

  const canAddMore = images.length < maxImages;
  const doneImages = images.filter((i) => i.status === "done" && i.publicUrl);
  const supabaseDoneCount = doneImages.filter((i) => i.provider === "supabase").length;
  const neonDoneCount = doneImages.filter((i) => i.provider === "neon").length;

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Header & Storage Destination Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label className="block text-xs font-serif uppercase tracking-wider text-stone-300">
            {label}
          </label>
          <span className="text-[10px] font-mono text-stone-500">
            {images.length}/{maxImages} · WebP
          </span>
        </div>

        <div className="flex items-center gap-1.5 bg-[#04160d] border border-stone-800 rounded-xl p-1">
          <Database className="w-3 h-3 text-[#f5b92e] ml-1.5" />
          {(
            [
              { value: "auto", label: "Auto (50/50)" },
              { value: "supabase", label: "Supabase" },
              { value: "neon", label: "Neon" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setDestination(opt.value)}
              className={`px-2 py-1 rounded-lg text-[10px] font-serif uppercase tracking-wider transition-all ${
                destination === opt.value
                  ? "bg-[#e5a110] text-[#04160d] font-bold"
                  : "text-stone-400 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Drop Zone */}
      {canAddMore && (
        <div
          id={dropZoneId}
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDropZoneDrop}
          onClick={() => inputRef.current?.click()}
          className={`relative flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed cursor-pointer transition-all
            ${isDragOver
              ? "border-[#e5a110] bg-[#e5a110]/10 scale-[1.01]"
              : "border-stone-700 hover:border-[#e5a110]/60 bg-black/30 hover:bg-[#e5a110]/5"
            }`}
        >
          <Upload className="w-6 h-6 text-[#f5b92e]" />
          <div className="text-center">
            <p className="text-xs font-serif text-stone-300">
              Drag &amp; drop images here, or{" "}
              <span className="text-[#f5b92e] underline underline-offset-2">browse</span>
            </p>
            <p className="text-[10px] text-stone-500 mt-0.5 font-sans">
              JPG, PNG, WebP, AVIF · Max {maxFileSizeMb} MB · Destination:{" "}
              <span className="text-[#f5b92e] font-semibold">
                {destination === "auto"
                  ? "Automatic 50/50 (Supabase + Neon)"
                  : destination === "supabase"
                  ? "Supabase Storage"
                  : "Neon Object Storage"}
              </span>
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ALLOWED_TYPES.join(",")}
            onChange={handleInputChange}
            className="hidden"
          />
        </div>
      )}

      <input
        ref={replaceInputRef}
        type="file"
        accept={ALLOWED_TYPES.join(",")}
        onChange={handleReplaceFile}
        className="hidden"
      />

      {/* Image Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {images.map((img, idx) => (
            <div
              key={img.localId}
              draggable
              onDragStart={() => handleDragStart(idx)}
              onDragEnter={() => handleDragEnterItem(idx)}
              onDragEnd={handleDropItem}
              onDragOver={(e) => e.preventDefault()}
              className="relative group rounded-xl overflow-hidden border border-stone-700 bg-stone-900 aspect-[3/4] select-none"
            >
              {img.previewUrl ? (
                <Image
                  src={img.previewUrl}
                  alt={img.altText || `Product image ${idx + 1}`}
                  fill
                  className="object-cover"
                  unoptimized={
                    img.previewUrl.startsWith("blob:") ||
                    img.previewUrl.startsWith("/api/")
                  }
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <ImageOff className="w-8 h-8 text-stone-600" />
                </div>
              )}

              {/* Upload overlay */}
              {(img.status === "converting" || img.status === "uploading") && (
                <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-2 p-2">
                  <Loader2 className="w-5 h-5 text-[#f5b92e] animate-spin" />
                  <div className="w-3/4 h-1 bg-stone-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#e5a110] rounded-full transition-all duration-300"
                      style={{ width: `${img.progress}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-stone-300">
                    {img.status === "converting" ? "Converting…" : `${img.progress}%`}
                  </span>
                  <button
                    type="button"
                    onClick={() => cancelUpload(img.localId)}
                    className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-[9px] text-stone-300"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {/* Error overlay with explicit fallback */}
              {img.status === "error" && (
                <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center gap-1.5 p-2">
                  <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                  <p className="text-[10px] text-red-300 text-center leading-tight line-clamp-3">
                    {img.errorMessage ?? "Upload failed"}
                  </p>
                  <div className="flex flex-wrap justify-center gap-1 mt-1">
                    <button
                      type="button"
                      onClick={() => retryUpload(img.localId)}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg bg-stone-700 hover:bg-stone-600 text-[9px] text-stone-200"
                    >
                      <RotateCcw className="w-2.5 h-2.5" /> Retry
                    </button>
                    {destination === "neon" && (
                      <button
                        type="button"
                        onClick={() => retryUpload(img.localId, "supabase")}
                        className="px-2 py-1 rounded-lg bg-emerald-700/80 hover:bg-emerald-600 text-[9px] text-white"
                      >
                        Use Supabase
                      </button>
                    )}
                    {destination === "supabase" && (
                      <button
                        type="button"
                        onClick={() => retryUpload(img.localId, "neon")}
                        className="px-2 py-1 rounded-lg bg-cyan-700/80 hover:bg-cyan-600 text-[9px] text-white"
                      >
                        Use Neon
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Provider & Done badges */}
              <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                {img.status === "done" && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 drop-shadow" />
                )}
                {img.provider && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase tracking-wider shadow ${
                      img.provider === "neon"
                        ? "bg-cyan-500/90 text-slate-950"
                        : "bg-emerald-500/90 text-slate-950"
                    }`}
                  >
                    {img.provider}
                  </span>
                )}
              </div>

              {/* Primary badge */}
              {img.isPrimary && (
                <div className="absolute top-1.5 right-7 bg-[#e5a110] rounded px-1.5 py-0.5 text-[8px] font-serif uppercase tracking-wider text-[#04160d] font-bold">
                  Primary
                </div>
              )}

              {/* Drag handle */}
              <div className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <GripVertical className="w-4 h-4 text-stone-400 cursor-grab" />
              </div>

              {/* Action bar */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-2 translate-y-full group-hover:translate-y-0 transition-transform duration-200">
                {img.fileSize ? (
                  <p className="text-[9px] font-mono text-stone-400 mb-1">
                    {formatBytes(img.fileSize)}
                  </p>
                ) : null}
                <input
                  type="text"
                  value={img.altText}
                  onChange={(e) => updateAlt(img.localId, e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  placeholder="Alt text…"
                  className="w-full px-2 py-1 mb-1.5 bg-black/70 border border-stone-600 rounded text-[10px] text-white placeholder-stone-500 focus:outline-none focus:border-[#e5a110]"
                />
                <div className="flex gap-1">
                  {!img.isPrimary && img.status === "done" && (
                    <button
                      type="button"
                      onClick={() => setPrimary(img.localId)}
                      className="flex-1 flex items-center justify-center gap-1 py-1 rounded bg-[#e5a110]/20 hover:bg-[#e5a110]/40 text-[#f5b92e] text-[9px] font-serif"
                      title="Set Primary"
                    >
                      <Star className="w-2.5 h-2.5" />
                    </button>
                  )}
                  {img.status === "done" && (
                    <button
                      type="button"
                      onClick={() => {
                        replaceTargetId.current = img.localId;
                        replaceInputRef.current?.click();
                      }}
                      className="flex-1 flex items-center justify-center gap-1 py-1 rounded bg-stone-700/70 hover:bg-stone-600 text-stone-200 text-[9px] font-serif"
                      title="Replace"
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(img.localId)}
                    className="flex-1 flex items-center justify-center gap-1 py-1 rounded bg-red-900/40 hover:bg-red-700/60 text-red-300 text-[9px] font-serif"
                    title="Remove"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      {doneImages.length > 0 && (
        <p className="text-[10px] text-emerald-400 font-mono">
          {doneImages.length} image(s) ready · Supabase: {supabaseDoneCount} · Neon: {neonDoneCount}
        </p>
      )}
    </div>
  );
}
