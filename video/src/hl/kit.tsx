/**
 * Plantilla de historia (HL) de EstuRed. Lienzo 1080×1920, contenido en los 1080×1420 centrales (y 250–1670).
 * Movimiento según BRAND_KIT §7: entrada 250 ms bezier(0.16,1,0.3,1), transición 400 ms bezier(0.22,0.61,0.36,1),
 * texto palabra por palabra con 70 ms de desfase, solo posición, escala, giro y opacidad.
 */
import type React from "react";
import { AbsoluteFill, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/fonts";
import { BODY, DISPLAY } from "../ig/kit";

export { BODY, DISPLAY };
export const ICONS = "Material Symbols Outlined";
loadFont({ family: ICONS, url: staticFile("fonts/material-symbols-outlined.woff2"), weight: "100 700", format: "woff2" });

export const C = {
  ink: "#1d2722",
  cream: "#fbf6ec",
  cream2: "#f4ecdc",
  paper: "#fffdf8",
  line: "#e8e0d2",
  forest: "#1f7d5c",
  forestInk: "#0c3a2c",
  gold: "#e9b84b",
  butter: "#fbeec3",
  muted: "#5f6c65",
  mint: "#d7efe2",
  peach: "#fde1d2",
} as const;

export const SAFE_X = 72;
export const SAFE_TOP = 250;
export const SAFE_BOTTOM = 1670;

export const EASE_IN = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_MOVE = Easing.bezier(0.22, 0.61, 0.36, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Tema de fondo: crema para las destacadas 1–5, forest oscuro para Fundadoras. */
export type Tema = "crema" | "forest";
const TEMA = {
  crema: { bg: C.cream, a: C.mint, b: C.peach, line: "rgba(31,125,92,0.28)", fg: C.ink, sub: C.muted, accent: C.forest },
  forest: { bg: C.forestInk, a: "#124a39", b: "#10432f", line: "rgba(233,184,75,0.35)", fg: C.paper, sub: C.paper, accent: C.gold },
} as const;
export const tema = (t: Tema) => TEMA[t];

/**
 * Fondo continuo de una destacada: una tira de n historias de ancho con círculos sobre los bordes
 * y una línea ondulada. Cada historia muestra su tramo; la línea se dibuja de izquierda a derecha
 * y sale por el borde derecho a la misma altura con que entra la historia siguiente.
 */
export const Fondo: React.FC<{ t: Tema; i: number; n: number }> = ({ t, i, n }) => {
  const frame = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const th = TEMA[t];
  const ys = [1560, 1760, 1620, 1780, 1540, 1740, 1600, 1770, 1560, 1750, 1630, 1780];
  let d = `M -20 ${ys[0]}`;
  for (let k = 0; k < n * 2; k++) {
    const x0 = (k * W) / 2;
    const x1 = ((k + 1) * W) / 2;
    d += ` C ${x0 + W / 4} ${ys[k % ys.length]} ${x1 - W / 4} ${ys[(k + 1) % ys.length]} ${x1} ${ys[(k + 1) % ys.length]}`;
  }
  const circles = [];
  for (let k = 0; k <= n; k++) {
    const low = k % 2 === 1;
    circles.push(
      <circle key={k} cx={k * W} cy={low ? 1700 : 210} r={low ? 300 : 230} fill={k % 3 === 0 ? th.b : th.a} />,
    );
  }
  // La línea del tramo propio se dibuja en el primer segundo y medio (el tramo anterior ya está dibujado).
  const drawn = interpolate(frame, [0, 1.5 * fps], [i * W, (i + 1) * W + 40], { ...clamp, easing: EASE_MOVE });
  return (
    <AbsoluteFill style={{ backgroundColor: th.bg, overflow: "hidden" }}>
      <svg
        width={n * W}
        height={H}
        style={{
          position: "absolute",
          left: -i * W,
          top: 0,
          // Deriva lenta: el fondo respira sin distraer.
          translate: `${interpolate(frame, [0, 8 * fps], [0, -24])}px 0px`,
        }}
      >
        {circles}
        <defs>
          <clipPath id={`draw-${i}`}>
            <rect x={-40} y={0} width={drawn + 40} height={H} />
          </clipPath>
        </defs>
        <path d={d} fill="none" stroke={th.line} strokeWidth={6} strokeLinecap="round" clipPath={`url(#draw-${i})`} />
      </svg>
    </AbsoluteFill>
  );
};

/** Titular cinético: palabra por palabra, 70 ms de desfase, 250 ms de entrada. `hl` marca la palabra destacada. */
export const Titular: React.FC<{
  words: string[];
  hl?: number;
  start: number;
  t: Tema;
  top: number;
  size?: number;
}> = ({ words, hl, start, t, top, size = 156 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const th = TEMA[t];
  const stagger = 0.07 * fps;
  const dur = 0.25 * fps;
  return (
    <div
      style={{
        position: "absolute",
        left: SAFE_X,
        right: SAFE_X,
        top,
        fontFamily: DISPLAY,
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1.02,
        letterSpacing: "-0.025em",
        color: th.fg,
        display: "flex",
        flexWrap: "wrap",
        columnGap: "0.24em",
      }}
    >
      {words.map((w, k) => {
        const a = start + k * stagger;
        const isHl = k === hl;
        return (
          <span key={k} style={{ display: "inline-block", overflow: "hidden", paddingBottom: "0.12em", marginBottom: "-0.12em" }}>
            <span
              style={{
                display: "inline-block",
                position: "relative",
                color: isHl ? th.accent : th.fg,
                translate: `0px ${interpolate(frame, [a, a + dur * 1.6], [size * 0.9, 0], { ...clamp, easing: EASE_IN })}px`,
                rotate: `${interpolate(frame, [a, a + dur * 1.6], [6, 0], { ...clamp, easing: EASE_IN })}deg`,
              }}
            >
              {w}
              {isHl ? (
                <svg
                  viewBox="0 0 400 40"
                  preserveAspectRatio="none"
                  style={{ position: "absolute", left: "-2%", bottom: "-0.08em", width: "104%", height: "0.22em", overflow: "visible" }}
                >
                  <path
                    d="M 6 26 C 90 10, 210 8, 394 18"
                    fill="none"
                    stroke={C.gold}
                    strokeWidth={14}
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray={1}
                    strokeDashoffset={interpolate(frame, [a + dur, a + dur + 0.5 * fps], [1, 0], { ...clamp, easing: EASE_MOVE })}
                  />
                </svg>
              ) : null}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/** Texto de apoyo: entra palabra por palabra, más chico y sin rebote. */
export const Apoyo: React.FC<{ text: string; start: number; t: Tema; top: number; size?: number; times?: number[] }> = ({
  text,
  start,
  t,
  top,
  size = 46,
  times,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const th = TEMA[t];
  return (
    <div
      style={{
        position: "absolute",
        left: SAFE_X,
        right: SAFE_X + 40,
        top,
        fontFamily: BODY,
        fontWeight: 500,
        fontSize: size,
        lineHeight: 1.3,
        color: th.sub,
      }}
    >
      {text.split(" ").map((w, k) => {
        // Con `times` cada palabra entra cuando la voz la dice (subtítulo cinético).
        const a = times ? times[k] - 3 : start + k * 0.07 * fps;
        return (
          <span
            key={k}
            style={{
              display: "inline-block",
              marginRight: "0.26em",
              opacity: interpolate(frame, [a, a + 0.25 * fps], [0, 1], clamp),
              translate: `0px ${interpolate(frame, [a, a + 0.25 * fps], [18, 0], { ...clamp, easing: EASE_IN })}px`,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

/**
 * Ventana de escritorio con una captura recortada. La cámara hace zoom con origen fijo en `focus`
 * (coordenadas dentro de la ventana), así el dato queda quieto mientras crece.
 */
export const Ventana: React.FC<{
  src: string;
  crop: { x: number; y: number; w: number; h: number };
  left: number;
  top: number;
  width: number;
  zoom: number;
  focus: { x: number; y: number };
  children?: React.ReactNode;
  /** Capas que crecen con el zoom (anillos, subrayados y velos sobre la captura). */
  inner?: React.ReactNode;
  /** Sin barra de ventana: tarjeta suelta. */
  bare?: boolean;
  srcWidth?: number;
  style?: React.CSSProperties;
}> = ({ src, crop, left, top, width, zoom, focus, children, inner, bare, srcWidth = 2880, style }) => {
  const bar = bare ? 0 : 50;
  const s = width / crop.w;
  const h = crop.h * s;
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width,
        height: h + bar,
        borderRadius: 28,
        overflow: "hidden",
        backgroundColor: C.paper,
        boxShadow: "0 28px 70px rgba(29,39,34,0.18), 0 6px 18px rgba(29,39,34,0.10)",
        ...style,
      }}
    >
      {bare ? null : (
        <div style={{ height: bar, backgroundColor: C.cream2, display: "flex", alignItems: "center", gap: 12, paddingLeft: 26 }}>
          {[0, 1, 2].map((k) => (
            <i key={k} style={{ width: 16, height: 16, borderRadius: 999, backgroundColor: C.line, border: "2px solid #cfc4ae" }} />
          ))}
        </div>
      )}
      <div style={{ position: "relative", width, height: h, overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, scale: String(zoom), transformOrigin: `${focus.x}px ${focus.y}px` }}>
          <Img
            src={staticFile(src)}
            style={{
              position: "absolute",
              left: -crop.x * s,
              top: -crop.y * s,
              width: srcWidth * s,
              maxWidth: "none",
            }}
          />
          {inner}
        </div>
        {children}
      </div>
    </div>
  );
};

/** Chip de filtro con el estilo de la app (borde forest, fondo menta, cruz). */
export const Chip: React.FC<{ label: string; icon?: string; style?: React.CSSProperties }> = ({ label, icon, style }) => (
  <div
    style={{
      position: "absolute",
      display: "flex",
      alignItems: "center",
      gap: 14,
      padding: "14px 30px 14px 22px",
      borderRadius: 999,
      backgroundColor: C.paper,
      border: `3px solid ${C.forest}`,
      color: C.ink,
      fontFamily: BODY,
      fontWeight: 700,
      fontSize: 36,
      lineHeight: 1.1,
      whiteSpace: "nowrap",
      boxShadow: "0 10px 26px rgba(29,39,34,0.16)",
      ...style,
    }}
  >
    <span style={{ fontFamily: ICONS, fontSize: 42, color: C.forest, fontVariationSettings: "'FILL' 1, 'wght' 500" }}>
      {icon ?? "check_circle"}
    </span>
    {label}
  </div>
);

/** Sello dorado: una palabra o dato que cae con giro. */
export const Sello: React.FC<{ text: string; style?: React.CSSProperties }> = ({ text, style }) => (
  <div
    style={{
      position: "absolute",
      padding: "18px 40px",
      borderRadius: 999,
      backgroundColor: C.gold,
      color: C.ink,
      fontFamily: DISPLAY,
      fontWeight: 800,
      fontSize: 64,
      lineHeight: 1,
      letterSpacing: "-0.02em",
      whiteSpace: "nowrap",
      boxShadow: "0 14px 34px rgba(29,39,34,0.22)",
      ...style,
    }}
  >
    {text}
  </div>
);

/** Toque en pantalla: punto que baja y una onda que se abre. `at` en frames. */
export const Toque: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: x - 34,
          top: y - 34,
          width: 68,
          height: 68,
          borderRadius: 999,
          backgroundColor: "rgba(233,184,75,0.55)",
          border: `5px solid ${C.gold}`,
          opacity: interpolate(frame, [at - 0.25 * fps, at, at + 0.5 * fps, at + 0.7 * fps], [0, 1, 1, 0], clamp),
          scale: String(interpolate(frame, [at - 0.25 * fps, at, at + 0.15 * fps], [1.4, 1, 0.85], clamp)),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: x - 34,
          top: y - 34,
          width: 68,
          height: 68,
          borderRadius: 999,
          border: `4px solid ${C.gold}`,
          opacity: interpolate(frame, [at, at + 0.6 * fps], [0.9, 0], clamp),
          scale: String(interpolate(frame, [at, at + 0.6 * fps], [1, 3], { ...clamp, easing: EASE_IN })),
        }}
      />
    </>
  );
};

/* ---------- Sonido ---------- */
export type Sfx = "tap" | "pop" | "whoosh" | "tilde";
const SFX_VOL: Record<Sfx, number> = { tap: 0.55, pop: 0.45, whoosh: 0.32, tilde: 0.5 };

/** Voz, música (unos 17 dB por debajo) y efectos en los frames indicados. */
export const Sonido: React.FC<{ voz: string; musica: string; delay: number; sfx: [Sfx, number][] }> = ({ voz, musica, delay, sfx }) => (
  <>
    <Audio src={staticFile(musica)} volume={0.14} />
    <Sequence from={delay}>
      <Audio src={staticFile(voz)} volume={1} />
    </Sequence>
    {sfx.map(([name, f], k) => (
      <Sequence key={k} from={Math.max(0, Math.round(f))} durationInFrames={30}>
        <Audio src={staticFile(`ig/sfx/${name}.wav`)} volume={SFX_VOL[name]} />
      </Sequence>
    ))}
  </>
);

/** Salida: en los últimos 0,35 s el contenido se desliza a la izquierda, como un pase a la historia siguiente. */
export const Escena: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames: d } = useVideoConfig();
  const a = d - 0.35 * fps;
  return (
    <AbsoluteFill
      style={{
        opacity: interpolate(frame, [a, d - 1], [1, 0], clamp),
        translate: `${interpolate(frame, [a, d - 1], [0, -90], { ...clamp, easing: EASE_MOVE })}px 0px`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** Pastilla de beneficio: ícono relleno y texto, sobre papel o forest. */
export const Beneficio: React.FC<{ icon: string; text: string; dark?: boolean; style?: React.CSSProperties }> = ({ icon, text, dark, style }) => (
  <div
    style={{
      position: "absolute",
      display: "flex",
      alignItems: "center",
      gap: 16,
      padding: "18px 36px 18px 26px",
      borderRadius: 999,
      backgroundColor: dark ? C.forestInk : C.paper,
      color: dark ? C.paper : C.ink,
      border: dark ? "none" : `3px solid ${C.forest}`,
      fontFamily: BODY,
      fontWeight: 700,
      fontSize: 40,
      lineHeight: 1.1,
      whiteSpace: "nowrap",
      boxShadow: "0 14px 34px rgba(29,39,34,0.20)",
      ...style,
    }}
  >
    <span style={{ fontFamily: ICONS, fontSize: 48, color: dark ? C.gold : C.forest, fontVariationSettings: "'FILL' 1" }}>{icon}</span>
    {text}
  </div>
);
