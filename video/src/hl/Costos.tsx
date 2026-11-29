/**
 * Destacada «Costos» (6 historias), en la gramática de planos de «Cómo funciona» (src/hl/motion.tsx).
 * Guion y storyboard aprobados: marketing/instagram/produccion/HL/costos/GUION_v2.md.
 * Voz Santo (ElevenLabs v4, public/hl/voz-santo/costos-*.mp3) con tiempos por palabra de Whisper (src/hl/voz-costos.json).
 * Música original (public/hl/musica/costos-*.wav, receta de scripts/make-hl-music.py), cortes al pulso de 110 BPM, efectos CC0.
 * Capturas reales de staging (public/hl/costos/*.png), sesión de estudiante demo, residencias -demo, sin difuminar nada.
 * Los stickers (cuestionario y link) se agregan en Instagram: su lugar queda libre.
 * La historia 6 (cierre de preapertura) va aparte: al abrir se reemplaza solo esa.
 */
import type React from "react";
import { Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { BODY, C } from "./kit";
import { BrandMark } from "../ui";
import { ease, Frase, Historia, INOUT, type Plano, pop, Puntero, Tilde, Ventana3D } from "./motion";
import voz from "./voz-costos.json";

const BASE = "#082a20";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const IMG = (n: string) => staticFile(`hl/costos/${n}.png`);

/* ---------- Tiempos (misma fórmula que tiempos.ts, sobre voz-costos.json) ---------- */

type Palabra = { text: string; start: number; end: number };
const VOZ = voz as unknown as Record<string, { audio: string; seconds: number; segments: Record<string, Palabra[]> }>;
const FPS = 30;
const DELAY = 0.3;
const TAIL = 1.0;
const PULSO = (FPS * 60) / 110;
const IDS = Object.keys(VOZ).sort();
const duracion = (id: string) => Math.ceil((VOZ[id].seconds + DELAY + TAIL) * FPS);
/** Frame en que la voz empieza la palabra `i` del segmento. */
const cue = (id: string, seg: string, i: number) => Math.round((VOZ[id].segments[seg][i].start + DELAY) * FPS);
const inicio = (id: string) => IDS.slice(0, IDS.indexOf(id)).reduce((a, k) => a + duracion(k), 0);
/** Lleva un corte al pulso más cercano de la pista continua si queda a 4 frames o menos. */
const pulso = (id: string, f: number) => {
  const g = inicio(id) + f;
  const b = Math.round(g / PULSO) * PULSO;
  return Math.abs(b - g) <= 4 ? Math.round(b - inicio(id)) : f;
};
const aTempo = (id: string, planos: Plano[]) => planos.map((p, k) => (k === 0 ? p : { ...p, at: pulso(id, p.at) }));

/* ---------- Sonido (como Como.tsx) ---------- */

const FX = {
  whoosh: { src: "hl/sfx/fs-507466.mp3", vol: 0.32, lag: 9 },
  whoosh2: { src: "hl/sfx/fs-389590.mp3", vol: 0.9, lag: 3 },
  clic: { src: "hl/sfx/fs-629020.mp3", vol: 0.45, lag: 7 },
  campana: { src: "hl/sfx/fs-878601.mp3", vol: 0.7, lag: 4 },
  golpe: { src: "hl/sfx/fs-336495.mp3", vol: 1, lag: 1 },
} as const;
type Fx = keyof typeof FX;

const Sonido: React.FC<{ id: string; planos: Plano[]; fx?: [Fx, number][] }> = ({ id, planos, fx = [] }) => {
  const cortes: [Fx, number][] = planos.slice(1).map((p, k) => [k % 2 ? "whoosh2" : "whoosh", p.at + 5]);
  return (
    <>
      <Audio src={staticFile(`hl/musica/${id}.wav`)} volume={0.13} />
      <Sequence from={Math.round(DELAY * FPS)}>
        <Audio src={staticFile(VOZ[id].audio)} volume={1} />
      </Sequence>
      {[...cortes, ...fx].map(([n, f], k) => {
        const s = FX[n];
        return (
          <Sequence key={k} from={Math.max(0, Math.round(f - s.lag))} durationInFrames={50}>
            <Audio src={staticFile(s.src)} volume={s.vol} />
          </Sequence>
        );
      })}
    </>
  );
};

/** Historia con su voz, música y efectos. */
const Pieza: React.FC<{ id: string; planos: Plano[]; fx?: [Fx, number][] }> = ({ id, planos, fx }) => (
  <>
    <Historia planos={planos} base={BASE} />
    <Sonido id={id} planos={planos} fx={fx} />
  </>
);

/* ---------- Piezas ---------- */

/** Captura en tarjeta flotante, inclinada en 3D, que se asienta. `hi` = franja resaltada (px de la imagen). */
const Tarjeta: React.FC<{
  src: string;
  imgW: number;
  imgH: number;
  width: number;
  cx: number;
  cy: number;
  at: number;
  tilt?: [number, number];
  hi?: { y: number; h: number; at: number; dark?: boolean };
  radius?: number;
}> = ({ src, imgW, imgH, width, cx, cy, at, tilt = [10, -10], hi, radius = 36 }) => {
  const f = useCurrentFrame();
  const k = width / imgW;
  const h = imgH * k;
  const p = pop(f, at);
  const rx = interpolate(f, [at, at + 60], [tilt[0], tilt[0] * 0.25], cl);
  const ry = interpolate(f, [at, at + 60], [tilt[1], tilt[1] * 0.25], cl);
  const e = hi ? ease(f, hi.at, hi.at + 12, 0, 1, INOUT) : 0;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2200 }}>
      <div
        style={{
          position: "absolute",
          left: cx - width / 2,
          top: cy - h / 2 + Math.sin(f / 15) * 6,
          width,
          height: h,
          borderRadius: radius,
          overflow: "hidden",
          background: C.paper,
          boxShadow: "0 60px 120px rgba(0,0,0,.32), 0 12px 30px rgba(0,0,0,.18)",
          opacity: p.opacity,
          filter: p.filter,
          transform: `rotateX(${rx}deg) rotateY(${ry}deg) ${p.transform}`,
        }}
      >
        <Img src={src} style={{ width, display: "block" }} />
      </div>
      {hi ? (
        <div
          style={{
            position: "absolute",
            left: cx - width / 2 - 18,
            top: cy - h / 2 + hi.y * k - 10 + Math.sin(f / 15) * 6,
            width: width + 36,
            height: hi.h * k + 20,
            borderRadius: 30,
            border: `7px solid ${C.gold}`,
            boxShadow: `0 0 ${40 * e}px ${C.gold}`,
            opacity: e,
            transform: `scale(${1.06 - 0.06 * e})`,
          }}
        />
      ) : null}
    </div>
  );
};

