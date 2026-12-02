/**
 * Destacada «Verificadas» (5 historias), storyboard sin voz ni música. 1080×1920, 30 fps.
 * Guion: marketing/instagram/produccion/HL/verificadas/GUION_v1.md. Capturas: public/hl/p5 (las del reel P5).
 * Planos copiados de src/reel/P5.tsx (no se importan: ese archivo lo edita otra sesión). Historia = grupo de planos.
 */
import type React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, useCurrentFrame, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import voz from "./voz-verificadas.json";
import { BODY, C, SAFE_BOTTOM, SAFE_TOP, SAFE_X } from "./kit";
import { BrandMark } from "../ui";
import { ease, Frase, INOUT, pop, Puntero } from "./motion";
import { duracionDe, Historia, type Plano } from "../reel/P5";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const IMG = (n: string) => staticFile(`hl/p5/${n}`);
const ANCHO = 1080 - 2 * SAFE_X;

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
          <span style={{ padding: "14px 34px", borderRadius: 999, background: dark ? C.gold : C.mint, color: dark ? C.forestInk : "#0f4d39", fontFamily: BODY, fontWeight: 700, fontSize: 40 }}>{pill}</span>
        </div>
      ) : null}
      <Frase lines={lines} at={at} size={size} y={top + alto / 2} dark={dark} hl={hl} />
      <div style={{ position: "absolute", left: SAFE_X, right: SAFE_X, top: top + alto + 34, display: "flex", justifyContent: "center", opacity: e, transform: `translateY(${(1 - e) * 24}px)` }}>
        <span style={{ maxWidth: largo ? 860 : ANCHO, textAlign: "center", padding: largo ? 0 : "14px 34px", borderRadius: 999, background: largo ? undefined : dark ? "rgba(255,253,248,.12)" : C.mint, color: dark ? C.paper : "#0f4d39", fontFamily: BODY, fontWeight: 600, fontSize: largo ? 42 : 46, lineHeight: 1.25 }}>{apoyo}</span>
      </div>
    </>
  );
};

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

/* ---------- Aclaración al pie de los planos de «Qué revisamos» ---------- */
const Aclaracion: React.FC<{ top: number; dark?: boolean }> = ({ top, dark }) => {
  const f = useCurrentFrame();
  const e = ease(f, 30, 44);
  return (
    <div style={{ position: "absolute", left: SAFE_X + 40, right: SAFE_X + 40, top, textAlign: "center", fontFamily: BODY, fontWeight: 500, fontSize: 32, lineHeight: 1.3, color: dark ? "rgba(255,253,248,.78)" : C.muted, opacity: e }}>
      La verificación no es garantía de calidad, de convivencia ni de aspectos legales.
    </div>
  );
};

/* ---------- 1.1 Ficha con el sello ya puesto y una lupa encima ---------- */
const V11: React.FC = () => {
  const f = useCurrentFrame();
  const onda = (f % 40) / 40;
  return (
    <>
      <Titulo lines={[["¿Qué", "significa"], ["«Verificada»?"]]} size={128} hl={[2]} apoyo="Te lo mostramos en cuatro pantallas" dark />
      <Tarjeta left={70} top={800} w={940} h={680} at={2} bar bg={C.forestInk}>
        <Lienzo w={940} h={636} src={IMG("hero.jpg")} nw={3600} keys={[{ f: 0, x: 1500, y: 1330, z: 0.34 }, { f: 30, x: 1500, y: 1330, z: 0.35 }, { f: 110, x: 880, y: 1900, z: 0.58 }, { f: 190, x: 880, y: 1900, z: 0.6 }]}>
          {() => (
            <>
              <Img src={IMG("sello.png")} style={{ position: "absolute", left: 1332 - 8, top: 1812 - 8, width: 256 }} />
              {f > 100 ? <div style={{ position: "absolute", left: 1452 - 175, top: 1932 - 175, width: 350, height: 350, borderRadius: "50%", border: `10px solid ${C.gold}`, transform: `scale(${0.85 + onda * 0.25})`, opacity: 1 - onda }} /> : null}
            </>
          )}
        </Lienzo>
      </Tarjeta>
    </>
  );
};

