/**
 * Reel P5 «Verificación» (storyboard, sin voz ni música). 1080×1920, 30 fps, ~40 s.
 * Guion aprobado: marketing/instagram/produccion/P5/guion.md §3. Capturas: produccion/P5/cap-p5.mjs → storyboard/prep-p5.py → public/hl/p5.
 * Gramática de planos de src/hl/motion.tsx. Texto y foco dentro de la zona segura (SAFE_X, SAFE_TOP, SAFE_BOTTOM).
 * Partes 1 a 5 autocontenidas (tiempos locales por plano): sirven después como cinco historias de «Verificadas».
 */
import type React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import voz from "./voz-p5.json";
import { BODY, C, DISPLAY, SAFE_BOTTOM, SAFE_TOP, SAFE_X } from "../hl/kit";
import { BrandMark } from "../ui";
import { Claro, ease, Frase, INOUT, Oscuro, pop, Puntero, Tilde } from "../hl/motion";

const BASE = "#082a20";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const IMG = (n: string) => staticFile(`hl/p5/${n}`);
const FOTO = (n: string) => staticFile(`photos/stock-${n}.jpg`);
const TT = 14; // transición: 0,47 s
const ANCHO = 1080 - 2 * SAFE_X; // 936

/* ---------- Título: frase gigante + apoyo, desde SAFE_TOP ---------- */
const Titulo: React.FC<{ lines: string[][]; size: number; hl?: number[]; apoyo: string; dark?: boolean; pill?: string }> = ({ lines, size, hl, apoyo, dark, pill }) => {
  const f = useCurrentFrame();
  const n = lines.flat().length;
  const at = Array.from({ length: n }, (_, i) => 4 + i * 4);
  const top = SAFE_TOP + (pill ? 96 : 10);
  const alto = lines.length * size;
  const largo = apoyo.length > 34;
  const e = ease(f, 8 + n * 4, 18 + n * 4);
  return (
    <>
      {pill ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: SAFE_TOP, display: "flex", justifyContent: "center", ...pop(f, 2) }}>
          <span style={{ padding: "14px 34px", borderRadius: 999, background: C.gold, color: C.forestInk, fontFamily: BODY, fontWeight: 700, fontSize: 40 }}>{pill}</span>
        </div>
      ) : null}
      <Frase lines={lines} at={at} size={size} y={top + alto / 2} dark={dark} hl={hl} />
      {apoyo ? (
        <div style={{ position: "absolute", left: SAFE_X, right: SAFE_X, top: top + alto + 34, display: "flex", justifyContent: "center", opacity: e, transform: `translateY(${(1 - e) * 24}px)` }}>
          <span style={{ maxWidth: largo ? 860 : ANCHO, textAlign: "center", padding: largo ? 0 : "14px 34px", borderRadius: 999, background: largo ? undefined : dark ? "rgba(255,253,248,.12)" : C.mint, color: dark ? C.paper : "#0f4d39", fontFamily: BODY, fontWeight: 600, fontSize: largo ? 42 : 46, lineHeight: 1.25 }}>{apoyo}</span>
        </div>
      ) : null}
    </>
  );
};