/** Tarjeta «¿Quién paga el fee?», rehecha con el copy real de FeePayerCard.tsx (no hay fee pendiente en staging para capturar). */
const QuienPaga: React.FC<{ at: number; click: number }> = ({ at, click }) => {
  const f = useCurrentFrame();
  const p = pop(f, at);
  const press = f >= click - 2 && f < click + 10 ? Math.sin(((f - click + 2) / 12) * Math.PI) : 0;
  const ok = ease(f, click + 4, click + 14);
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2000 }}>
      <div
        style={{
          position: "absolute",
          left: 80,
          width: 920,
          top: 760 + Math.sin(f / 12) * 10,
          borderRadius: 40,
          background: C.paper,
          padding: "60px 56px",
          boxSizing: "border-box",
          boxShadow: "0 60px 120px rgba(12,58,44,.22)",
          opacity: p.opacity,
          filter: p.filter,
          transform: `rotateX(${interpolate(f, [at, at + 50], [14, 4], cl)}deg) rotateY(${interpolate(f, [at, at + 50], [-12, -3], cl)}deg) ${p.transform}`,
          display: "flex",
          gap: 34,
        }}
      >
        <svg width={88} height={88} viewBox="0 0 24 24" style={{ flex: "none" }}>
          <g fill="none" stroke={C.forest} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
            <circle cx={8} cy={6.5} r={2.6} />
            <circle cx={16.5} cy={8.5} r={2.1} />
            <path d="M3.5 19c0-3.2 2-5.4 4.5-5.4s4.5 2.2 4.5 5.4M13 19c0-2.6 1.5-4.4 3.5-4.4s3.5 1.8 3.5 4.4" />
          </g>
        </svg>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 60, color: C.ink }}>¿Quién paga el fee?</div>
          <div style={{ fontFamily: BODY, fontWeight: 500, fontSize: 42, lineHeight: 1.35, color: C.muted }}>
            Podés pagarlo vos o dejar que lo pague Martín, tu familiar vinculado.
          </div>
          <div
            style={{
              alignSelf: "flex-start",
              marginTop: 12,
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "22px 40px",
              borderRadius: 999,
              border: `4px solid ${C.forest}`,
              background: ok > 0.5 ? C.forest : C.paper,
              color: ok > 0.5 ? C.paper : C.forest,
              fontFamily: BODY,
              fontWeight: 700,
              fontSize: 46,
              transform: `scale(${1 - press * 0.05})`,
            }}
          >
            {f >= click + 4 ? <Tilde at={click + 4} size={52} color={C.paper} fg={C.forest} /> : null}
            Que lo pague Martín
          </div>
        </div>
      </div>
      <Puntero path={[{ f: at + 4, x: 900, y: 1650 }, { f: click - 3, x: 470, y: 1235 }]} clicks={[click]} size={88} />
    </div>
  );
};

