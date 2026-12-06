/**
 * Meta Ads · prueba 1 · anuncio A (video para estudiantes). 1080×1920, 30 fps, ≤ 30 s.
 * Guion: marketing/instagram/produccion/ADS/guion.md. Storyboard sin voz ni música: tiempos provisionales.
 * Base: el video de presentación (EstuRed-9x16), reescrito con la gramática de los reels (P5, P9).
 * Zonas seguras de anuncios de Reels: texto entre y=270 y y=1250 (Meta deja libre el 35 % de abajo);
 * capturas hasta y=1420. Gancho completo en pantalla desde el frame 0.
 */
import type React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { BODY, C, DISPLAY, ICONS } from "../hl/kit";
import { BrandMark } from "../ui";
import { Claro, ease, Frase, INOUT, Oscuro, pop, Puntero } from "../hl/motion";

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

/* ---------- Ganchos ---------- */
export type Gancho = "estudiantes" | "fotos" | "viajar";

/** G1 · ¿Te mudás a estudiar a Buenos Aires? Fotos de residencias que pasan. */
const G1: React.FC = () => {
  const f = useCurrentFrame();
  const top = 760, alto = VIS_FIN - top, fh = 520, gap = 26;
  const y = interpolate(f, [0, 90], [0, 2 * (fh + gap)], { ...cl, easing: INOUT });
  return (
    <>
      <Titulo lines={[["¿Te", "mudás", "a"], ["estudiar", "a"], ["Buenos", "Aires?"]]} size={118} hl={[5, 6]} pill="Para estudiantes" dark ya />
      <div style={{ position: "absolute", left: SX, top, width: ANCHO, height: alto, overflow: "hidden", borderRadius: 32 }}>
        {["habitacion-compartida", "cuarto-escritorio", "mesas-compartidas", "sala-lectura"].map((n, i) => (
          <div key={n} style={{ position: "absolute", left: 0, top: i * (fh + gap) - y, width: ANCHO, height: fh, borderRadius: 32, overflow: "hidden" }}>
            <Img src={FOTO(n)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.04 + f * 0.0012})` }} />
          </div>
        ))}
      </div>
    </>
  );
};

/** G2 · ¿Es como en las fotos? Una foto de publicación que pierde color y foco. */
const G2: React.FC = () => {
  const f = useCurrentFrame();
  const s = interpolate(f, [14, 70], [1, 0.3], cl);
  const b = interpolate(f, [14, 70], [0, 3], cl);
  return (
    <>
      <Titulo lines={[["¿Es", "como"], ["en", "las", "fotos?"]]} size={150} hl={[3, 4]} dark ya />
      <Tarjeta left={SX + 40} top={720} w={ANCHO - 80} h={680} tilt={[4, -5]} at={-20}>
        <Img src={FOTO("habitacion-compartida")} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.04 + f * 0.001})`, filter: `saturate(${s}) blur(${b}px)` }} />
      </Tarjeta>
    </>
  );
};

/** G3 · Elegí residencia sin viajar a verla. Ruta punteada desde tu ciudad hasta la ficha. */
const G3: React.FC = () => {
  const f = useCurrentFrame();
  const d = interpolate(f, [0, 40], [0.55, 1], { ...cl, easing: INOUT });
  const P = "M 190 1170 C 330 900, 640 1120, 760 1000";
  return (
    <>
      <Titulo lines={[["Elegí", "residencia"], ["sin", "viajar"], ["a", "verla"]]} size={120} hl={[2, 3]} dark ya />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <path d={P} fill="none" stroke={C.gold} strokeWidth={10} strokeLinecap="round" strokeDasharray="2 26" pathLength={1000} style={{ strokeDashoffset: 0, clipPath: `inset(0 ${(1 - d) * 100}% 0 0)` }} />
      </svg>
      <div style={{ position: "absolute", left: 110, top: 1150, display: "flex", alignItems: "center", gap: 14, padding: "14px 26px", borderRadius: 999, background: "rgba(255,253,248,.14)", color: C.paper, fontFamily: BODY, fontWeight: 600, fontSize: 40 }}>
        <Icono n="luggage" size={48} color={C.gold} /> Tu ciudad
      </div>
      <Tarjeta left={540} top={720} w={460} h={400} at={-20} tilt={[5, -8]} bar bg={C.forestInk}>
        <Lienzo w={460} h={356} src={IMG("p5/hero.jpg")} nw={3600} keys={[{ f: 0, x: 1500, y: 1330, z: 0.2 }, { f: 90, x: 1500, y: 1330, z: 0.23 }]} />
      </Tarjeta>
      <div style={{ position: "absolute", left: 610, top: 1150, display: "flex", alignItems: "center", gap: 12, padding: "14px 26px", borderRadius: 999, background: C.gold, color: C.forestInk, fontFamily: BODY, fontWeight: 700, fontSize: 40 }}>
        <Icono n="location_on" size={46} color={C.forestInk} /> Buenos Aires
      </div>
    </>
  );
};

const GANCHOS: Record<Gancho, React.FC> = { estudiantes: G1, fotos: G2, viajar: G3 };