/* ---------- Vista: ventana sobre una captura, con cámara por claves en píxeles de la imagen ---------- */
type Key = { f: number; x: number; y: number; z: number };
const camara = (f: number, ks: Key[]) => {
  const fs = ks.map((k) => k.f);
  const v = (s: (k: Key) => number) => (ks.length === 1 ? s(ks[0]) : interpolate(f, fs, ks.map(s), { ...cl, easing: INOUT }));
  return { x: v((k) => k.x), y: v((k) => k.y), z: v((k) => k.z) };
};
const Tarjeta: React.FC<{ left: number; top: number; w: number; h: number; at?: number; tilt?: [number, number]; bar?: boolean; bg?: string; radius?: number; children: React.ReactNode }> = ({ left, top, w, h, at = 0, tilt = [7, -6], bar, bg = C.paper, radius = 32, children }) => {
  const f = useCurrentFrame();
  const p = pop(f, at);
  const rx = interpolate(f, [at, at + 60], [tilt[0], tilt[0] * 0.2], cl);
  const ry = interpolate(f, [at, at + 60], [tilt[1], tilt[1] * 0.2], cl);
  const b = bar ? 44 : 0;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2200 }}>
      <div style={{ position: "absolute", left, top: top + Math.sin(f / 15) * 5, width: w, height: h, borderRadius: radius, overflow: "hidden", background: bg, boxShadow: "0 50px 100px rgba(0,0,0,.30), 0 10px 26px rgba(0,0,0,.16)", opacity: p.opacity, filter: p.filter, transform: `rotateX(${rx}deg) rotateY(${ry + Math.sin(f / 38) * 1.6}deg) ${p.transform} scale(${1 + f * 0.00016})` }}>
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
/** Contenido en coordenadas nativas de la imagen; `children` recibe el zoom para compensar tamaños. */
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

/* ---------- 1.1 Fotos que pasan ---------- */
const P11: React.FC<{ lines: string[][]; size: number; hl: number[] }> = ({ lines, size, hl }) => {
  const f = useCurrentFrame();
  const top = 830, alto = SAFE_BOTTOM - top, fh = 580, gap = 30;
  const y = interpolate(f, [12, 112], [0, 3 * fh + 2 * gap - alto], { ...cl, easing: INOUT });
  return (
    <>
      <Titulo lines={lines} size={size} hl={hl} apoyo="" pill="Para familias" dark />
      <div style={{ position: "absolute", left: SAFE_X, top, width: ANCHO, height: alto, overflow: "hidden", borderRadius: 32, ...pop(f, 4) }}>
        {["habitacion-compartida", "cuarto-escritorio", "mesas-compartidas"].map((n, i) => (
          <div key={n} style={{ position: "absolute", left: 0, top: i * (fh + gap) - y, width: ANCHO, height: fh, borderRadius: 32, overflow: "hidden", background: C.cream2 }}>
            <div style={{ height: 40, display: "flex", alignItems: "center", gap: 10, paddingLeft: 20 }}>
              {["#e8a598", "#ecd08d", "#a9d1b6"].map((c) => <span key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c }} />)}
            </div>
            <div style={{ height: fh - 40, overflow: "hidden" }}>
              <Img src={FOTO(n)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1 + f * 0.0012})` }} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

/* ---------- 2.1 Sello que se estampa ---------- */
const P21: React.FC = () => {
  const f = useCurrentFrame();
  const golpe = 62;
  const e = ease(f, golpe - 8, golpe + 2);
  const onda = ease(f, golpe, golpe + 22);
  return (
    <>
      <Titulo lines={[["Vamos"], ["en", "persona"]]} size={150} hl={[2]} apoyo="Antes de publicar" dark />
      <Tarjeta left={70} top={730} w={940} h={680} at={2} bar bg={C.forestInk}>
        <Lienzo w={940} h={636} src={IMG("hero.jpg")} nw={3600} keys={[{ f: 0, x: 1500, y: 1330, z: 0.34 }, { f: 18, x: 1500, y: 1330, z: 0.35 }, { f: 54, x: 905, y: 1790, z: 0.6 }, { f: 130, x: 905, y: 1790, z: 0.63 }]}>
          {() => <Img src={IMG("sello.png")} style={{ position: "absolute", left: 1332 - 8, top: 1812 - 8, width: 256, opacity: e }} />}
        </Lienzo>
      </Tarjeta>
      <div style={{ position: "absolute", left: 560, top: 1250, width: 420, height: 420, ...pop(f, golpe - 14) }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: C.forestInk, border: "8px solid #c0521d", boxSizing: "border-box", boxShadow: "0 30px 70px rgba(0,0,0,.45)" }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: `8px solid ${C.gold}`, transform: `scale(${1 + onda * 0.35})`, opacity: f < golpe ? 0 : 1 - onda }} />
        <Img src={IMG("sello.png")} style={{ position: "absolute", left: 22, top: 22, width: 376, opacity: e, transform: `scale(${2.2 - 1.2 * e}) rotate(${-16 + 8 * e}deg)` }} />
      </div>
    </>
  );
};

/* ---------- Bloque «Residencia verificada» (captura recompuesta en vertical) ---------- */
// Cajas de cada frase en px de verif-texto.png (cap-p5.mjs r-verif, menos el recorte x=345, y=8).
const FRASES = [
  { x: 63, y: 218, w: 522, h: 60 },
  { x: 607, y: 218, w: 233, h: 60 },
  { x: 50, y: 280, w: 462, h: 60 },
];
const Bloque: React.FC<{ top: number; marcas: [number, number][] }> = ({ top, marcas }) => {
  const f = useCurrentFrame();
  const k = 892 / 873;
  const z = 1 + f * 0.0003;
  return (
    <Tarjeta left={SAFE_X} top={top} w={ANCHO} h={730} at={2} tilt={[6, 5]}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${z})` }}>
        <Img src={IMG("verif-sello.png")} style={{ position: "absolute", left: (ANCHO - 290) / 2, top: 26, width: 290 }} />
        <div style={{ position: "absolute", left: 22, top: 316, width: 892 }}>
          <Img src={IMG("verif-texto.png")} style={{ width: 892, display: "block" }} />
          {marcas.map(([i, at]) => {
            const r = FRASES[i];
            return <div key={i} style={{ position: "absolute", left: (r.x - 6) * k, top: r.y * k, width: (r.w + 12) * k, height: r.h * k, borderRadius: 10, background: "#ffe08a", mixBlendMode: "multiply", transformOrigin: "left center", transform: `scaleX(${ease(f, at, at + 12, 0, 1, INOUT)})` }} />;
          })}
        </div>
      </div>
    </Tarjeta>
  );
};