/** Botón real «Ya pagué» (captura de «Cómo funciona», public/hl/c41.png). */
const YaPague: React.FC<{ at: number; click: number }> = ({ at, click }) => {
  const f = useCurrentFrame();
  const W = 900;
  const H = (W * 160) / 780;
  const p = pop(f, at);
  const press = f >= click - 2 && f < click + 10 ? Math.sin(((f - click + 2) / 12) * Math.PI) : 0;
  return (
    <>
      <div style={{ position: "absolute", left: 540 - W / 2, top: 1120 - H / 2, width: W, height: H, borderRadius: 40, overflow: "hidden", boxShadow: "0 50px 110px rgba(0,0,0,.45)", opacity: p.opacity, filter: p.filter, transform: `${p.transform} scale(${1 - press * 0.05})` }}>
        <Img src={staticFile("hl/c41.png")} style={{ width: W, display: "block" }} />
      </div>
      <Puntero path={[{ f: at + 2, x: 880, y: 1560 }, { f: click - 3, x: 560, y: 1140 }]} clicks={[click]} size={88} />
    </>
  );
};

/** Tres opciones de pago inicial que aparecen en abanico (2.2). */
const Opciones: React.FC<{ at: number[]; y: number }> = ({ at, y }) => {
  const f = useCurrentFrame();
  const ops = ["Primer mes", "Matrícula", "Depósito"];
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", gap: 26 }}>
      {ops.map((o, i) => (
        <div key={o} style={{ ...pop(f, at[i]), padding: "24px 40px", borderRadius: 999, background: i === 0 ? C.forest : C.paper, color: i === 0 ? C.paper : C.ink, border: `3px solid ${i === 0 ? C.forest : "#ded4c2"}`, fontFamily: BODY, fontWeight: 600, fontSize: 48, boxShadow: "0 24px 50px rgba(12,58,44,.16)" }}>
          {o}
        </div>
      ))}
    </div>
  );
};

/** Buscar, sumarte y enviar: los tres pasos gratis, tildados (1.2). */
const Pasos: React.FC<{ at: number[]; y: number }> = ({ at, y }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", gap: 20 }}>
      {["Buscar", "Sumarte", "Enviar"].map((k, i) => (
        <div key={k} style={{ ...pop(f, at[i]), display: "flex", alignItems: "center", gap: 14, padding: "16px 32px 16px 16px", borderRadius: 999, background: "#124a39", fontFamily: BODY, fontWeight: 700, fontSize: 50, color: C.paper, boxShadow: "0 20px 50px rgba(0,0,0,.3)" }}>
          <Tilde at={at[i] + 3} size={56} color={C.gold} fg={C.forestInk} />
          {k}
        </div>
      ))}
    </div>
  );
};

