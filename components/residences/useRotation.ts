"use client";

import { useRef, type MouseEvent, type PointerEvent } from "react";

/**
 * Deslizar para cambiar de foto (táctil/lápiz). Poner `touch-pan-y` en el contenedor para no romper el scroll vertical.
 * Devuelve los handlers a esparcir en el contenedor; tras un deslizamiento anula el click siguiente (no abre la ficha por error).
 */
export function useSwipe(onSwipe: (delta: 1 | -1) => void, { threshold = 40 }: { threshold?: number } = {}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      start.current = { x: e.clientX, y: e.clientY };
      swiped.current = false;
    },
    onPointerUp: (e: PointerEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      swiped.current = true;
      window.setTimeout(() => {
        swiped.current = false;
      }, 300);
      onSwipe(dx < 0 ? 1 : -1);
    },
    onPointerCancel: () => {
      start.current = null;
    },
    onClickCapture: (e: MouseEvent) => {
      if (!swiped.current) return;
      swiped.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
