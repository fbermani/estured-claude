/**
 * R1: fondo naranja con textura (formas planas + trama + grano, sin degradados de lavado) y titulares palabra por palabra.
 * El titular admite entradas negativas (ya asentado en f=0, para el gancho) y salida hacia arriba.
 */
import type React from "react";
import { AbsoluteFill } from "remotion";
import { C, DISPLAY } from "../../hl/kit";
import { ease, INOUT } from "../../hl/motion";

/** Fases periódicas en la duración del reel (540 f): el último cuadro empalma con el primero. */
const w = (n: number, f: number) => (2 * Math.PI * n * f) / 540;

export const NARANJA = "#c0521d";
/** Centro horizontal de la zona segura (x 0–960). */
export const CX = 510;

export const Grano: React.FC<{ o: number; id: string }> = ({ o, id }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: o, mixBlendMode: "overlay", pointerEvents: "none" }}>
    <filter id={id}>
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} stitchTiles="stitch" seed={7} />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <rect width={1080} height={1920} filter={`url(#${id})`} />
  </svg>
);

/** Naranja de estudiantes: dos tonos planos que derivan lento, una trama de puntos y grano. */
export const FondoNaranja: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ backgroundColor: NARANJA, overflow: "hidden" }}>
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <pattern id="trama" width={36} height={36} patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
          <circle cx={6} cy={6} r={2.4} fill="#fffdf8" opacity={0.07} />
        </pattern>
      </defs>
      <path
        d={`M-80 ${1220 + Math.sin(w(1, f)) * 20} C 240 ${1120 + Math.sin(w(2, f)) * 30}, 620 ${1380 + Math.cos(w(1, f)) * 30}, 1160 ${1210 + Math.sin(w(2, f) + 1) * 20} L1160 2000 L-80 2000 Z`}
        fill="#b44b19"
      />
      <circle cx={900 + Math.sin(w(1, f) + 2) * 30} cy={330 + Math.cos(w(2, f)) * 20} r={300} fill="#c95a24" />
      <circle cx={120 + Math.cos(w(1, f) + 1) * 20} cy={760} r={170} fill="#b84d1a" />
      <rect width={1080} height={1920} fill="url(#trama)" />
    </svg>
    <Grano o={0.28} id="granoN" />
  </AbsoluteFill>
);

/**
 * Titular palabra por palabra. `at` por palabra (puede ser negativo: ya asentada). `out` = frame de salida.
 * `under` = índice con subrayado butter que se dibuja; `hl` = índices en `acc`.
 */
export const Palabras: React.FC<{
  f: number;
  lines: string[][];
  at: number[];
  size: number;
  y: number;
  color?: string;
  acc?: string;
  hl?: number[];
  under?: number[];
  underColor?: string;
  out?: number;
  cx?: number;
  weight?: number;
  font?: string;
}> = ({ f, lines, at, size, y, color = C.paper, acc = C.gold, hl = [], under = [], underColor = C.butter, out, cx = CX, weight = 800, font = DISPLAY }) => {
  let k = -1;
  const x = out === undefined ? 0 : ease(f, out, out + 9, 0, 1, INOUT);
  if (x >= 1) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: cx - 470,
        width: 940,
        top: y,
        transform: `translateY(calc(-50% - ${x * size * 0.6}px))`,
        opacity: 1 - x,
        filter: x > 0.01 ? `blur(${x * 14}px)` : undefined,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: size * 0.04,
        fontFamily: font,
        fontWeight: weight,
        fontSize: size,
        lineHeight: 0.98,
        letterSpacing: "-0.035em",
        color,
        textAlign: "center",
      }}
    >
      {lines.map((ws, li) => (
        <div key={li} style={{ display: "flex", gap: size * 0.24, justifyContent: "center" }}>
          {ws.map((w) => {
            k++;
            const i = k;
            const s = at[Math.min(i, at.length - 1)];
            const e = ease(f, s, s + 9);
            const u = ease(f, s + 6, s + 18, 0, 1, INOUT);
            return (
              <span
                key={i}
                style={{
                  position: "relative",
                  display: "inline-block",
                  opacity: e,
                  filter: e < 0.99 ? `blur(${(1 - e) * 20}px)` : undefined,
                  transform: `translateY(${(1 - e) * size * 0.35}px) scale(${1.14 - 0.14 * e})`,
                  color: hl.includes(i) ? acc : undefined,
                }}
              >
                {w}
                {under.includes(i) ? (
                  <span
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: -size * 0.05,
                      height: size * 0.09,
                      borderRadius: size,
                      background: underColor,
                      transformOrigin: "left center",
                      transform: `scaleX(${u})`,
                    }}
                  />
                ) : null}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};
