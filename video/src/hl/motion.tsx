/**
 * Gramática de planos para las destacadas (HL) en video. Lienzo 1080×1920.
 * Cada historia es una lista de planos cortos (1–2,5 s). Cada plano muestra una sola cosa:
 * una frase gigante, un elemento de la interfaz en primerísimo plano o una ventana inclinada.
 * Entre planos hay una transición de cámara de 10 frames (0,33 s) con desenfoque de movimiento.
 * La cámara nunca se queda quieta: cada plano deriva (escala y giro leves) mientras dura.
 * Override del dueño (2026-11-27) sobre BRAND_KIT §7: zoom libre, entradas con desenfoque, planos de 1–2,5 s.
 */
import type React from "react";
import { useId } from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BODY, C, DISPLAY } from "./kit";

export const T = 10; // frames de transición entre planos
export const W = 1080;
export const H = 1920;
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const INOUT = Easing.bezier(0.65, 0, 0.35, 1);
export const ease = (f: number, a: number, b: number, from = 0, to = 1, e = OUT) =>
  interpolate(f, [a, b], [from, to], { ...cl, easing: e });

export const ORANGE = "#c0521d";
export const SKY = { bg: "#d9ebf5", fg: "#2a6a91" };
export const PETROL = "#0f5c7a";

/* ---------------- Fondos ---------------- */

const Grano: React.FC<{ o: number }> = ({ o }) => {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: o, mixBlendMode: "overlay" }}>
      <filter id={`n${id}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width={W} height={H} filter={`url(#n${id})`} />
    </svg>
  );
};

/** Oscuro: forest ink con un resplandor que respira y textura de grano (DR75). */
export const Oscuro: React.FC<{ glow?: { x: number; y: number }; tint?: string }> = ({ glow = { x: 540, y: 1700 }, tint = C.forest }) => {
  const f = useCurrentFrame();
  const r = 900 + Math.sin(f / 22) * 60;
  return (
    <AbsoluteFill style={{ backgroundColor: "#082a20", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: glow.x - r,
          top: glow.y - r,
          width: r * 2,
          height: r * 2,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${tint} 0%, ${tint}aa 22%, ${C.forestInk}00 62%)`,
          opacity: 0.85,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: glow.x - 600 + Math.sin(f / 30) * 60,
          top: glow.y - 260,
          width: 1200,
          height: 520,
          borderRadius: "50%",
          background: `radial-gradient(ellipse, ${C.gold}30 0%, ${C.gold}00 70%)`,
        }}
      />
      <Grano o={0.18} />
    </AbsoluteFill>
  );
};

/** Claro: crema con manchas suaves de menta y manteca que derivan. */
export const Claro: React.FC<{ a?: string; b?: string }> = ({ a = C.mint, b = C.butter }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: C.cream, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: -300 + Math.sin(f / 40) * 60,
          top: 1250 + Math.cos(f / 35) * 40,
          width: 1100,
          height: 1100,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${a} 0%, ${a}00 65%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 420 + Math.cos(f / 45) * 50,
          top: -350 + Math.sin(f / 38) * 40,
          width: 1000,
          height: 1000,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${b} 0%, ${b}00 65%)`,
        }}
      />
      <Grano o={0.1} />
    </AbsoluteFill>
  );
};

/* ---------------- Planos y transiciones ---------------- */

export type Mov = "up" | "down" | "left" | "right" | "in" | "out" | "story";
export type Plano = { at: number; bg: "oscuro" | "claro"; render: (f: number) => React.ReactNode; exit?: Mov; drift?: number };