/** Cuatro preguntas que se tildan (5.1). */
const Claves: React.FC<{ at: number[]; y: number }> = ({ at, y }) => {
  const f = useCurrentFrame();
  const ks = ["qué", "a quién", "cuándo", "cómo"];
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", gap: 20, flexWrap: "wrap", padding: "0 60px" }}>
      {ks.map((k, i) => (
        <div key={k} style={{ ...pop(f, at[i]), display: "flex", alignItems: "center", gap: 16, padding: "18px 34px 18px 18px", borderRadius: 999, background: C.paper, fontFamily: BODY, fontWeight: 700, fontSize: 50, color: C.ink, boxShadow: "0 20px 50px rgba(12,58,44,.18)" }}>
          <Tilde at={at[i] + 3} size={58} />
          {k}
        </div>
      ))}
    </div>
  );
};

/** Celular con una captura de celular (3x, 1170 px de ancho) recortada arriba. `push` = empuje lento hacia (px, py) de la pantalla. */
const Celular: React.FC<{ src: string; imgH: number; at: number; cy: number; screenW?: number; push?: { at: number; to: number; x: number; y: number } }> = ({ src, imgH, at, cy, screenW = 600, push }) => {
  const f = useCurrentFrame();
  const k = screenW / 1170;
  const sh = imgH * k;
  const p = pop(f, at);
  const z = push ? interpolate(f, [push.at, push.to], [1, 1.25], { ...cl, easing: INOUT }) : 1;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2200 }}>
      <div style={{ position: "absolute", left: 540 - screenW / 2 - 34, top: cy - sh / 2 - 34, width: screenW + 68, height: sh + 68, borderRadius: 86, background: C.forestInk, border: "6px solid #3a5a4c", boxShadow: "0 60px 120px rgba(0,0,0,.35)", opacity: p.opacity, filter: p.filter, transform: `rotateX(${interpolate(f, [at, at + 70], [12, 3], cl)}deg) rotateY(${interpolate(f, [at, at + 70], [14, 4], cl)}deg) ${p.transform}` }}>
        <div style={{ position: "absolute", left: 34, top: 34, width: screenW, height: sh, borderRadius: 54, overflow: "hidden", background: C.cream }}>
          <Img src={src} style={{ width: screenW, display: "block", transformOrigin: push ? `${push.x * k}px ${push.y * k}px` : undefined, transform: `scale(${z})` }} />
        </div>
      </div>
    </div>
  );
};

/** Lo que incluye el 5 %: verificación en persona, comprobante verificable y Soporte (3.2). El porcentaje va chico. */
const Valor: React.FC<{ at: number[] }> = ({ at }) => {
  const f = useCurrentFrame();
  const items: [string, string][] = [
    ["M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Zm-3.2 9.2 2.2 2.2 4.4-4.6", "Residencias verificadas en persona"],
    ["M5 3h5v5H5zM14 3h5v5h-5zM5 14h5v5H5zM14 14h2v2h-2zM17 17h2v2h-2zM14 18h2", "Comprobante con QR verificable"],
    ["M5 12a7 7 0 0 1 14 0v4a2 2 0 0 1-2 2h-1v-6h3M5 12v4a2 2 0 0 0 2 2h1v-6H5m7 9h3", "Soporte de EstuRed"],
  ];
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 540, display: "flex", flexDirection: "column", gap: 30 }}>
      {items.map(([d, t], i) => (
        <div key={t} style={{ ...pop(f, at[i]), display: "flex", alignItems: "center", gap: 34, padding: "34px 44px", borderRadius: 36, background: "#124a39", boxShadow: "0 30px 70px rgba(0,0,0,.3)" }}>
          <svg width={86} height={86} viewBox="0 0 24 24" style={{ flex: "none" }}>
            <path d={d} fill="none" stroke={C.gold} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 54, lineHeight: 1.15, color: C.paper }}>{t}</div>
        </div>
      ))}
    </div>
  );
};

/* ---------- Historias (tiempos de la voz) ---------- */
/* Alternancia (dueño, 2026-11-29): escritorio en 1.1, 1.2, 2.1, 2.2, 2.3a, 3.1, 5.1; celular en 2.3b y 4.1; rehecho en 3.2 y 3.3. */

