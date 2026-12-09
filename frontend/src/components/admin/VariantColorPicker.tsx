"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Palette, X } from "lucide-react";
import { cn } from "@/lib/utils";

const PRESET_COLORS: Array<{ name: string; hex: string }> = [
  { name: "Blanc", hex: "#FFFFFF" },
  { name: "Crème", hex: "#F5EFE6" },
  { name: "Beige", hex: "#D8C3A5" },
  { name: "Or", hex: "#D99A35" },
  { name: "Bronze", hex: "#8A5A24" },
  { name: "Marron", hex: "#5C3A21" },
  { name: "Noir", hex: "#1F1F1F" },
  { name: "Gris", hex: "#8E8E93" },
  { name: "Rose poudré", hex: "#E8B4BC" },
  { name: "Rouge", hex: "#C83E37" },
  { name: "Terracotta", hex: "#C96A4B" },
  { name: "Orange", hex: "#E88B3A" },
  { name: "Jaune", hex: "#F2C94C" },
  { name: "Vert sauge", hex: "#8FA68B" },
  { name: "Vert forêt", hex: "#2F6B4F" },
  { name: "Bleu ciel", hex: "#7AB3D9" },
  { name: "Bleu marine", hex: "#223A5E" },
  { name: "Lavande", hex: "#9B8CC4" },
];

function isLightHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 180;
}

interface VariantColorPickerProps {
  value: string;
  colorName?: string;
  onChange: (hex: string, presetName?: string) => void;
}

export function VariantColorPicker({
  value,
  colorName,
  onChange,
}: VariantColorPickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const normalized = value.trim().toUpperCase();
  const validHex = /^#[0-9A-F]{6}$/.test(normalized) ? normalized : "";
  const matchedPreset = PRESET_COLORS.find((c) => c.hex.toUpperCase() === validHex);
  const displayLabel = matchedPreset?.name || colorName?.trim() || (validHex ? "Perso" : "Couleur");

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Choisir une couleur (${displayLabel})`}
        className="flex h-10 w-full items-center justify-between gap-2 border border-hairline bg-surface px-2.5 text-xs text-ink transition-colors hover:border-bronze focus:border-bronze focus:outline-none cursor-pointer"
      >
        <span className="flex min-w-0 items-center gap-2">
          {validHex ? (
            <span
              className="h-4.5 w-4.5 shrink-0 rounded-full border border-ink/25 shadow-xs"
              style={{ backgroundColor: validHex }}
              aria-hidden="true"
            />
          ) : (
            <Palette className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
          )}
          <span className="truncate">{displayLabel}</span>
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Palette de couleurs"
          className="absolute start-0 top-full z-50 mt-1.5 w-64 border border-hairline bg-surface p-3 shadow-xl"
        >
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-bronze">
            Palette de couleurs
          </p>

          <div className="grid grid-cols-6 gap-2">
            {PRESET_COLORS.map((swatch) => {
              const selected = validHex === swatch.hex.toUpperCase();
              const light = isLightHex(swatch.hex);
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  title={swatch.name}
                  aria-label={swatch.name}
                  aria-pressed={selected}
                  onClick={() => {
                    onChange(swatch.hex, swatch.name);
                    setOpen(false);
                  }}
                  className={cn(
                    "relative flex h-8 w-8 items-center justify-center rounded-full border transition-transform hover:scale-110 cursor-pointer",
                    selected
                      ? "ring-2 ring-bronze ring-offset-1 border-ink/40"
                      : "border-ink/20"
                  )}
                  style={{ backgroundColor: swatch.hex }}
                >
                  {selected ? (
                    <Check
                      className={cn("h-3.5 w-3.5", light ? "text-ink" : "text-white")}
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-hairline pt-2.5">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink hover:text-bronze">
              <input
                type="color"
                value={validHex || "#D99A35"}
                onChange={(e) => onChange(e.target.value.toUpperCase(), "")}
                className="h-6 w-7 cursor-pointer border border-hairline bg-transparent p-0"
                aria-label="Couleur personnalisée"
              />
              <span>Autre teinte</span>
            </label>

            {validHex ? (
              <button
                type="button"
                onClick={() => {
                  onChange("", "");
                  setOpen(false);
                }}
                className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-danger cursor-pointer"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                <span>Aucune</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
