/**
 * Meta Ads · prueba 1 · anuncio A (video para estudiantes). 1080×1920, 30 fps, ≤ 30 s.
 * Guion: marketing/instagram/produccion/ADS/guion.md. Tiempos ajustados a la voz de Santo (tomas a 1,06×, ads-*-r.mp3).
 * Base: el video de presentación (EstuRed-9x16), reescrito con la gramática de los reels (P5, P9).
 * Zonas seguras de anuncios de Reels: texto entre y=270 y y=1250 (Meta deja libre el 35 % de abajo);
 * capturas hasta y=1420. Gancho completo en pantalla desde el frame 0.
 */
import type React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { BODY, C, DISPLAY, ICONS } from "../hl/kit";
import { BrandMark } from "../ui";
import { Claro, ease, Frase, INOUT, Oscuro, pop } from "../hl/motion";

const BASE = "#082a20";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const IMG = (n: string) => staticFile(`hl/${n}`);
const FOTO = (n: string) => staticFile(`photos/stock-${n}.jpg`);
const TT = 14; // transición: 0,47 s

export const TOP = 270; // Meta: 14 % arriba
export const TXT_FIN = 1250; // Meta Reels: 35 % abajo libre de texto
export const VIS_FIN = 1420; // capturas: banda común TikTok/Reels
const SX = 72;
const ANCHO = 1080 - 2 * SX; // 936

/* ---------- Título: frase gigante + apoyo ---------- */
const Titulo: React.FC<{ lines: string[][]; size: number; hl?: number[]; apoyo?: string; dark?: boolean; pill?: string; ya?: boolean }> = ({ lines, size, hl, apoyo, dark, pill, ya }) => {
  const f = useCurrentFrame();
  const n = lines.flat().length;
  // «ya»: el gancho está entero desde el frame 0 (se lee en miniatura y sin sonido).
  const at = Array.from({ length: n }, (_, i) => (ya ? -30 : 4 + i * 4));
  const top = TOP + (pill ? 96 : 10);
  const alto = lines.length * size;
  const e = ya ? 1 : ease(f, 8 + n * 4, 18 + n * 4);
  return (
    <>
      {pill ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: TOP, display: "flex", justifyContent: "center", ...(ya ? {} : pop(f, 2)) }}>
          <span style={{ padding: "14px 34px", borderRadius: 999, background: C.gold, color: C.forestInk, fontFamily: BODY, fontWeight: 700, fontSize: 40 }}>{pill}</span>
        </div>
      ) : null}
      <Frase lines={lines} at={at} size={size} y={top + alto / 2} dark={dark} hl={hl} />
      {apoyo ? (
        <div style={{ position: "absolute", left: SX, right: SX, top: top + alto + 34, display: "flex", justifyContent: "center", opacity: e, transform: `translateY(${(1 - e) * 24}px)` }}>
          <span style={{ padding: "14px 34px", borderRadius: 999, background: dark ? "rgba(255,253,248,.12)" : C.mint, color: dark ? C.paper : "#0f4d39", fontFamily: BODY, fontWeight: 600, fontSize: 46, lineHeight: 1.25 }}>{apoyo}</span>
        </div>
      ) : null}
    </>
  );
};