const P31: React.FC = () => (
  <>
    <Titulo lines={[["Quién"], ["responde"]]} size={150} hl={[1]} apoyo="Identidad controlada" />
    <Bloque top={780} marcas={[[0, 28]]} />
  </>
);

/* ---------- 3.2 Mapa ---------- */
const P32: React.FC = () => {
  const f = useCurrentFrame();
  const onda = (f % 36) / 36;
  return (
    <>
      <Titulo lines={[["Dónde", "está"]]} size={160} hl={[1]} apoyo="Dirección comprobada" />
      <Tarjeta left={70} top={660} w={940} h={905} at={2}>
        <Lienzo w={940} h={905} src={IMG("mapa.png")} nw={1404} keys={[{ f: 0, x: 702, y: 652, z: 0.7 }, { f: 14, x: 702, y: 645, z: 0.71 }, { f: 44, x: 515, y: 470, z: 0.95 }, { f: 90, x: 505, y: 462, z: 0.98 }]}>
            {() => (f > 36 ? <div style={{ position: "absolute", left: 447 - 90, top: 150 - 90, width: 180, height: 180, borderRadius: "50%", border: "9px solid #c0521d", transform: `scale(${0.4 + onda})`, opacity: 1 - onda }} /> : null)}
        </Lienzo>
      </Tarjeta>
      <div style={{ position: "absolute", left: 0, right: 0, top: SAFE_BOTTOM - 56, textAlign: "center", fontFamily: BODY, fontSize: 30, color: C.muted }}>Mapa © colaboradores de OpenStreetMap</div>
    </>
  );
};

/* ---------- 3.3 Foto en pantalla completa ---------- */
const P33: React.FC = () => (
  <>
    <Titulo lines={[["Fotos", "y"], ["lugar"]]} size={150} hl={[2]} apoyo="Comparados en la visita" dark />
    <Tarjeta left={60} top={720} w={960} h={927} at={2} bar bg="#154032">
      <Lienzo w={960} h={883} src={IMG("foto.jpg")} nw={2000} keys={[{ f: 0, x: 1000, y: 920, z: 0.48 }, { f: 90, x: 1000, y: 920, z: 0.505 }]} />
    </Tarjeta>
  </>
);

