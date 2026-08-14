"use client";

import { useLayoutEffect, useRef, useState, type RefObject } from "react";

const PLACEHOLDER_TOP = "123";
const PLACEHOLDER_BOTTOM = "ABC";

// Fixed insurance-year label as printed on the physical plate. Update this
// each year when the official Versicherungskennzeichen colour/period rolls over.
const INSURANCE_LABEL = "GDV 2026";

// Digits are uniform width and 3 of them always fit at full size; wide letter
// combos (e.g. "WWW", "ABC") can exceed the plate, so each line measures its
// own rendered width and shrinks just enough to stay inside this budget.
const BASE_FONT_SIZE = 80;
const MAX_TEXT_WIDTH = 160;
const MIN_FONT_SIZE = 40;

interface PlatePreviewProps {
  topText: string;
  bottomText: string;
  className?: string;
}

export function PlatePreview({ topText, bottomText, className }: PlatePreviewProps) {
  const top = topText || PLACEHOLDER_TOP;
  const bottom = bottomText || PLACEHOLDER_BOTTOM;
  const isPlaceholder = !topText && !bottomText;

  const topRef = useRef<SVGTextElement>(null);
  const bottomRef = useRef<SVGTextElement>(null);
  const topFontSize = useFitFontSize(topRef, top);
  const bottomFontSize = useFitFontSize(bottomRef, bottom);

  return (
    <svg
      viewBox="0 0 208 256"
      className={className}
      role="img"
      aria-label={`License plate preview ${top} ${bottom}`}
    >
      <defs>
        <filter id="plate-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodOpacity="0.25" />
        </filter>
      </defs>

      <rect x="3" y="3" width="202" height="250" rx="22" fill="#141414" filter="url(#plate-shadow)" />
      <rect x="17" y="17" width="174" height="222" rx="12" fill="#f7f6f1" />

      <text
        ref={topRef}
        x="104"
        y="115"
        textAnchor="middle"
        fontFamily="var(--font-plate), Arial, sans-serif"
        fontWeight={800}
        fontSize={topFontSize}
        letterSpacing="2"
        fill="#161616"
        opacity={isPlaceholder ? 0.35 : 1}
      >
        {top}
      </text>

      <text
        ref={bottomRef}
        x="104"
        y="199"
        textAnchor="middle"
        fontFamily="var(--font-plate), Arial, sans-serif"
        fontWeight={800}
        fontSize={bottomFontSize}
        letterSpacing="2"
        fill="#161616"
        opacity={isPlaceholder ? 0.35 : 1}
      >
        {bottom}
      </text>

      <text
        x="104"
        y="228"
        textAnchor="middle"
        fontFamily="Arial, sans-serif"
        fontWeight={600}
        fontSize="10"
        letterSpacing="1.5"
        fill="#3a3a3a"
      >
        {INSURANCE_LABEL}
      </text>
    </svg>
  );
}

function useFitFontSize(ref: RefObject<SVGTextElement | null>, text: string) {
  const [fontSize, setFontSize] = useState(BASE_FONT_SIZE);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const previousFontSize = el.getAttribute("font-size");
    el.setAttribute("font-size", String(BASE_FONT_SIZE));
    const naturalWidth = el.getComputedTextLength();
    if (previousFontSize !== null) el.setAttribute("font-size", previousFontSize);

    const next =
      naturalWidth > MAX_TEXT_WIDTH
        ? Math.max(MIN_FONT_SIZE, BASE_FONT_SIZE * (MAX_TEXT_WIDTH / naturalWidth))
        : BASE_FONT_SIZE;
    setFontSize(Math.round(next * 10) / 10);
  }, [text, ref]);

  return fontSize;
}