/* ---------- Tarjeta 3D flotante y lienzo con cámara (copiados de P5.tsx) ---------- */
type Key = { f: number; x: number; y: number; z: number };
const camara = (f: number, ks: Key[]) => {
  const fs = ks.map((k) => k.f);
  const v = (s: (k: Key) => number) => (ks.length === 1 ? s(ks[0]) : interpolate(f, fs, ks.map(s), { ...cl, easing: INOUT }));
  return { x: v((k) => k.x), y: v((k) => k.y), z: v((k) => k.z) };
};
const Tarjeta: React.FC<{ left: number; top: number; w: number; h: number; at?: number; tilt?: [number, number]; bar?: boolean; bg?: string; children: React.ReactNode }> = ({ left, top, w, h, at = 0, tilt = [7, -6], bar, bg = C.paper, children }) => {
  const f = useCurrentFrame();
  const p = pop(f, at);
  const rx = interpolate(f, [at, at + 60], [tilt[0], tilt[0] * 0.2], cl);
  const ry = interpolate(f, [at, at + 60], [tilt[1], tilt[1] * 0.2], cl);
  const b = bar ? 44 : 0;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2200 }}>
      <div style={{ position: "absolute", left, top: top + Math.sin(f / 15) * 5, width: w, height: h, borderRadius: 32, overflow: "hidden", background: bg, boxShadow: "0 50px 100px rgba(0,0,0,.30), 0 10px 26px rgba(0,0,0,.16)", opacity: p.opacity, filter: p.filter, transform: `rotateX(${rx}deg) rotateY(${ry + Math.sin(f / 38) * 1.6}deg) ${p.transform} scale(${1 + f * 0.00016})` }}>
        {bar ? (
          <div style={{ height: b, background: C.cream2, display: "flex", alignItems: "center", gap: 10, paddingLeft: 20 }}>
            {["#e8a598", "#ecd08d", "#a9d1b6"].map((c) => <span key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />)}
          </div>
        ) : null}
        <div style={{ position: "relative", width: w, height: h - b, overflow: "hidden" }}>{children}</div>
      </div>
    </div>
  );
};
const Lienzo: React.FC<{ w: number; h: number; keys: Key[]; src: string; nw: number; children?: (z: number) => React.ReactNode }> = ({ w, h, keys, src, nw, children }) => {
  const f = useCurrentFrame();
  const c = camara(f, keys);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${w / 2 - c.x * c.z}px, ${h / 2 - c.y * c.z}px) scale(${c.z})` }}>
      <Img src={src} style={{ display: "block", width: nw, maxWidth: "none" }} />
      {children?.(c.z)}
    </div>
  );
};
const Icono: React.FC<{ n: string; size: number; color: string }> = ({ n, size, color }) => (
  <span style={{ fontFamily: ICONS, fontSize: size, lineHeight: 1, color, fontVariationSettings: "'FILL' 1" }}>{n}</span>
);

/* ---------- Ganchos: categoría + dolor o beneficio + qué hace EstuRed, enteros desde el frame 0 ---------- */
export type Gancho = "porvos" | "pagar" | "viajar";

/** Sello «Verificada» que se estampa (círculo forest, borde naranja, onda dorada). */
const Sello: React.FC<{ at: number; size: number; left: number; top: number; rot?: number }> = ({ at, size, left, top, rot = -12 }) => {
  const f = useCurrentFrame();
  const e = ease(f, at - 8, at + 2);
  const onda = ease(f, at, at + 22);
  if (f < at - 10) return null;
  return (
    <div style={{ position: "absolute", left, top, width: size, height: size, ...pop(f, at - 10) }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: C.forestInk, border: `${size * 0.025}px solid #c0521d`, boxSizing: "border-box", boxShadow: "0 24px 50px rgba(0,0,0,.45)" }} />
      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: `${size * 0.025}px solid ${C.gold}`, transform: `scale(${1 + onda * 0.4})`, opacity: f < at ? 0 : 1 - onda }} />
      <Img src={IMG("p5/sello.png")} style={{ position: "absolute", left: size * 0.06, top: size * 0.06, width: size * 0.88, opacity: e, transform: `scale(${2 - e}) rotate(${rot + 8 * e}deg)` }} />
    </div>
  );
};