/** 1. Gancho: ¿buscar y enviar tiene costo? → gratis, con la búsqueda en movimiento. */
const Costos1: React.FC = () => {
  const id = "costos-1";
  const w = (s: string, i: number) => cue(id, s, i);
  const corte = w("s12", 0) - 2;
  const fin = duracion(id);
  const planos = aTempo(id, [
    {
      at: 0,
      bg: "claro",
      exit: "up",
      drift: 0.08,
      render: (f) => (
        <>
          <Ventana3D src="hl/costos/search.png" crop={{ x: 190, y: interpolate(f, [0, corte], [150, 330], cl), w: 1420, h: 520 }} width={960} cx={540} cy={560} rot={[16, -14, 3]} rot2={[6, -5, 1]} span={[0, corte]} />
          {/* El texto llega antes que la voz: sin sonido, la pregunta se lee desde el principio. */}
          <Frase lines={[["¿Tiene"], ["costo?"]]} at={[14, 24]} size={190} y={1010} hl={[1]} />
        </>
      ),
    },
    {
      at: corte,
      bg: "oscuro",
      drift: 0.08,
      render: (f) => (
        <>
          <Ventana3D src="hl/costos/d-search.png" srcW={2880} crop={{ x: 800, y: interpolate(f, [corte, fin - 10], [400, 1500], { ...cl, easing: INOUT }), w: 1900, h: 1700 }} width={940} cx={540} cy={1010} rot={[10, 12, -2]} rot2={[4, 5, -1]} span={[corte, fin]} />
          <Frase lines={[["Gratis"]]} at={[w("s12", 0) + 2]} size={220} y={300} dark hl={[0]} under={0} />
          <Pasos at={[w("s12", 1) - 10, w("s12", 1), w("s12", 3)]} y={1600} />
        </>
      ),
    },
  ]);
  return <Pieza id={id} planos={planos} fx={[["campana", w("s12", 7) + 4]]} />;
};

/** 2. A la residencia: pago inicial, lo define cada residencia, medios e «informás el pago». */
const Costos2: React.FC = () => {
  const id = "costos-2";
  const w = (s: string, i: number) => cue(id, s, i);
  const c2 = w("s22", 0) - 2;
  const c3 = w("s23", 0) - 4;
  const c4 = w("s23", 10) - 6;
  const clicMedio = w("s23", 6) + 2;
  const clicPago = w("s23", 12) + 2;
  const planos = aTempo(id, [
    {
      at: 0,
      bg: "oscuro",
      exit: "left",
      drift: 0.08,
      render: (f) => (
        <>
          <Frase lines={[["A", "la", "residencia,"], ["directo"]]} at={[w("s21", 3), w("s21", 3) + 3, w("s21", 4), w("s21", 10)]} size={118} y={430} dark hl={[3]} />
          <Ventana3D src="hl/costos/d-solicitud.png" crop={{ x: 1040, y: 1000, w: 1320, h: 660 }} width={960} cx={540} cy={1130} rot={[16, -16, 3]} rot2={[0, 8, -1]} span={[4, c2 + 10]}>
            <div style={{ position: "absolute", left: 14, right: 14, top: 228, height: 64, borderRadius: 18, border: `6px solid ${C.gold}`, boxShadow: `0 0 30px ${C.gold}`, opacity: ease(f, w("s21", 10), w("s21", 10) + 12) }} />
          </Ventana3D>
        </>
      ),
    },
    {
      at: c2,
      bg: "claro",
      exit: "up",
      drift: 0.08,
      render: () => (
        <>
          <Frase lines={[["lo", "define"], ["cada", "residencia"]]} at={[w("s22", 10), w("s22", 11), w("s22", 12), w("s22", 13)]} size={104} y={300} hl={[3]} />
          <Tarjeta src={IMG("d-condiciones")} imgW={1408} imgH={916} width={960} cx={540} cy={900} at={c2 + 3} tilt={[10, -8]} hi={{ y: 285, h: 110, at: w("s22", 3) }} radius={30} />
          <Opciones at={[w("s22", 3), w("s22", 6), w("s22", 9)]} y={1400} />
        </>
      ),
    },
    {
      at: c3,
      bg: "claro",
      exit: "left",
      drift: 0.08,
      render: (f) => (
        <>
          <Tarjeta src={IMG("d-medios")} imgW={636} imgH={758} width={760} cx={540} cy={900} at={c3 + 3} tilt={[10, 10]} radius={34} />
          <Puntero path={[{ f: c3 + 5, x: 900, y: 1500 }, { f: clicMedio - 4, x: 300, y: 640 }]} clicks={[clicMedio]} size={88} />
          <div style={{ opacity: ease(f, c3 + 4, c3 + 14) }}>
            <Frase lines={[["los", "medios"], ["de", "la", "residencia"]]} at={[c3 + 8, c3 + 12, c3 + 18, c3 + 21, c3 + 26]} size={96} y={300} hl={[4]} />
          </div>
        </>
      ),
    },
    {
      at: c4,
      bg: "oscuro",
      drift: 0.08,
      render: () => (
        <>
          <Frase lines={[["informás"], ["el", "pago"]]} at={[w("s23", 10), w("s23", 11), w("s23", 12)]} size={150} y={480} dark hl={[2]} />
          <YaPague at={c4 + 2} click={clicPago} />
          <div style={{ position: "absolute", left: 540 - 100, top: 1390 }}>
            <Tilde at={clicPago + 6} size={200} color={C.gold} fg={C.forestInk} ring />
          </div>
        </>
      ),
    },
  ]);
  return <Pieza id={id} planos={planos} fx={[["clic", clicMedio], ["clic", clicPago], ["campana", clicPago + 8]]} />;
};

