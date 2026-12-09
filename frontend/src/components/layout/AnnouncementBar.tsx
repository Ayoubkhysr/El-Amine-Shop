"use client";

import { Sparkles } from "lucide-react";

interface AnnouncementBarProps {
  enabled: boolean;
  text: string;
}

export function AnnouncementBar({ enabled, text }: AnnouncementBarProps) {
  if (!enabled || !text.trim()) {
    return null;
  }

  const messages = text
    .split("|")
    .map((m) => m.trim())
    .filter(Boolean);

  if (messages.length === 0) return null;

  // Repeat inside each half so even 2 short messages fill wide 1280px+ screens smoothly
  const repeatedMessages = [...messages, ...messages, ...messages];

  return (
    <div
      role="region"
      aria-label="Annonces de la boutique"
      className="relative overflow-hidden border-b border-gold-deep/25 bg-ink text-cream"
    >
      <div className="py-2 text-xs sm:text-[13px] font-medium tracking-wide">
        <div className="announcement-track">
          {[0, 1].map((loopIndex) => (
            <div
              key={loopIndex}
              aria-hidden={loopIndex === 1}
              className="flex shrink-0 items-center gap-12 pe-12"
            >
              {repeatedMessages.map((msg, idx) => (
                <span
                  key={`${loopIndex}-${idx}`}
                  className="inline-flex items-center gap-3 whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5 text-gold shrink-0" aria-hidden="true" />
                  <span>{msg}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