/** Mosaico de fotos de residencias (stock) que reciben el sello de a una. */
const Mosaico: React.FC<{ top: number; alto: number; sellos: number[] }> = ({ top, alto, sellos }) => {
  const f = useCurrentFrame();
  const fotos = ["habitacion-compartida", "cuarto-escritorio", "mesas-compartidas", "sala-lectura"];
  const g = 22, w = (ANCHO - g) / 2, h = (alto - g) / 2;
  return (
    <>
      {fotos.map((n, i) => {
        const x = SX + (i % 2) * (w + g), y = top + Math.floor(i / 2) * (h + g);
        return (
          <div key={n} style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 26, overflow: "hidden", boxShadow: "0 30px 60px rgba(0,0,0,.3)" }}>
            <Img src={FOTO(n)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.04 + f * 0.0008})` }} />
          </div>
        );
      })}
      {sellos.map((at, i) => (
        <Sello key={i} at={at} size={Math.min(w, h) * 0.62} left={SX + (i % 2) * (w + g) + w - Math.min(w, h) * 0.62 - 14} top={top + Math.floor(i / 2) * (h + g) + h - Math.min(w, h) * 0.62 - 14} rot={i % 2 ? -8 : -14} />
      ))}
    </>
  );
};

/** G1 · «Vamos a ver la residencia por vos». Las fotos reciben el sello de a una. */
const G1: React.FC = () => (
  <>
    <Titulo lines={[["Vamos", "a", "ver"], ["la", "residencia"], ["por", "vos"]]} size={128} hl={[5, 6]} pill="Estudiantes en Buenos Aires" dark ya />
    <Mosaico top={790} alto={620} sellos={[24, 44, 64, 84]} />
  </>
);

/** G2 · «¿Vas a pagar una residencia que nunca viste?» y la respuesta en el mismo cuadro. */
const G2: React.FC = () => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 40], [0.35, 1], cl);
  return (
    <>
      <Titulo lines={[["¿Vas", "a", "pagar", "una"], ["residencia", "que"], ["nunca", "viste?"]]} size={112} hl={[6, 7]} dark ya />
      <div style={{ position: "absolute", left: 0, right: 0, top: 690, display: "flex", justifyContent: "center" }}>
        <span style={{ padding: "14px 34px", borderRadius: 999, background: C.gold, color: C.forestInk, fontFamily: BODY, fontWeight: 700, fontSize: 44 }}>EstuRed la visita en persona</span>
      </div>
      <Tarjeta left={SX + 60} top={790} w={ANCHO - 120} h={520} tilt={[4, -5]} at={-20}>
        <Img src={FOTO("habitacion-compartida")} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.04 + f * 0.001})`, filter: `saturate(${s})` }} />
      </Tarjeta>
      <Sello at={30} size={300} left={640} top={1030} />
    </>
  );
};

/** G3 · «Elegí tu residencia antes de viajar». Ruta punteada desde tu ciudad hasta una ficha verificada. */
const G3: React.FC = () => {
  const f = useCurrentFrame();
  const d = interpolate(f, [0, 40], [0.55, 1], { ...cl, easing: INOUT });
  const P = "M 190 1170 C 330 900, 640 1120, 760 1000";
  return (
    <>
      <Titulo lines={[["Elegí", "tu"], ["residencia"], ["antes", "de", "viajar"]]} size={128} hl={[3, 4, 5]} dark ya />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <path d={P} fill="none" stroke={C.gold} strokeWidth={10} strokeLinecap="round" strokeDasharray="2 26" style={{ clipPath: `inset(0 ${(1 - d) * 100}% 0 0)` }} />
      </svg>
      <div style={{ position: "absolute", left: 110, top: 1150, display: "flex", alignItems: "center", gap: 14, padding: "14px 26px", borderRadius: 999, background: "rgba(255,253,248,.14)", color: C.paper, fontFamily: BODY, fontWeight: 600, fontSize: 40 }}>
        <Icono n="luggage" size={48} color={C.gold} /> Tu ciudad
      </div>
      <Tarjeta left={470} top={690} w={540} h={420} at={-20} tilt={[5, -8]} bar bg={C.forestInk}>
        <Lienzo w={540} h={376} src={IMG("p5/hero.jpg")} nw={3600} keys={[{ f: 0, x: 1380, y: 1330, z: 0.24 }, { f: 90, x: 1380, y: 1330, z: 0.27 }]} />
      </Tarjeta>
      <Sello at={36} size={190} left={850} top={620} />
      <div style={{ position: "absolute", left: 470, top: 1150, whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 12, padding: "14px 26px", borderRadius: 999, background: C.gold, color: C.forestInk, fontFamily: BODY, fontWeight: 700, fontSize: 36 }}>
        <Icono n="verified" size={44} color={C.forestInk} /> Verificada en persona
      </div>
    </>
  );
};

const GANCHOS: Record<Gancho, React.FC> = { porvos: G1, pagar: G2, viajar: G3 };