/* ---------- 2.1 Sello que se estampa (igual que P5 2.1) ---------- */
const V21: React.FC = () => {
  const f = useCurrentFrame();
  const golpe = 62;
  const e = ease(f, golpe - 8, golpe + 2);
  const onda = ease(f, golpe, golpe + 22);
  return (
    <>
      <Titulo lines={[["Vamos"], ["en", "persona"]]} size={150} hl={[2]} apoyo="Antes de publicar cada residencia" dark />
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

/* ---------- Bloque «Residencia verificada» ---------- */
const FRASES = [{ x: 63, y: 218, w: 522, h: 60 }];
const Bloque: React.FC<{ top: number }> = ({ top }) => {
  const f = useCurrentFrame();
  const k = 892 / 873;
  const z = 1 + f * 0.0003;
  const r = FRASES[0];
  return (
    <Flota amp={10}><Tarjeta left={SAFE_X} top={top} w={ANCHO} h={730} at={2} tilt={[6, 5]}>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${-f * 0.12}px) scale(${z})` }}>
        <Img src={IMG("verif-sello.png")} style={{ position: "absolute", left: (ANCHO - 290) / 2, top: 26, width: 290 }} />
        <div style={{ position: "absolute", left: 22, top: 316, width: 892 }}>
          <Img src={IMG("verif-texto.png")} style={{ width: 892, display: "block" }} />
          <div style={{ position: "absolute", left: (r.x - 6) * k, top: r.y * k, width: (r.w + 12) * k, height: r.h * k, borderRadius: 10, background: "#ffe08a", mixBlendMode: "multiply", transformOrigin: "left center", transform: `scaleX(${ease(f, 28, 40, 0, 1, INOUT)})` }} />
        </div>
      </div>
    </Tarjeta></Flota>
  );
};
const V31: React.FC = () => (
  <>
    <Titulo lines={[["Qué"], ["revisamos"]]} size={130} hl={[1]} apoyo="Identidad, ubicación y fotos, mediante control presencial" />
    <Bloque top={740} />
    <Aclaracion top={1520} />
  </>
);

const V32: React.FC = () => {
  const f = useCurrentFrame();
  const onda = (f % 36) / 36;
  return (
    <>
      <Titulo lines={[["Dónde", "está"]]} size={160} hl={[1]} apoyo="Dirección comprobada" />
      <Tarjeta left={70} top={660} w={940} h={748} at={2}>
        <Lienzo w={940} h={748} src={IMG("mapa.png")} nw={1404} keys={[{ f: 0, x: 702, y: 652, z: 0.7 }, { f: 14, x: 702, y: 645, z: 0.71 }, { f: 44, x: 515, y: 470, z: 0.95 }, { f: 90, x: 505, y: 462, z: 0.98 }]}>
          {() => (f > 36 ? <div style={{ position: "absolute", left: 447 - 90, top: 150 - 90, width: 180, height: 180, borderRadius: "50%", border: "9px solid #c0521d", transform: `scale(${0.4 + onda})`, opacity: 1 - onda }} /> : null)}
        </Lienzo>
      </Tarjeta>
      <Aclaracion top={1450} />
      <div style={{ position: "absolute", left: 0, right: 0, top: SAFE_BOTTOM - 56, textAlign: "center", fontFamily: BODY, fontSize: 30, color: C.muted }}>Mapa © colaboradores de OpenStreetMap</div>
    </>
  );
};

const V33: React.FC = () => (
  <>
    <Titulo lines={[["Fotos", "y"], ["lugar"]]} size={150} hl={[2]} apoyo="Comparados en la visita" dark />
    <Tarjeta left={60} top={700} w={960} h={840} at={2} bar bg="#154032">
      <Lienzo w={960} h={796} src={IMG("foto.jpg")} nw={2000} keys={[{ f: 0, x: 1000, y: 920, z: 0.48 }, { f: 90, x: 1000, y: 920, z: 0.505 }]} />
    </Tarjeta>
    <Aclaracion top={1570} dark />
  </>
);

/* ---------- 4.1 Beneficio: cierre de la ficha con el cursor sobre la CTA (sin clic), como P5 5.1 ---------- */
const Flota: React.FC<{ children: React.ReactNode; amp?: number }> = ({ children, amp = 14 }) => {
  const f = useCurrentFrame();
  return <div style={{ position: "absolute", inset: 0, transform: `translateY(${Math.sin(f / 10) * amp}px) rotate(${Math.sin(f / 17) * 0.5}deg)` }}>{children}</div>;
};
const V41: React.FC = () => (
  <>
    <Titulo pill="Entonces, ¿qué significa «Verificada»?" lines={[["Reservá", "con"], ["seguridad"], ["y", "confianza"]]} size={118} hl={[2, 4]} apoyo="Sabés qué se revisó" />
    <Flota><Tarjeta left={60} top={930} w={960} h={471} at={2} bg={C.forestInk} tilt={[6, 6]}>
      <Lienzo w={960} h={471} src={IMG("reserva.png")} nw={1344} keys={[{ f: 0, x: 672, y: 330, z: 0.714 }, { f: 229, x: 672, y: 330, z: 0.714 }]}>
        {(z) => <Puntero path={[{ f: 40, x: 1180, y: 250 }, { f: 72, x: 800, y: 500 }, { f: 130, x: 830, y: 480 }, { f: 180, x: 780, y: 520 }]} size={70 / z} />}
      </Lienzo>
    </Tarjeta></Flota>
  </>
);

/* ---------- 5.1 Cierre de preapertura ---------- */
const V51: React.FC = () => {
  const f = useCurrentFrame();
  const e = ease(f, 30, 44);
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 360 + Math.sin(f / 9) * 10, display: "flex", justifyContent: "center", ...pop(f, 2) }}>
        <BrandMark size={130} dark />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560 + Math.sin(f / 11) * 12, display: "flex", justifyContent: "center", ...pop(f, 8) }}>
        <Img src={IMG("sello.png")} style={{ width: 340 }} />
      </div>
      <Frase lines={[["Sumate", "y"], ["enterate", "primero"]]} at={[18, 24, 30, 36]} size={120} y={1090} dark hl={[3]} under={3} />
      <div style={{ position: "absolute", left: SAFE_X, right: SAFE_X, top: 1290, display: "flex", justifyContent: "center", opacity: e, transform: `translateY(${(1 - e) * 24}px)` }}>
        <span style={{ padding: "14px 34px", borderRadius: 999, background: "rgba(255,253,248,.12)", color: C.paper, fontFamily: BODY, fontWeight: 600, fontSize: 46 }}>Antes de la apertura</span>
      </div>
    </>
  );
};

/* ---------- Guion: historias y tiempos ajustados a la voz de Santo (voz-verificadas.json) ---------- */
const FPS = 30;
const PULSO = (FPS * 60) / 110;
/** Cierra cada historia en un pulso de 110 BPM; el último plano absorbe el resto. */
const alPulso = (ps: Plano[]): Plano[] => {
  const fin = Math.round(Math.ceil(duracionDe(ps) / PULSO) * PULSO);
  const extra = fin - duracionDe(ps);
  return ps.map((p, k) => (k === ps.length - 1 ? { ...p, dur: p.dur + extra } : p));
};
export const HISTORIAS: { n: number; ps: Plano[] }[] = [
  { n: 1, ps: [{ id: "1.1", parte: 1, dur: 155, bg: "oscuro", el: <V11 /> }] },
  { n: 2, ps: [{ id: "2.1", parte: 2, dur: 150, bg: "oscuro", el: <V21 /> }] },
  { n: 3, ps: [
    { id: "3.1", parte: 3, dur: 110, bg: "claro", el: <V31 /> },
    { id: "3.2", parte: 3, dur: 90, bg: "claro", el: <V32 /> },
    { id: "3.3", parte: 3, dur: 90, bg: "oscuro", el: <V33 /> },
  ] },
  { n: 4, ps: [{ id: "4.1", parte: 4, dur: 215, bg: "claro", el: <V41 /> }] },
  { n: 5, ps: [{ id: "5.1", parte: 5, dur: 170, bg: "oscuro", el: <V51 /> }] },
].map((h) => ({ ...h, ps: alPulso(h.ps) }));
export const dur = (n: number) => duracionDe(HISTORIAS[n - 1].ps);
export const VERIFICADAS_TOTAL = HISTORIAS.reduce((s, h) => s + dur(h.n), 0);

/* ---------- Sonido: voz, música original a 110 BPM (una pista por historia y una seguida) y efectos CC0 ---------- */
type Clip = { audio: string; seconds: number };
const CLIPS = (voz as unknown as { clips: Record<string, Clip> }).clips;
const VOZ: Record<string, string> = { "1.1": "hl-verificadas-1.1", "2.1": "hl-verificadas-2.1", "3.1": "p5-3.1", "3.2": "p5-3.2", "3.3": "p5-3.3", "4.1": "hl-verificadas-4.1", "5.1": "hl-verificadas-5.1" };
const FX = {
  whoosh: { src: "hl/sfx/fs-507466.mp3", vol: 0.32, lag: 9 },
  whoosh2: { src: "hl/sfx/fs-389590.mp3", vol: 0.9, lag: 3 },
  campana: { src: "hl/sfx/fs-878601.mp3", vol: 0.7, lag: 4 },
} as const;

const Sonido: React.FC<{ n: number; pista: string }> = ({ n, pista }) => {
  const ps = HISTORIAS[n - 1].ps;
  const ini = ps.map((_, k) => ps.slice(0, k).reduce((s, p) => s + p.dur, 0));
  const fx: [keyof typeof FX, number][] = [
    ...ps.slice(1).map((_, k): [keyof typeof FX, number] => [k % 2 ? "whoosh2" : "whoosh", ini[k + 1] + 5]),
    ...(n === 2 ? [["campana", 62] as [keyof typeof FX, number]] : []),
    ...(n === 5 ? [["campana", 12] as [keyof typeof FX, number]] : []),
  ];
  return (
    <>
      <Audio src={staticFile(pista)} volume={0.13} />
      {ps.map((p, k) => (
        <Sequence key={p.id} from={ini[k] + 12}>
          <Audio src={staticFile(CLIPS[VOZ[p.id]].audio)} volume={1} />
        </Sequence>
      ))}
      {fx.map(([x, f], k) => (
        <Sequence key={k} from={Math.max(0, Math.round(f - FX[x].lag))} durationInFrames={50}>
          <Audio src={staticFile(FX[x].src)} volume={FX[x].vol} />
        </Sequence>
      ))}
    </>
  );
};

export const Verificadas: React.FC<{ n: number }> = ({ n }) => (
  <AbsoluteFill>
    <Historia ps={HISTORIAS[n - 1].ps} />
    <Sonido n={n} pista={`hl/musica/verificadas-${n}.wav`} />
  </AbsoluteFill>
);