/** 3. A EstuRed: solo si se confirma, lo que incluye, vos o tu familiar. */
const Costos3: React.FC = () => {
  const id = "costos-3";
  const w = (s: string, i: number) => cue(id, s, i);
  const c2 = w("s32", 0) - 4;
  const c3 = w("s33", 0) - 4;
  const clic = w("s33", 7) + 4;
  const planos = aTempo(id, [
    {
      at: 0,
      bg: "claro",
      exit: "in",
      drift: 0.08,
      render: () => (
        <>
          <Frase lines={[["Solo", "si", "se"], ["confirma"]]} at={[w("s31", 4) - 16, w("s31", 4) - 12, w("s31", 4) - 8, w("s31", 4)]} size={120} y={260} hl={[3]} under={3} />
          <Tarjeta src={IMG("d-panel")} imgW={736} imgH={1482} width={620} cx={540} cy={1110} at={6} tilt={[8, -12]} hi={{ y: 845, h: 215, at: w("s31", 4) + 6 }} radius={34} />
        </>
      ),
    },
    {
      at: c2,
      bg: "oscuro",
      exit: "up",
      drift: 0.08,
      render: (f) => (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: 360, display: "flex", justifyContent: "center", ...pop(f, w("s32", 3)) }}>
            <div style={{ padding: "20px 44px", borderRadius: 999, border: `3px solid rgba(255,253,248,.35)`, fontFamily: BODY, fontWeight: 600, fontSize: 46, color: "rgba(255,253,248,.85)" }}>Fee EstuRed · 5% de tu estadía inicial</div>
          </div>
          <Valor at={[w("s32", 5) + 6, w("s32", 5) + 18, w("s32", 5) + 30]} />
          <Frase lines={[["desde", "lejos,"], ["con", "seguridad"], ["y", "confianza"]]} at={[w("s32", 12), w("s32", 13), w("s32", 14), w("s32", 15), w("s32", 16), w("s32", 17)]} size={92} y={1330 + 70} dark hl={[5]} />
        </>
      ),
    },
    {
      at: c3,
      bg: "claro",
      drift: 0.08,
      render: () => (
        <>
          <Frase lines={[["vos", "o", "tu"], ["familiar"]]} at={[w("s33", 3), w("s33", 4), w("s33", 5), w("s33", 6)]} size={140} y={430} hl={[3]} />
          <QuienPaga at={c3 + 4} click={clic} />
        </>
      ),
    },
  ]);
  return <Pieza id={id} planos={planos} fx={[["campana", w("s31", 4) + 10], ["clic", clic]]} />;
};