/* ---------- 4.1 Tres puntos ---------- */
const P41: React.FC = () => {
  const f = useCurrentFrame();
  const at = [28, 50, 72];
  return (
    <>
      <Titulo lines={[["Tres", "puntos"], ["revisados"]]} size={122} hl={[2]} apoyo="Identidad, ubicación y fotos revisadas por EstuRed mediante control presencial" />
      <Bloque top={750} marcas={at.map((a, i): [number, number] => [i, a])} />
      <div style={{ position: "absolute", left: 0, right: 0, top: SAFE_BOTTOM - 140, display: "flex", justifyContent: "center", gap: 90 }}>
        {at.map((a) => <div key={a} style={{ width: 120, height: 120, opacity: f >= a + 6 ? 1 : 0 }}><Tilde at={a + 6} size={120} ring /></div>)}
      </div>
    </>
  );
};

/* ---------- 4.2 Habitaciones (sin botones; fotos solo de stock) ---------- */
const P42: React.FC = () => (
  <>
    <Titulo lines={[["Precios", "y"], ["disponibilidad"]]} size={112} hl={[2]} apoyo="Los informa cada residencia" />
    <Tarjeta left={290} top={650} w={500} h={656} at={2} tilt={[6, 6]}><Img src={IMG("hab-1.png")} style={{ width: 500 }} /></Tarjeta>
    <Tarjeta left={SAFE_X} top={1340} w={456} h={309} at={30} tilt={[5, 6]}><Img src={IMG("hab-2.png")} style={{ width: 456 }} /></Tarjeta>
    <Tarjeta left={SAFE_X + 480} top={1340} w={456} h={309} at={44} tilt={[5, -6]}><Img src={IMG("hab-3.png")} style={{ width: 456 }} /></Tarjeta>
  </>
);

/* ---------- 4.3 Reglas y preguntas: recorrido y un toque ---------- */
const P43: React.FC = () => {
  const f = useCurrentFrame();
  const w = 940, h = 920, k = w / 1344, yP = 1130 * k + 70; // margen: la franja verde de «Preguntas» no asoma bajo las reglas
  const toque = 86;
  const y = interpolate(f, [46, 64], [0, yP + 40], { ...cl, easing: INOUT }) + interpolate(f, [0, 46], [0, 14], cl);
  const abierta = ease(f, toque + 3, toque + 9);
  return (
    <>
      <Titulo lines={[["Leé", "antes"], ["de", "elegir"]]} size={140} hl={[3]} apoyo="Reglas y preguntas" dark />
      <Tarjeta left={70} top={700} w={w} h={h} at={2} bg={C.cream}>
        <div style={{ position: "absolute", left: 0, top: -y, width: w }}>
          <Img src={IMG("reglas.png")} style={{ position: "absolute", left: 36, top: 0, width: w - 36 }} />
          <Img src={IMG("preguntas-1.png")} style={{ position: "absolute", left: 0, top: yP, width: w }} />
          <div style={{ position: "absolute", left: 0, top: yP, width: w, height: 2328 * k, background: C.cream, opacity: abierta }}>
            <Img src={IMG("preguntas-2.png")} style={{ width: w }} />
          </div>
          <Puntero path={[{ f: 64, x: 760, y: yP + 1500 * k }, { f: toque - 4, x: 470, y: yP + 1185 * k }]} clicks={[toque]} size={76} />
        </div>
      </Tarjeta>
    </>
  );
};

/* ---------- 5.1 Reservá con confianza: cierre de la ficha, con el cursor sobre la CTA (sin clic) ---------- */
const P51: React.FC = () => (
  <>
    <Titulo lines={[["Reservá", "con"], ["confianza"]]} size={140} hl={[2]} apoyo="Sabés qué se revisó" />
    <Tarjeta left={60} top={900} w={960} h={471} at={2} bg={C.forestInk} tilt={[6, 6]}>
      <Lienzo w={960} h={471} src={IMG("reserva.png")} nw={1344} keys={[{ f: 0, x: 672, y: 330, z: 0.714 }, { f: 182, x: 672, y: 330, z: 0.98 }]}>
        {(z) => <Puntero path={[{ f: 34, x: 1180, y: 250 }, { f: 66, x: 800, y: 500 }]} size={70 / z} />}
      </Lienzo>
    </Tarjeta>
  </>
);

