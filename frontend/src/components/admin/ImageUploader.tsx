"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Loader2, Trash2, Upload } from "lucide-react";
import { uploadAdminImage } from "@/lib/services/admin.service";
import { ApiClientError } from "@/lib/api-client";

interface ImageUploaderProps {
  value: string | null;
  onChange: (url: string | null) => void;
  label?: string;
}

export function ImageUploader({
  value,
  onChange,
  label = "Téléverser une image (JPG, PNG, WebP — 5 Mo max)",
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      const uploaded = await uploadAdminImage(file);
      onChange(uploaded.url);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Échec du téléversement de l'image."
      );
    } finally {
      setIsUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={handleFileChange}
        className="sr-only"
      />

      {value ? (
        <div className="flex items-center gap-4 border border-hairline bg-cream p-3">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden bg-subtle border border-hairline">
            <Image src={value} alt="Aperçu" fill sizes="80px" className="object-cover" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-10 items-center gap-2 border border-hairline bg-surface px-3.5 text-xs font-semibold text-ink hover:border-bronze cursor-pointer"
            >
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5 text-bronze" />
              )}
              <span>Remplacer</span>
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex min-h-10 items-center gap-1.5 border border-danger/30 bg-danger-bg px-3 text-xs font-semibold text-danger cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Retirer</span>
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          className="flex min-h-24 w-full flex-col items-center justify-center gap-2 border border-dashed border-bronze/50 bg-cream/60 px-4 py-5 text-center text-xs text-ink-body transition-colors hover:border-bronze hover:bg-cream cursor-pointer"
        >
          {isUploading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin text-bronze" />
              <span>Optimisation WebP en cours...</span>
            </>
          ) : (
            <>
              <Upload className="h-5 w-5 text-bronze" />
              <span className="font-medium text-ink">{label}</span>
              <span className="text-ink-muted">Converti automatiquement en WebP optimisé</span>
            </>
          )}
        </button>
      )}

      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