/** 4. Precios en dólares, también en pesos (vista celular). */
const Costos4: React.FC = () => {
  const id = "costos-4";
  const w = (s: string, i: number) => cue(id, s, i);
  const planos: Plano[] = [
    {
      at: 0,
      bg: "claro",
      drift: 0.08,
      render: () => (
        <>
          <Frase lines={[["USD", "y", "pesos"]]} at={[w("s41", 4), w("s41", 5), w("s41", 10)]} size={150} y={300} hl={[2]} under={2} />
          <Celular src={IMG("m-ficha")} imgH={2280} at={4} cy={1120} screenW={560} push={{ at: 10, to: duracion(id), x: 330, y: 2040 }} />
        </>
      ),
    },
  ];
  return <Pieza id={id} planos={planos} />;
};

/** 5. Antes de enviar ya sabés qué, a quién, cuándo y cómo (importes estimados del formulario, escritorio). Todo claro. */
const Costos5: React.FC = () => {
  const id = "costos-5";
  const w = (s: string, i: number) => cue(id, s, i);
  const c2 = w("s52", 0) - 6;
  const planos = aTempo(id, [
    {
      at: 0,
      bg: "claro",
      exit: "in",
      drift: 0.08,
      render: () => (
        <>
          <Tarjeta src={IMG("d-importes")} imgW={636} imgH={602} width={800} cx={540} cy={640} at={4} tilt={[10, -10]} radius={34} />
          <Claves at={[w("s51", 4), w("s51", 7), w("s51", 9) + 4, w("s51", 11)]} y={1180} />
        </>
      ),
    },
    {
      at: c2,
      bg: "oscuro",
      drift: 0.08,
      render: (f) => (
        <>
          <div style={{ position: "absolute", left: 540 - 130, top: 560 }}>
            <Tilde at={c2 + 3} size={260} color={C.gold} fg={C.forestInk} ring />
          </div>
          <Frase lines={[["Todo", "claro"]]} at={[w("s52", 0), w("s52", 1)]} size={170} y={1080} dark hl={[1]} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 1380, display: "flex", justifyContent: "center", opacity: ease(f, w("s52", 1) + 14, w("s52", 1) + 26) }}>
            <BrandMark size={110} dark />
          </div>
        </>
      ),
    },
  ]);
  return <Pieza id={id} planos={planos} fx={[["campana", c2 + 8]]} />;
};

/** 6. Cierre de preapertura (se reemplaza al abrir). El sticker de link va debajo, en Instagram. */
const Costos6: React.FC = () => {
  const id = "costos-6";
  const w = (s: string, i: number) => cue(id, s, i);
  const planos: Plano[] = [
    {
      at: 0,
      bg: "oscuro",
      drift: 0.08,
      render: (f) => (
        <>
          <div style={{ position: "absolute", left: 0, right: 0, top: 520 + Math.sin(f / 9) * 14, display: "flex", justifyContent: "center", ...pop(f, 2) }}>
            <BrandMark size={150} dark />
          </div>
          <Frase lines={[["Sumate", "antes"], ["de", "la", "apertura"]]} at={[w("s61", 0), w("s61", 1), w("s61", 2), w("s61", 3), w("s61", 4)]} size={124} y={930} dark hl={[4]} under={4} />
        </>
      ),
    },
  ];
  return <Pieza id={id} planos={planos} fx={[["golpe", w("s61", 4) + 2]]} />;
};

export const COSTOS: { id: string; component: React.FC; dur: number }[] = [
  { id: "costos-1", component: Costos1, dur: duracion("costos-1") },
  { id: "costos-2", component: Costos2, dur: duracion("costos-2") },
  { id: "costos-3", component: Costos3, dur: duracion("costos-3") },
  { id: "costos-4", component: Costos4, dur: duracion("costos-4") },
  { id: "costos-5", component: Costos5, dur: duracion("costos-5") },
  { id: "costos-6", component: Costos6, dur: duracion("costos-6") },
];