/* ---------- 2 · Vamos en persona: el sello se estampa ---------- */
const P2: React.FC = () => {
  const f = useCurrentFrame();
  const golpe = 58;
  const e = ease(f, golpe - 8, golpe + 2);
  const onda = ease(f, golpe, golpe + 22);
  return (
    <>
      <Titulo lines={[["Verificada"], ["en", "persona"]]} size={140} hl={[2]} apoyo="Identidad, dirección y fotos" dark />
      <Tarjeta left={70} top={720} w={940} h={560} at={2} bar bg={C.forestInk}>
        <Lienzo w={940} h={516} src={IMG("p5/hero.jpg")} nw={3600} keys={[{ f: 0, x: 1500, y: 1330, z: 0.3 }, { f: 18, x: 1500, y: 1330, z: 0.31 }, { f: 54, x: 905, y: 1790, z: 0.55 }, { f: 130, x: 905, y: 1790, z: 0.58 }]}>
          {() => <Img src={IMG("p5/sello.png")} style={{ position: "absolute", left: 1324, top: 1804, width: 256, opacity: e }} />}
        </Lienzo>
      </Tarjeta>
      <div style={{ position: "absolute", left: 620, top: 1060, width: 360, height: 360, ...pop(f, golpe - 14) }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: C.forestInk, border: "8px solid #c0521d", boxSizing: "border-box", boxShadow: "0 30px 70px rgba(0,0,0,.45)" }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: `8px solid ${C.gold}`, transform: `scale(${1 + onda * 0.35})`, opacity: f < golpe ? 0 : 1 - onda }} />
        <Img src={IMG("p5/sello.png")} style={{ position: "absolute", left: 20, top: 20, width: 320, opacity: e, transform: `scale(${2.2 - 1.2 * e}) rotate(${-16 + 8 * e}deg)` }} />
      </div>
    </>
  );
};

/* ---------- 3 · Todo a la vista: habitación con precio y «Se paga aparte» ---------- */
const P3: React.FC = () => {
  const f = useCurrentFrame();
  const marca = ease(f, 70, 84, 0, 1, INOUT);
  return (
    <>
      <Titulo lines={[["Costos"], ["claros"]]} size={140} hl={[1]} apoyo="Qué incluye y qué se paga aparte" />
      <Tarjeta left={SX} top={700} w={430} h={564} at={2} tilt={[6, 6]}>
        <Img src={IMG("p5/hab-1.png")} style={{ width: 430 }} />
      </Tarjeta>
      <Tarjeta left={SX + 456} top={700} w={480} h={533} at={34} tilt={[5, -6]}>
        <Img src={IMG("ads/aparte.png")} style={{ width: 480 }} />
        <div style={{ position: "absolute", left: 22, top: 12, width: 230, height: 44, borderRadius: 10, background: "#ffe08a", mixBlendMode: "multiply", transformOrigin: "left center", transform: `scaleX(${marca})` }} />
      </Tarjeta>
    </>
  );
};

/* ---------- 4 · Tus posibles compañeros ---------- */
const P4: React.FC = () => (
  <>
    <Titulo lines={[["Conocé", "la"], ["comunidad"]]} size={128} hl={[2]} apoyo="De dónde son y qué estudian" dark />
    <Tarjeta left={SX} top={650} w={ANCHO} h={330} at={2} tilt={[5, 5]} bg={C.cream}>
      <Lienzo w={ANCHO} h={330} src={IMG("p9/carrusel.png")} nw={1198} keys={[{ f: 0, x: 470, y: 188, z: 0.93 }, { f: 130, x: 530, y: 188, z: 0.95 }]} />
    </Tarjeta>
    <Tarjeta left={SX} top={1005} w={ANCHO} h={245} at={30} tilt={[5, -5]} bg={C.cream}>
      <Lienzo w={ANCHO} h={245} src={IMG("p9/comunidad.png")} nw={2208} keys={[{ f: 30, x: 560, y: 390, z: 0.84 }, { f: 135, x: 1650, y: 390, z: 0.84 }]} />
    </Tarjeta>
  </>
);