/* ---------- 5.2 Soporte: botón y formulario, sin enviar ---------- */
const FORM_NH = 1239; // alto de soporte-form.png (1440 de ancho)
const FORM_H = Math.round((FORM_NH * 960) / 1440);
const P52: React.FC = () => {
  const f = useCurrentFrame();
  const toque = 46, cambio = 58;
  return (
    <>
      <Titulo lines={[["¿Algo", "no"], ["coincide?"]]} size={150} hl={[2]} apoyo="Abrís un caso de Soporte" dark />
      {f < cambio + 8 ? (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - ease(f, cambio, cambio + 8) }}>
          <Tarjeta left={60} top={900} w={960} h={552} at={2} tilt={[6, 6]}>
            <Img src={IMG("soporte-boton.png")} style={{ width: 960 }} />
            <Puntero path={[{ f: 20, x: 760, y: 500 }, { f: toque - 4, x: 255, y: 418 }]} clicks={[toque]} size={80} />
          </Tarjeta>
        </div>
      ) : null}
      {f >= cambio ? (
        <Tarjeta left={60} top={740} w={960} h={FORM_H + 44} at={cambio} bar bg="#faf5ea">
          <Lienzo w={960} h={FORM_H} src={IMG("soporte-form.png")} nw={1440} keys={[{ f: cambio, x: 720, y: FORM_NH / 2, z: 960 / 1440 }, { f: 140, x: 720, y: FORM_NH / 2, z: 0.86 }]}>
            {(z) => <Puntero path={[{ f: cambio + 26, x: 1150, y: FORM_NH - 40 }, { f: cambio + 50, x: 560, y: FORM_NH - 270 }]} clicks={[cambio + 54]} size={70 / z} />}
          </Lienzo>
        </Tarjeta>
      ) : null}
    </>
  );
};

/* ---------- Cierre ---------- */
const Cierre: React.FC<{ lines: string[][]; hl: number[]; size: number }> = ({ lines, hl, size }) => {
  const f = useCurrentFrame();
  const n = lines.flat().length;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560 + Math.sin(f / 9) * 14, display: "flex", justifyContent: "center", ...pop(f, 4) }}>
        <BrandMark size={170} dark />
      </div>
      <Frase lines={lines} at={Array.from({ length: n }, (_, i) => 10 + i * 6)} size={size} y={1050} dark hl={hl} under={n - 1} />
    </>
  );
};

/* ---------- Guion: partes y tiempos provisionales (se ajustan a la voz) ---------- */
export type Plano = { id: string; parte: number; dur: number; bg: "oscuro" | "claro"; el: React.ReactNode };
export type Opciones = { gancho?: { lines: string[][]; size: number; hl: number[] }; cierre?: { lines: string[][]; hl: number[]; size: number } };

export const planos = ({
  gancho = { lines: [["¿Y", "si", "no", "es"], ["como", "en"], ["las", "fotos?"]], size: 130, hl: [6, 7] },
  cierre = { lines: [["Creá", "tu", "cuenta"], ["y", "sumate", "ya"]], hl: [4, 5], size: 140 },
}: Opciones = {}): Plano[] => [
  { id: "1.1", parte: 1, dur: 105, bg: "oscuro", el: <P11 {...gancho} /> },
  { id: "2.1", parte: 2, dur: 143, bg: "oscuro", el: <P21 /> },
  { id: "3.1", parte: 3, dur: 96, bg: "claro", el: <P31 /> },
  { id: "3.2", parte: 3, dur: 84, bg: "claro", el: <P32 /> },
  { id: "3.3", parte: 3, dur: 84, bg: "oscuro", el: <P33 /> },
  { id: "4.1", parte: 4, dur: 108, bg: "claro", el: <P41 /> },
  { id: "4.2", parte: 4, dur: 153, bg: "claro", el: <P42 /> },
  { id: "4.3", parte: 4, dur: 124, bg: "oscuro", el: <P43 /> },
  { id: "5.1", parte: 5, dur: 182, bg: "claro", el: <P51 /> },
  { id: "5.2", parte: 5, dur: 140, bg: "oscuro", el: <P52 /> },
  { id: "6.1", parte: 6, dur: 96, bg: "oscuro", el: <Cierre {...cierre} /> },
];