/* ---------- 2 · Vamos en persona: el sello se estampa ---------- */
const P2: React.FC = () => {
  const f = useCurrentFrame();
  const golpe = 58;
  const e = ease(f, golpe - 8, golpe + 2);
  const onda = ease(f, golpe, golpe + 22);
  return (
    <>
      <Titulo lines={[["Vamos"], ["en", "persona"]]} size={150} hl={[2]} apoyo="Antes de publicarse" dark />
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
      <Titulo lines={[["Todo", "a"], ["la", "vista"]]} size={136} hl={[3]} apoyo="Qué incluye y qué se paga aparte" />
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
    <Titulo lines={[["Tus", "posibles"], ["compañeros"]]} size={128} hl={[2]} apoyo="De dónde son y qué estudian" dark />
    <Tarjeta left={SX} top={650} w={ANCHO} h={330} at={2} tilt={[5, 5]} bg={C.cream}>
      <Lienzo w={ANCHO} h={330} src={IMG("p9/carrusel.png")} nw={1198} keys={[{ f: 0, x: 470, y: 188, z: 0.93 }, { f: 130, x: 530, y: 188, z: 0.95 }]} />
    </Tarjeta>
    <Tarjeta left={SX} top={1005} w={ANCHO} h={245} at={30} tilt={[5, -5]} bg={C.cream}>
      <Lienzo w={ANCHO} h={245} src={IMG("p9/comunidad.png")} nw={2208} keys={[{ f: 30, x: 560, y: 390, z: 0.84 }, { f: 135, x: 1650, y: 390, z: 0.84 }]} />
    </Tarjeta>
  </>
);

/* ---------- 5 · Desde donde estés: cursor sobre «Elegir habitación», sin clic ---------- */
const P5: React.FC = () => (
  <>
    <Titulo lines={[["Desde", "donde"], ["estés"]]} size={150} hl={[2]} apoyo="Enviás tu solicitud de reserva" />
    <Tarjeta left={SX} top={800} w={ANCHO} h={460} at={2} bg={C.forestInk} tilt={[6, 6]}>
      <Lienzo w={ANCHO} h={460} src={IMG("p5/reserva.png")} nw={1344} keys={[{ f: 0, x: 672, y: 330, z: 0.69 }, { f: 120, x: 672, y: 330, z: 0.72 }]}>
        {(z) => <Puntero path={[{ f: 30, x: 1180, y: 250 }, { f: 62, x: 800, y: 500 }]} size={70 / z} />}
      </Lienzo>
    </Tarjeta>
  </>
);

/* ---------- 6 · ¿Algo no coincide? Formulario de Soporte, sin enviar ---------- */
const FORM_NH = 1239;
const P6: React.FC = () => (
  <>
    <Titulo lines={[["¿Algo", "no"], ["coincide?"]]} size={150} hl={[2]} apoyo="Abrís un caso de Soporte" dark />
    <Tarjeta left={SX} top={720} w={ANCHO} h={700} at={2} bar bg="#faf5ea">
      <Lienzo w={ANCHO} h={656} src={IMG("p5/soporte-form.png")} nw={1440} keys={[{ f: 0, x: 720, y: FORM_NH / 2, z: 0.64 }, { f: 120, x: 720, y: FORM_NH / 2 + 30, z: 0.67 }]}>
        {(z) => <Puntero path={[{ f: 30, x: 1150, y: FORM_NH - 40 }, { f: 60, x: 560, y: FORM_NH - 270 }]} clicks={[64]} size={70 / z} />}
      </Lienzo>
    </Tarjeta>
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
          <Icono n="check_circle" size={52} color={C.gold} /> Registro gratis
        </span>
      </div>
    </>
  );
};

/* ---------- Guion y tiempos provisionales (se ajustan a la voz) ---------- */
export type Plano = { id: string; dur: number; bg: "oscuro" | "claro"; el: React.ReactNode };
export const planosA = (g: Gancho = "estudiantes"): Plano[] => {
  const G = GANCHOS[g];
  return [
    { id: "1", dur: 84, bg: "oscuro", el: <G /> },
    { id: "2", dur: 126, bg: "oscuro", el: <P2 /> },
    { id: "3", dur: 132, bg: "claro", el: <P3 /> },
    { id: "4", dur: 135, bg: "oscuro", el: <P4 /> },
    { id: "5", dur: 105, bg: "claro", el: <P5 /> },
    { id: "6", dur: 105, bg: "oscuro", el: <P6 /> },
    { id: "7", dur: 105, bg: "oscuro", el: <P7 /> },
  ];
};
export const inicios = (ps: Plano[]) => ps.map((_, i) => ps.slice(0, i).reduce((s, p) => s + p.dur, 0));
export const duracionDe = (ps: Plano[]) => ps.reduce((s, p) => s + p.dur, 0);
export const ADS_A_DURACION = duracionDe(planosA());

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

export const AdsA: React.FC<{ gancho?: Gancho; guia?: boolean }> = ({ gancho = "estudiantes", guia = false }) => {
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
      {guia ? <Guia /> : null}
    </AbsoluteFill>
  );
};