/* ---------- 5 · Tu comprobante: cabecera del Comprobante de Reserva Confirmada (demo) y su QR, sin las filas del fee ---------- */
const P5: React.FC = () => {
  const f = useCurrentFrame();
  const marca = ease(f, 34, 48, 0, 1, INOUT);
  const latido = 1 + Math.sin(Math.max(0, f - 56) / 6) * 0.05 * ease(f, 56, 66);
  const k = ANCHO / 1340;
  const qw = 820, qk = qw / 910;
  return (
    <>
      <Titulo lines={[["Tu"], ["comprobante"]]} size={140} hl={[1]} apoyo="Con código y QR" />
      <Tarjeta left={SX} top={680} w={ANCHO} h={550 * k} at={2} tilt={[6, 6]} bg="#f9f5ec">
        <div style={{ position: "absolute", left: 0, top: 0, width: ANCHO }}>
          <Img src={IMG("ads/comprobante.png")} style={{ width: ANCHO, display: "block" }} />
          <div style={{ position: "absolute", left: 40 * k, top: 188 * k, width: 300 * k, height: 44 * k, borderRadius: 8, background: "#ffe08a", mixBlendMode: "multiply", transformOrigin: "left center", transform: `scaleX(${marca})` }} />
          <div style={{ position: "absolute", left: 1172 * k, top: 130 * k, width: 128 * k, height: 48 * k, borderRadius: 99, border: `4px solid ${C.forest}`, transform: `scale(${latido})`, opacity: ease(f, 54, 62) }} />
        </div>
      </Tarjeta>
      <Tarjeta left={SX + ANCHO - qw - 10} top={1040} w={qw} h={280 * qk} at={40} tilt={[-5, 4]} bg="#fffdf8">
        <Img src={IMG("ads/comprobante-qr.png")} style={{ width: qw, display: "block" }} />
      </Tarjeta>
    </>
  );
};

/* ---------- 6 · Enterate primero: estamos sumando residencias y el sello cae de a una ---------- */
const P6: React.FC = () => (
  <>
    <Titulo lines={[["Enterate"], ["primero"]]} size={150} hl={[1]} apoyo="Cuáles quedaron verificadas" dark />
    <Mosaico top={700} alto={560} sellos={[20, 40, 60, 80]} />
  </>
);

/* ---------- 7 · Cierre: sin botón dibujado (Meta muestra «Registrarte» debajo) ---------- */
const P7: React.FC = () => {
  const f = useCurrentFrame();
  const e = ease(f, 34, 46);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 380 + Math.sin(f / 9) * 12, display: "flex", justifyContent: "center", ...pop(f, 4) }}>
        <BrandMark size={160} dark />
      </div>
      <Frase lines={[["Creá", "tu", "cuenta"], ["y", "sumate", "ya"]]} at={[10, 16, 22, 28, 34, 40]} size={140} y={780} dark hl={[4, 5]} under={5} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1010, display: "flex", justifyContent: "center", opacity: e, transform: `translateY(${(1 - e) * 24}px)` }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 12, padding: "16px 38px", borderRadius: 999, background: "rgba(255,253,248,.14)", color: C.paper, fontFamily: BODY, fontWeight: 600, fontSize: 48 }}>
          <Icono n="check_circle" size={52} color={C.gold} /> Gratis. Sin tarjeta.
        </span>
      </div>
    </>
  );
};

/* ---------- Guion y tiempos: un plano por línea de voz (entra a +6, 8 frames de aire antes de la siguiente) ---------- */
export type Plano = { id: string; dur: number; bg: "oscuro" | "claro"; el: React.ReactNode };
export const planosA = (g: Gancho = "porvos"): Plano[] => {
  const G = GANCHOS[g];
  return [
    { id: "1", dur: 165, bg: "oscuro", el: <G /> },
    { id: "2", dur: 102, bg: "oscuro", el: <P2 /> },
    { id: "3", dur: 117, bg: "claro", el: <P3 /> },
    { id: "4", dur: 111, bg: "oscuro", el: <P4 /> },
    { id: "5", dur: 131, bg: "claro", el: <P5 /> },
    { id: "6", dur: 129, bg: "oscuro", el: <P6 /> },
    { id: "7", dur: 130, bg: "oscuro", el: <P7 /> },
  ];
};
export const inicios = (ps: Plano[]) => ps.map((_, i) => ps.slice(0, i).reduce((s, p) => s + p.dur, 0));
export const duracionDe = (ps: Plano[]) => ps.reduce((s, p) => s + p.dur, 0);
export const ADS_A_DURACION = duracionDe(planosA());