export const inicios = (ps: Plano[]) => ps.map((_, i) => ps.slice(0, i).reduce((s, p) => s + p.dur, 0));
export const duracionDe = (ps: Plano[]) => ps.reduce((s, p) => s + p.dur, 0);

/** Planos con transición suave de 14 frames (copiado de HistoriaLenta, P4.tsx), con tiempos locales por plano. */
export const Historia: React.FC<{ ps: Plano[] }> = ({ ps }) => {
  const f = useCurrentFrame();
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
    </AbsoluteFill>
  );
};

/* ---------- Sonido: voz de Santo (voz-p5.json), música continua a 110 BPM y efectos CC0 de «Costos» ---------- */
const FPS = 30;
const PULSO = (FPS * 60) / 110;
type Clip = { audio: string; seconds: number };
const CLIPS = (voz as unknown as { clips: Record<string, Clip> }).clips;
/** Frame local (desde el inicio del plano) en que entra la voz. */
const VOZ_L: Record<string, number> = { "1.1": 12, "4.3": 16 };
const FX = {
  whoosh: { src: "hl/sfx/fs-507466.mp3", vol: 0.32, lag: 9 },
  whoosh2: { src: "hl/sfx/fs-389590.mp3", vol: 0.9, lag: 3 },
  clic: { src: "hl/sfx/fs-629020.mp3", vol: 0.45, lag: 7 },
  campana: { src: "hl/sfx/fs-878601.mp3", vol: 0.7, lag: 4 },
} as const;

/** Lleva cada corte al pulso de 110 BPM más cercano (hasta 4 frames) y cierra la pista en un pulso. */
const alPulso = (ps: Plano[]): Plano[] => {
  const ini = inicios(ps).map((f, k) => (k === 0 ? 0 : Math.abs(Math.round(f / PULSO) * PULSO - f) <= 4 ? Math.round(Math.round(f / PULSO) * PULSO) : f));
  const total = duracionDe(ps);
  const fin = Math.round(Math.ceil(total / PULSO) * PULSO);
  return ps.map((p, k) => ({ ...p, dur: (k + 1 < ps.length ? ini[k + 1] : fin) - ini[k] }));
};
const PLANOS = alPulso(planos());
export const P5_DURACION = duracionDe(PLANOS);
const INI = inicios(PLANOS);
const en = (id: string) => INI[PLANOS.findIndex((p) => p.id === id)];

const Sonido: React.FC = () => {
  const fx: [keyof typeof FX, number][] = [
    ...PLANOS.slice(1).map((p, k): [keyof typeof FX, number] => [k % 2 ? "whoosh2" : "whoosh", INI[k + 1] + 5]),
    ["campana", en("2.1") + 62],
    ...[34, 56, 78].map((a): [keyof typeof FX, number] => ["campana", en("4.1") + a]),
    ["clic", en("4.3") + 86], ["clic", en("5.2") + 46], ["clic", en("5.2") + 112],
    ["campana", en("6.1") + 12],
  ];
  return (
    <>
      <Audio src={staticFile("hl/musica/p5-verificacion.wav")} volume={0.13} />
      {PLANOS.map((p) => (
        <Sequence key={p.id} from={en(p.id) + (VOZ_L[p.id] ?? 10)}>
          <Audio src={staticFile(CLIPS[`p5-${p.id}`].audio)} volume={1} />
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

export const P5Verificacion: React.FC = () => (<>
  <Historia ps={PLANOS} />
  <Sonido />
</>);