/** Transformación de una capa para una transición; e va de 0 a 1. `entra` = la capa que llega. */
const capa = (mov: Mov, e: number, entra: boolean) => {
  const s = Math.sin(Math.PI * e); // velocidad: máxima a mitad de la transición
  switch (mov) {
    case "up":
      return { t: `translateY(${(entra ? 1 - e : -e) * H}px)`, blur: [0, s * 70], o: 1 };
    case "down":
      return { t: `translateY(${(entra ? e - 1 : e) * H}px)`, blur: [0, s * 70], o: 1 };
    case "left":
      return { t: `translateX(${(entra ? 1 - e : -e) * W}px)`, blur: [s * 70, 0], o: 1 };
    case "right":
      return { t: `translateX(${(entra ? e - 1 : e) * W}px)`, blur: [s * 70, 0], o: 1 };
    case "in":
      return entra
        ? { t: `scale(${0.7 + 0.3 * e})`, blur: [(1 - e) * 26, (1 - e) * 26], o: Math.min(1, e * 1.8) }
        : { t: `scale(${1 + 2.2 * e * e})`, blur: [e * 30, e * 30], o: 1 };
    case "out":
      return entra
        ? { t: `scale(${1.6 - 0.6 * e})`, blur: [(1 - e) * 26, (1 - e) * 26], o: Math.min(1, e * 1.8) }
        : { t: `scale(${1 - 0.35 * e})`, blur: [e * 20, e * 20], o: 1 - e };
    case "story":
      return entra
        ? { t: `translateX(${(1 - e) * 380}px)`, blur: [(1 - e) * 60, 0], o: e }
        : { t: `translateX(${-e * 380}px)`, blur: [e * 60, 0], o: 1 - e };
  }
};