/* ---------- Sonido: voz de Santo, música original a 110 BPM (ads-a.wav) y efectos CC0 de «Costos» ---------- */
/** [clip, plano, frame local de entrada] */
const VOZ: [string, string, number][] = [
  ["1.1", "1", 4], ["1.2", "1", 63], ["2", "2", 6], ["3", "3", 6], ["4", "4", 6], ["5", "5", 6], ["6", "6", 6], ["7", "7", 6],
];
const FX = {
  whoosh: { src: "hl/sfx/fs-507466.mp3", vol: 0.3, lag: 9 },
  whoosh2: { src: "hl/sfx/fs-389590.mp3", vol: 0.8, lag: 3 },
  campana: { src: "hl/sfx/fs-878601.mp3", vol: 0.6, lag: 4 },
} as const;
const Sonido: React.FC<{ ps: Plano[]; ini: number[] }> = ({ ps, ini }) => {
  const en = (id: string) => ini[ps.findIndex((p) => p.id === id)];
  const fx: [keyof typeof FX, number][] = [
    ...ps.slice(1).map((_, k): [keyof typeof FX, number] => [k % 2 ? "whoosh2" : "whoosh", ini[k + 1] + 2]),
    ["campana", en("2") + 58],
    ["campana", en("7") + 40],
  ];
  return (
    <>
      <Audio src={staticFile("hl/musica/ads-a.wav")} volume={0.13} />
      {VOZ.map(([c, id, l]) => (
        <Sequence key={c} from={en(id) + l}>
          <Audio src={staticFile(`hl/voz-santo/ads-${c}-r.mp3`)} volume={1} />
        </Sequence>
      ))}
      {fx.map(([n, f], k) => (
        <Sequence key={k} from={Math.max(0, Math.round(f - FX[n].lag))} durationInFrames={50}>
          <Audio src={staticFile(FX[n].src)} volume={FX[n].vol} />
        </Sequence>
      ))}
    </>
  );
};

/** Guía de zonas seguras, solo para los cuadros del storyboard. */
const Guia: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: TOP, background: "rgba(220,40,40,.18)", borderBottom: "4px solid rgba(220,40,40,.8)" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: TXT_FIN, bottom: 0, background: "rgba(220,40,40,.16)", borderTop: "4px solid rgba(220,40,40,.8)" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: VIS_FIN, borderTop: "4px dashed rgba(255,255,255,.75)" }} />
    <div style={{ position: "absolute", left: SX, top: 0, bottom: 0, borderLeft: "3px dashed rgba(220,40,40,.6)" }} />
    <div style={{ position: "absolute", right: SX, top: 0, bottom: 0, borderRight: "3px dashed rgba(220,40,40,.6)" }} />
  </AbsoluteFill>
);

export const AdsA: React.FC<{ gancho?: Gancho; guia?: boolean }> = ({ gancho = "porvos", guia = false }) => {
  const f = useCurrentFrame();
  const ps = planosA(gancho);
  const ini = inicios(ps);
  const total = duracionDe(ps);
  return (
    <AbsoluteFill style={{ backgroundColor: BASE }}>
      {ps.map((p, k) => {
        const at = ini[k];
        const next = ps[k + 1] ? ini[k + 1] : undefined;
        const fin = next !== undefined ? next + TT : total;
        if (f < at || f >= fin) return null;
        const ein = k === 0 ? 1 : ease(f, at, at + TT, 0, 1, INOUT);
        const eout = next !== undefined ? ease(f, next, next + TT, 0, 1, INOUT) : 0;
        const tx = (1 - ein) * 150 - eout * 150;
        const bl = Math.sin(Math.PI * ein) * 8 * (k === 0 ? 0 : 1) + Math.sin(Math.PI * eout) * 8;
        const z = interpolate(f, [at, fin], [1, 1.015], cl);
        return (
          <AbsoluteFill key={p.id} style={{ transform: `translateX(${tx}px)`, opacity: Math.min(1, ein * 1.4) * (1 - eout * 0.9), filter: bl > 0.4 ? `blur(${bl}px)` : undefined }}>
            {p.bg === "oscuro" ? <Oscuro /> : <Claro />}
            <AbsoluteFill style={{ transform: `scale(${z})`, fontFamily: DISPLAY }}>
              <Sequence from={at} layout="none">{p.el}</Sequence>
            </AbsoluteFill>
          </AbsoluteFill>
        );
      })}
      {guia ? <Guia /> : <Sonido ps={ps} ini={ini} />}
    </AbsoluteFill>
  );
};