const Capa: React.FC<{ tr: string; blur: number[]; o: number; children: React.ReactNode }> = ({ tr, blur, o, children }) => {
  const id = useId().replace(/:/g, "");
  const on = blur[0] + blur[1] > 0.4;
  return (
    <AbsoluteFill style={{ transform: tr, opacity: o, filter: on ? `url(#b${id})` : undefined }}>
      {on ? (
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <filter id={`b${id}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation={`${blur[0].toFixed(1)} ${blur[1].toFixed(1)}`} />
          </filter>
        </svg>
      ) : null}
      {children}
    </AbsoluteFill>
  );
};

/**
 * Historia: renderiza la lista de planos. El plano k es visible de `at_k` a `at_{k+1}+T`.
 * Entra con el movimiento de salida del plano anterior. El primero entra y el último sale con «story».
 * Los cues de cada plano son frames absolutos de la historia.
 */
export const Historia: React.FC<{ planos: Plano[]; base: string }> = ({ planos, base }) => {
  const f = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: base }}>
      {planos.map((p, k) => {
        const next = planos[k + 1];
        const fin = next ? next.at + T : D;
        if (f < p.at || f >= fin) return null;
        const prev = planos[k - 1];
        const movIn: Mov = prev ? (prev.exit ?? "up") : "story";
        const movOut: Mov = next ? (p.exit ?? "up") : "story";
        const startIn = prev ? p.at : 0;
        const eIn = ease(f, startIn, startIn + T, 0, 1, INOUT);
        const outA = next ? next.at : D - T;
        const eOut = ease(f, outA, outA + T, 0, 1, INOUT);
        const a = f < startIn + T ? capa(movIn, eIn, true) : null;
        const b = f >= outA ? capa(movOut, eOut, false) : null;
        const tr = [a?.t, b?.t].filter(Boolean).join(" ") || "none";
        const blur = [(a?.blur[0] ?? 0) + (b?.blur[0] ?? 0), (a?.blur[1] ?? 0) + (b?.blur[1] ?? 0)];
        const o = (a?.o ?? 1) * (b?.o ?? 1);
        // Deriva: el plano nunca está quieto.
        const d = p.drift ?? 0.05;
        const z = interpolate(f, [p.at, fin], [1, 1 + d], cl);
        return (
          <Capa key={k} tr={tr} blur={blur} o={o}>
            {p.bg === "oscuro" ? <Oscuro /> : <Claro />}
            <AbsoluteFill style={{ transform: `scale(${z})` }}>{p.render(f)}</AbsoluteFill>
          </Capa>
        );
      })}
    </AbsoluteFill>
  );
};

/* ---------------- Tipografía cinética ---------------- */

/**
 * Frase gigante centrada. `lines` = palabras por línea. `at` = frame de entrada de cada palabra (en orden).
 * Cada palabra entra desenfocada, desde abajo y algo más grande, y se asienta en 9 frames.
 * `hl` = índices (planos, en orden) que van en color de acento; `under` = índice con subrayado que se dibuja.
 */
export const Frase: React.FC<{
  lines: string[][];
  at: number[];
  size: number;
  y?: number;
  dark?: boolean;
  hl?: number[];
  under?: number;
  font?: "display" | "body";
  color?: string;
  track?: number;
}> = ({ lines, at, size, y = 960, dark, hl = [], under, font = "display", color, track }) => {
  const f = useCurrentFrame();
  const fg = color ?? (dark ? C.paper : C.ink);
  const acc = dark ? C.gold : C.forest;
  let k = -1;
  return (
    <div
      style={{
        position: "absolute",
        left: 40,
        right: 40,
        top: y,
        transform: "translateY(-50%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: size * 0.02,
        fontFamily: font === "display" ? DISPLAY : BODY,
        fontWeight: font === "display" ? 800 : 600,
        fontSize: size,
        lineHeight: 0.98,
        letterSpacing: "-0.035em",
        color: fg,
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
            const u = ease(f, s + 6, s + 16, 0, 1, INOUT);
            return (
              <span
                key={i}
                style={{
                  position: "relative",
                  display: "inline-block",
                  opacity: e,
                  filter: e < 0.99 ? `blur(${(1 - e) * 22}px)` : undefined,
                  transform: `translateY(${(1 - e) * size * 0.35}px) scale(${1.14 - 0.14 * e})`,
                  color: hl.includes(i) ? acc : undefined,
                  // «track»: la palabra se estira (letras que se separan), como algo que queda lejos.
                  letterSpacing: track === i ? `${interpolate(f, [s, s + 36], [-0.04, 0.16], { ...cl, easing: OUT })}em` : undefined,
                }}
              >
                {w}
                {under === i ? (
                  <span
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: -size * 0.04,
                      height: size * 0.09,
                      borderRadius: size,
                      background: C.gold,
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

/** Texto que se escribe letra por letra, con cursor de texto. */
export const Tipeo: React.FC<{ text: string; at: number; cps?: number; size: number; y: number; dark?: boolean; o?: number }> = ({
  text,
  at,
  cps = 1.4,
  size,
  y,
  dark,
  o = 1,
}) => {
  const f = useCurrentFrame();
  const n = Math.max(0, Math.min(text.length, Math.floor((f - at) * cps)));
  const blink = Math.floor(f / 8) % 2 === 0 || n < text.length;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: y,
        transform: "translateY(-50%)",
        textAlign: "center",
        fontFamily: DISPLAY,
        fontWeight: 800,
        fontSize: size,
        letterSpacing: "-0.03em",
        color: dark ? C.paper : C.ink,
        opacity: f < at ? 0 : o,
      }}
    >
      {text.slice(0, n)}
      <span style={{ display: "inline-block", width: size * 0.06, height: size * 0.9, marginLeft: size * 0.04, verticalAlign: "-0.1em", background: dark ? C.gold : C.forest, opacity: blink ? 1 : 0 }} />
    </div>
  );
};

/* ---------------- Interfaz ---------------- */

/** Ventana de navegador inclinada en 3D con un recorte de una captura de escritorio (2880 px de ancho). */
export const Ventana3D: React.FC<{
  src: string;
  crop: { x: number; y: number; w: number; h: number };
  width: number;
  cx: number;
  cy: number;
  rot: [number, number, number];
  rot2?: [number, number, number];
  span?: [number, number];
  srcW?: number;
  blur?: number;
  pixel?: boolean;
  children?: React.ReactNode;
}> = ({ src, crop, width, cx, cy, rot, rot2, span, srcW = 2880, blur, pixel, children }) => {
  const f = useCurrentFrame();
  const k = width / crop.w;
  const h = crop.h * k;
  const e = span ? ease(f, span[0], span[1], 0, 1, INOUT) : 0;
  const r = rot2 ? rot.map((v, i) => v + (rot2[i] - v) * e) : rot;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2200, perspectiveOrigin: `${cx}px ${cy}px` }}>
      <div
        style={{
          position: "absolute",
          left: cx - width / 2,
          top: cy - h / 2 - 22,
          width,
          height: h + 44,
          borderRadius: 26,
          overflow: "hidden",
          background: C.paper,
          boxShadow: "0 60px 120px rgba(12,58,44,0.28), 0 12px 30px rgba(12,58,44,0.18)",
          transform: `rotateX(${r[0]}deg) rotateY(${r[1]}deg) rotateZ(${r[2]}deg)`,
          filter: blur ? `blur(${blur}px)` : undefined,
        }}
      >
        <div style={{ height: 44, background: C.cream2, display: "flex", alignItems: "center", gap: 10, paddingLeft: 20 }}>
          {["#e8a598", "#ecd08d", "#a9d1b6"].map((c) => (
            <span key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />
          ))}
        </div>
        <div style={{ position: "relative", width, height: h, overflow: "hidden" }}>
          <Img
            src={staticFile(src)}
            style={{ position: "absolute", left: -crop.x * k, top: -crop.y * k, width: srcW * k, imageRendering: pixel ? "pixelated" : undefined }}
          />
          {children}
        </div>
      </div>
    </div>
  );
};

/** Puntero del sistema que viaja por `path` y hace clic en `clicks`. */
export const Puntero: React.FC<{ path: { f: number; x: number; y: number }[]; clicks?: number[]; size?: number }> = ({ path, clicks = [], size = 92 }) => {
  const f = useCurrentFrame();
  if (f < path[0].f - 4) return null;
  const fs = path.map((p) => p.f);
  const x = interpolate(f, fs, path.map((p) => p.x), { ...cl, easing: INOUT });
  const y = interpolate(f, fs, path.map((p) => p.y), { ...cl, easing: INOUT });
  const c = clicks.find((c) => f >= c - 3 && f < c + 18);
  const press = c !== undefined ? (f < c + 3 ? ease(f, c - 3, c) : 1 - ease(f, c + 3, c + 8)) : 0;
  const rip = c !== undefined ? ease(f, c, c + 18) : 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: ease(f, path[0].f - 4, path[0].f + 2) }}>
      {c !== undefined ? (
        <div
          style={{
            position: "absolute",
            left: -size,
            top: -size,
            width: size * 2,
            height: size * 2,
            borderRadius: "50%",
            border: `6px solid ${C.gold}`,
            transform: `scale(${0.2 + rip * 0.9})`,
            opacity: 1 - rip,
          }}
        />
      ) : null}
      <svg width={size} height={size} viewBox="0 0 32 32" style={{ transform: `scale(${1 - press * 0.18})`, transformOrigin: "4px 3px", filter: "drop-shadow(0 6px 10px rgba(0,0,0,.28))" }}>
        <path d="M4 3 L4 25 L10 19.5 L14 28.5 L18 26.8 L14.2 18 L22 18 Z" fill={C.ink} stroke={C.paper} strokeWidth={2.2} strokeLinejoin="round" />
      </svg>
    </div>
  );
};

/** Aparición elástica para piezas de interfaz (escala desde 0,6 con desenfoque). */
export const pop = (f: number, at: number) => {
  const e = ease(f, at, at + 12);
  const over = Math.sin(Math.min(1, Math.max(0, (f - at) / 14)) * Math.PI) * 0.06;
  return {
    opacity: ease(f, at, at + 5),
    transform: `scale(${0.6 + 0.4 * e + over})`,
    filter: e < 0.98 ? `blur(${(1 - e) * 14}px)` : undefined,
  } as React.CSSProperties;
};

/** Tilde dibujada en un círculo (forest o dorado). */
export const Tilde: React.FC<{ at: number; size: number; color?: string; fg?: string; ring?: boolean }> = ({ at, size, color = C.forest, fg = C.paper, ring }) => {
  const f = useCurrentFrame();
  const c = ease(f, at, at + 10);
  const d = ease(f, at + 5, at + 16, 0, 1, INOUT);
  const burst = ease(f, at + 4, at + 24);
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      {ring ? (
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: `${size * 0.05}px solid ${C.gold}`, transform: `scale(${1 + burst * 0.9})`, opacity: f < at + 4 ? 0 : 1 - burst }} />
      ) : null}
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: `scale(${c})` }}>
        <circle cx={50} cy={50} r={50} fill={color} />
        <path d="M28 52 L44 67 L73 36" fill="none" stroke={fg} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={70} strokeDashoffset={70 * (1 - d)} />
      </svg>
    </div>
  );
};

/**
 * Pastilla (chip) de filtro como en la app. Selección según chip-grid-single-select-blackout (video-shotcraft):
 * un frame de presión gris, relleno lineal en 5 frames, rebote 1→1,04→1 en 9 frames.
 * `dim`: desde ese frame la pastilla baja al 18 % sin moverse (no elegida).
 */
export const Chip: React.FC<{ label: string; on?: number; dim?: number; size?: number; style?: React.CSSProperties }> = ({ label, on, dim, size = 54, style }) => {
  const f = useCurrentFrame();
  const fill = on !== undefined ? interpolate(f, [on + 1, on + 6], [0, 1], cl) : 0;
  const pr = on !== undefined ? interpolate(f, [on + 1, on + 10], [0, 1], cl) : 0;
  const press = on !== undefined && f === on;
  const o = dim !== undefined ? interpolate(f, [dim + 1, dim + 10], [1, 0.18], { ...cl, easing: OUT }) : 1;
  const mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * fill)).join(",")})`;
  return (
    <div
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        gap: size * 0.3 * fill,
        padding: `${size * 0.42}px ${size * 0.75}px`,
        borderRadius: 999,
        fontFamily: BODY,
        fontWeight: 600,
        fontSize: size,
        whiteSpace: "nowrap",
        background: mix([255, 253, 248], [31, 125, 92]),
        color: mix([29, 39, 34], [255, 253, 248]),
        border: `3px solid ${fill > 0.5 ? C.forest : "#ded4c2"}`,
        boxShadow: `0 ${24 + fill * 16}px ${50 + fill * 30}px rgba(12,58,44,${0.16 + fill * 0.14})`,
        transform: `scale(${1 + Math.sin(pr * Math.PI) * 0.04})`,
        opacity: o,
        overflow: "hidden",
        ...style,
      }}
    >
      {on !== undefined ? (
        <svg width={size * 0.8 * fill} height={size * 0.8} viewBox="0 0 24 24" style={{ flex: "none" }}>
          <path d="M5 12.5 L10 17 L19 7.5" fill="none" stroke={C.paper} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
      {label}
      {press ? <div style={{ position: "absolute", inset: 0, background: "rgba(120,128,146,.5)" }} /> : null}
    </div>
  );
};

/**
 * Empujón de cámara (crash-zoom-punch, video-shotcraft): se retrae un 3 %, empuja en 6 frames hacia (cx, cy),
 * frena con un temblor que se apaga (14 px·e^(−t/1,8), 6 frames) y un destello dorado de 8 frames.
 * Usarlo como máximo tres veces en todo el video (aesthetic-rules R4).
 */
export const Empujon: React.FC<{ at: number; cx: number; cy: number; zoom?: number; children: React.ReactNode }> = ({ at, cx, cy, zoom = 1.16, children }) => {
  const f = useCurrentFrame();
  const back = interpolate(f, [at - 14, at - 6], [1, 0.97], { ...cl, easing: OUT });
  const push = interpolate(f, [at - 6, at], [0, 1], { ...cl, easing: Easing.in(Easing.cubic) });
  const z = f < at - 6 ? back : 0.97 + (zoom - 0.97) * push;
  const t = f - at;
  const amp = t >= 0 && t < 7 ? 14 * Math.exp(-t / 1.8) : 0;
  const dx = amp * Math.sin(t * 2.7);
  const dy = amp * Math.cos(t * 3.3) * 0.6;
  const blur = f >= at - 6 && f < at ? Math.sin(push * Math.PI) * 5 : 0;
  const flash = t >= 0 ? Math.exp(-t / 3) : 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transformOrigin: `${cx}px ${cy}px`, transform: `translate(${dx}px, ${dy}px) scale(${z})`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ pointerEvents: "none", background: `radial-gradient(circle at ${cx}px ${cy}px, ${C.gold}88 0%, ${C.gold}00 55%)`, opacity: t >= 0 && t < 12 ? flash : 0, mixBlendMode: "screen" }} />
    </AbsoluteFill>
  );
};

/** Palabra en ranura: cambia a la siguiente con un giro vertical, como una tragamonedas (pill-slot-cycle). */
export const Ranura: React.FC<{ words: { t: string; at: number }[]; size: number; y: number; dark?: boolean; pill?: boolean }> = ({ words, size, y, dark, pill }) => {
  const f = useCurrentFrame();
  const k = Math.max(0, words.filter((w) => f >= w.at).length - 1);
  const h = size * 1.15;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, transform: "translateY(-50%)", display: "flex", justifyContent: "center", opacity: ease(f, words[0].at - 4, words[0].at + 4) }}>
      <div style={{ height: h, overflow: "hidden", padding: pill ? `0 ${size * 0.5}px` : 0, borderRadius: 999, background: pill ? (dark ? C.gold : C.forest) : undefined }}>
        <div style={{ transform: `translateY(${-words.reduce((acc, w, i) => acc + (i > 0 ? ease(f, w.at - 2, w.at + 8, 0, 1, INOUT) : 0), 0) * h}px)` }}>
          {words.map((w, i) => (
            <div
              key={i}
              style={{
                height: h,
                lineHeight: `${h}px`,
                textAlign: "center",
                fontFamily: DISPLAY,
                fontWeight: 800,
                fontSize: size,
                letterSpacing: "-0.035em",
                color: pill ? (dark ? C.forestInk : C.paper) : dark ? C.paper : C.ink,
                opacity: i === k ? 1 : 0.35,
              }}
            >
              {w.t}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- Cámara sobre una captura ---------------- */

/** Parada de cámara: llega en `at` (en `mov` frames) y queda. (x, y) = centro y w = ancho visible, en unidades de la captura. */
export type Parada = { at: number; x: number; y: number; w: number };

/**
 * Ventana con una captura que se recorre con paradas de cámara (paneo + zoom con desenfoque direccional).
 * La imagen se dibuja con ancho `srcW` unidades (la resolución real puede ser mayor); `children` van en esas unidades.
 */
export const Camara: React.FC<{
  src: string;
  srcW: number;
  srcH: number;
  view: { cx: number; cy: number; width: number; height: number };
  paradas: Parada[];
  mov?: number;
  at?: number;
  rot?: [number, number];
  children?: React.ReactNode;
}> = ({ src, srcW, srcH, view, paradas, mov = 9, at, rot, children }) => {
  const f = useCurrentFrame();
  const uid = useId().replace(/:/g, "");
  const estado = (fr: number) => {
    let k = 0;
    for (let i = 1; i < paradas.length; i++) if (fr >= paradas[i].at) k = i;
    const b = paradas[k];
    const a = paradas[Math.max(0, k - 1)];
    const p = k === 0 ? 1 : ease(fr, b.at, b.at + mov, 0, 1, INOUT);
    const sa = Math.log(view.width / a.w);
    const sb = Math.log(view.width / b.w);
    const s = Math.exp(sa + (sb - sa) * p) * (1 + Math.max(0, fr - paradas[0].at) * 0.0007); // respiración: la cámara nunca se queda quieta
    const x = a.x + (b.x - a.x) * p;
    const y = a.y + (b.y - a.y) * p;
    return { s, tx: view.width / 2 - x * s, ty: view.height / 2 - y * s };
  };
  const cur = estado(f);
  const prev = estado(f - 1);
  const dz = Math.abs(Math.log(cur.s / prev.s)) * 140;
  const bx = Math.min(60, Math.abs(cur.tx - prev.tx) * 0.6 + dz);
  const by = Math.min(60, Math.abs(cur.ty - prev.ty) * 0.6 + dz);
  const on = bx + by > 0.5;
  const p = at === undefined ? null : pop(f, at);
  const rx = rot ? rot[0] : 0;
  const ry = rot ? rot[1] : 0;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2200, perspectiveOrigin: `${view.cx}px ${view.cy}px` }}>
      <div
        style={{
          position: "absolute",
          left: view.cx - view.width / 2,
          top: view.cy - view.height / 2 - 22,
          width: view.width,
          height: view.height + 44,
          borderRadius: 26,
          overflow: "hidden",
          background: C.paper,
          boxShadow: "0 60px 120px rgba(12,58,44,0.3), 0 12px 30px rgba(12,58,44,0.18)",
          opacity: p?.opacity,
          transform: `rotateX(${rx}deg) rotateY(${ry}deg) ${p?.transform ?? ""}`,
          filter: p?.filter,
        }}
      >
        <div style={{ height: 44, background: C.cream2, display: "flex", alignItems: "center", gap: 10, paddingLeft: 20 }}>
          {["#e8a598", "#ecd08d", "#a9d1b6"].map((c) => (
            <span key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />
          ))}
        </div>
        <div style={{ position: "relative", width: view.width, height: view.height, overflow: "hidden" }}>
          {on ? (
            <svg width={0} height={0} style={{ position: "absolute" }}>
              <filter id={`cam${uid}`} x="-10%" y="-10%" width="120%" height="120%">
                <feGaussianBlur stdDeviation={`${bx.toFixed(1)} ${by.toFixed(1)}`} />
              </filter>
            </svg>
          ) : null}
          <div style={{ position: "absolute", left: 0, top: 0, width: srcW, height: srcH, transformOrigin: "0 0", transform: `translate(${cur.tx}px, ${cur.ty}px) scale(${cur.s})`, filter: on ? `url(#cam${uid})` : undefined }}>
            <Img src={staticFile(src)} style={{ width: srcW, height: srcH, display: "block" }} />
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
