/**
 * Reel P6 «La misma pregunta» (storyboard, sin voz ni música). 1080×1920, 30 fps, ~34 s.
 * Guion aprobado: marketing/instagram/produccion/P6/guion.md. Capturas: produccion/P6/storyboard/prep-p6.py → public/hl/p6.
 * Misma gramática que P5.tsx (Titulo, Tarjeta, Lienzo, Historia). Texto y foco dentro de la zona segura.
 * Sin montos, contadores de resultados ni cupo de fundadoras.
 */
import type React from "react";
import { Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import voz from "./voz-p6.json";
import { BODY, C, SAFE_TOP, SAFE_X } from "../hl/kit";
import { BrandMark } from "../ui";
import { ease, Frase, INOUT, pop, Puntero } from "../hl/motion";
import { duracionDe, Historia, inicios, type Plano } from "./P5";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const IMG = (n: string) => staticFile(`hl/p6/${n}`);
const ANCHO = 1080 - 2 * SAFE_X; // 936

/* ---------- Título: frase gigante + apoyo, desde SAFE_TOP (igual que P5) ---------- */
export const Titulo: React.FC<{ lines: string[][]; size: number; hl?: number[]; apoyo: string; dark?: boolean; pill?: string }> = ({ lines, size, hl, apoyo, dark, pill }) => {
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

/* ---------- Tarjeta y Lienzo (igual que P5) ---------- */
export type Key = { f: number; x: number; y: number; z: number };
const camara = (f: number, ks: Key[]) => {
  const fs = ks.map((k) => k.f);
  const v = (s: (k: Key) => number) => (ks.length === 1 ? s(ks[0]) : interpolate(f, fs, ks.map(s), { ...cl, easing: INOUT }));
  return { x: v((k) => k.x), y: v((k) => k.y), z: v((k) => k.z) };
};
export const Tarjeta: React.FC<{ left: number; top: number; w: number; h: number; at?: number; tilt?: [number, number]; bar?: boolean | string; bg?: string; radius?: number; children: React.ReactNode }> = ({ left, top, w, h, at = 0, tilt = [7, -6], bar, bg = C.paper, radius = 32, children }) => {
  const f = useCurrentFrame();
  const p = pop(f, at);
  const rx = interpolate(f, [at, at + 60], [tilt[0], tilt[0] * 0.2], cl);
  const ry = interpolate(f, [at, at + 60], [tilt[1], tilt[1] * 0.2], cl);
  const b = bar ? 44 : 0;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2200 }}>
      <div style={{ position: "absolute", left, top: top + Math.sin(f / 15) * 5, width: w, height: h, borderRadius: radius, overflow: "hidden", background: bg, boxShadow: "0 50px 100px rgba(0,0,0,.30), 0 10px 26px rgba(0,0,0,.16)", opacity: p.opacity, filter: p.filter, transform: `rotateX(${rx}deg) rotateY(${ry + Math.sin(f / 38) * 1.6}deg) ${p.transform} scale(${1 + f * 0.0003})` }}>
        {bar ? (
          <div style={{ height: b, background: C.cream2, display: "flex", alignItems: "center", gap: 10, paddingLeft: 20 }}>
            {["#e8a598", "#ecd08d", "#a9d1b6"].map((c) => <span key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />)}
            {typeof bar === "string" ? (
              <span style={{ marginLeft: 18, padding: "4px 22px", borderRadius: 999, background: C.paper, fontFamily: BODY, fontWeight: 600, fontSize: 22, color: C.ink }}>{bar}</span>
            ) : null}
          </div>
        ) : null}
        <div style={{ position: "relative", width: w, height: h - b, overflow: "hidden" }}>{children}</div>
      </div>
    </div>
  );
};
export const Lienzo: React.FC<{ w: number; h: number; keys: Key[]; src: string; nw: number; children?: (z: number) => React.ReactNode }> = ({ w, h, keys, src, nw, children }) => {
  const f = useCurrentFrame();
  const c0 = camara(f, keys);
  const c = { ...c0, z: c0.z * (1 + f * 0.0006) };
  return (
    <div style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${w / 2 - c.x * c.z}px, ${h / 2 - c.y * c.z}px) scale(${c.z})` }}>
      <Img src={src} style={{ display: "block", width: nw, maxWidth: "none" }} />
      {children?.(c.z)}
    </div>
  );
};

/* ---------- Burbuja de consulta (mismo estilo que P3, diapositiva 2) ---------- */
export const Burbuja: React.FC<{ text: string; at: number; left?: number; right?: number; top: number; rot: number; mint?: boolean; size?: number }> = ({ text, at, left, right, top, rot, mint, size = 46 }) => {
  const f = useCurrentFrame();
  const p = pop(f, at);
  return (
    <div style={{ position: "absolute", left, right, top: top + Math.sin(f / 11 + at) * 9, opacity: p.opacity, filter: p.filter, transform: `${p.transform} rotate(${rot}deg)`, transformOrigin: mint ? "right bottom" : "left bottom" }}>
      <span style={{ display: "inline-block", whiteSpace: "nowrap", padding: "30px 44px", borderRadius: mint ? "44px 44px 10px 44px" : "44px 44px 44px 10px", background: mint ? C.mint : C.paper, color: C.ink, fontFamily: BODY, fontWeight: 700, fontSize: size, lineHeight: 1.2, boxShadow: "0 18px 44px rgba(0,0,0,.22)" }}>{text}</span>
    </div>
  );
};

/* ---------- 1.1 Las consultas de siempre se apilan ---------- */
const CONSULTAS = ["¿Tienen disponibilidad?", "¿Qué incluye la mensualidad?", "¿Tienen habitación individual?", "¿Tienen toque de queda?", "¿La cocina está equipada?", "¿Tienen wifi?"];
const P11: React.FC = () => (
  <>
    <Titulo lines={[["¿Otra", "vez", "la"], ["misma", "pregunta?"]]} size={118} hl={[3, 4]} apoyo="" pill="Para residencias" dark />
    {CONSULTAS.map((t, i) => (
      <Burbuja key={t} text={t} at={14 + i * 13} top={720 + i * 148} rot={[-2, 1.5, 1, -1.5, -1, 1.5][i]} mint={i % 2 === 1} {...(i % 2 === 1 ? { right: SAFE_X + 10 } : { left: SAFE_X + 10 })} />
    ))}
  </>
);

/* ---------- 2.1 Ficha: galería y servicios (sin la columna de precios) ---------- */
const P21: React.FC = () => (
  <>
    <Titulo lines={[["Tu", "ficha"], ["responde"]]} size={150} hl={[2]} apoyo="Fotos, servicios y habitaciones" />
    <Tarjeta left={70} top={720} w={940} h={900} at={2} bar>
      <Lienzo w={940} h={856} src={IMG("vivir.png")} nw={1480} keys={[{ f: 0, x: 740, y: 700, z: 0.635 }, { f: 22, x: 740, y: 700, z: 0.64 }, { f: 92, x: 664, y: 1060, z: 0.74 }, { f: 120, x: 664, y: 1070, z: 0.75 }]} />
    </Tarjeta>
  </>
);

/* ---------- 2.2 Una sola vez: una pregunta se abre y la ficha se aleja como página web ---------- */
const PREG_W = 760;
const PK = PREG_W / 1344;
const P22: React.FC = () => {
  const f = useCurrentFrame();
  const toque = 50, cambio = 104;
  const y0 = 430 * PK + interpolate(f, [0, cambio], [0, 30], cl);
  const abierta = ease(f, toque + 3, toque + 9);
  const sale = ease(f, cambio, cambio + 12);
  const scroll = interpolate(f, [cambio + 30, 200], [0, 300], { ...cl, easing: INOUT });
  return (
    <>
      <Titulo lines={[["Una", "sola", "vez"]]} size={150} hl={[2]} apoyo="Como tu propia página web" dark />
      {f < cambio + 12 ? (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - sale, transform: `scale(${1 - sale * 0.12})`, transformOrigin: "540px 1150px" }}>
          <Tarjeta left={160} top={650} w={PREG_W} h={1000} at={2} bg={C.forestInk} tilt={[6, 6]}>
            <div style={{ position: "absolute", left: 0, top: -y0, width: PREG_W }}>
              <Img src={IMG("preguntas-1.png")} style={{ position: "absolute", left: 0, top: 0, width: PREG_W }} />
              <div style={{ position: "absolute", left: 0, top: 0, width: PREG_W, opacity: abierta }}>
                <Img src={IMG("preguntas-2.png")} style={{ width: PREG_W }} />
              </div>
              <Puntero path={[{ f: 14, x: 640, y: 1500 * PK }, { f: toque - 4, x: 672 * PK, y: 1185 * PK }]} clicks={[toque]} size={76} />
            </div>
          </Tarjeta>
        </div>
      ) : null}
      {f >= cambio ? (
        <Tarjeta left={70} top={660} w={940} h={980} at={cambio} bar="estured.com/r/residencia-norte-demo" bg={C.cream} tilt={[5, -5]}>
          <div style={{ position: "absolute", left: 0, top: -scroll, width: 940 }}>
            <Img src={IMG("hero.jpg")} style={{ display: "block", width: 940 }} />
            <Img src={IMG("vivir.png")} style={{ display: "block", width: 820, margin: "30px 0 0 60px" }} />
          </div>
        </Tarjeta>
      ) : null}
    </>
  );
};

/* ---------- 3.1 Tu link: consulta y respuesta con la vista previa (como P3, diapositiva 4) ---------- */
const P31: React.FC = () => {
  const f = useCurrentFrame();
  const p = pop(f, 30);
  const brillo = ease(f, 70, 84, 0, 1, INOUT);
  return (
    <>
      <Titulo lines={[["Tu", "link"]]} size={170} hl={[1]} apoyo="Tu ficha, con link propio" dark />
      <Burbuja text="¿Qué habitaciones tienen?" at={8} left={SAFE_X} top={640} rot={-1} size={44} />
      <div style={{ position: "absolute", left: 180, top: 800 + Math.sin(f / 15) * 4, width: 828, padding: 18, borderRadius: 40, background: C.mint, boxShadow: "0 30px 70px rgba(0,0,0,.30)", opacity: p.opacity, filter: p.filter, transform: p.transform, transformOrigin: "right top" }}>
        <div style={{ borderRadius: 28, overflow: "hidden", background: C.paper }}>
          <Img src={IMG("link.jpg")} style={{ display: "block", width: 792 }} />
          <div style={{ padding: "22px 30px 26px", fontFamily: BODY }}>
            <div style={{ fontWeight: 700, fontSize: 36, color: C.ink }}>Residencia Norte</div>
            <div style={{ fontSize: 30, lineHeight: 1.3, color: C.muted, marginTop: 6 }}>Residencia Norte: residencia estudiantil verificada en Palermo, CABA. Mirá fotos, servicios y reglas…</div>
          </div>
        </div>
        <div style={{ padding: "24px 18px 18px", fontFamily: BODY, fontSize: 36, lineHeight: 1.3, color: C.ink }}>¡Hola! Gracias por escribirnos a Residencia Norte.</div>
        <div style={{ margin: "0 0 0", padding: "18px 0", borderRadius: 999, border: `5px solid ${C.gold}`, background: C.paper, textAlign: "center", fontFamily: BODY, fontWeight: 700, fontSize: 38, color: C.forestInk, transform: `scale(${1 + Math.sin(Math.PI * brillo) * 0.06})`, boxShadow: brillo > 0 && brillo < 1 ? `0 0 ${40 * Math.sin(Math.PI * brillo)}px ${C.gold}` : undefined }}>estured.com/r/residencia-norte-demo</div>
      </div>
    </>
  );
};

/* ---------- 3.2 Solicitudes ordenadas: tarjeta grande (fecha y estado) y detalle (sin tarifa) ---------- */
const P32: React.FC = () => {
  const toque = 48;
  const camH = Math.round((220 * ANCHO) / 672);
  const detH = Math.round((672 * ANCHO) / 1478);
  return (
    <>
      <Titulo lines={[["Solicitudes"], ["ordenadas"]]} size={130} hl={[1]} apoyo="Con fecha y estado" />
      <Tarjeta left={SAFE_X} top={720} w={ANCHO} h={camH} at={2} tilt={[5, 6]} radius={30} bg={C.mint}>
        <Img src={IMG("sol-camila.png")} style={{ width: ANCHO }} />
        <Puntero path={[{ f: 18, x: 820, y: 300 }, { f: toque - 4, x: 760, y: 200 }]} clicks={[toque]} size={76} />
      </Tarjeta>
      <Tarjeta left={SAFE_X} top={1090} w={ANCHO} h={detH} at={toque + 8} tilt={[5, -5]} radius={26}>
        <Img src={IMG("sol-detalle.png")} style={{ width: ANCHO }} />
      </Tarjeta>
    </>
  );
};

/* ---------- 4.0 Panel de la residencia: del menú al panel entero ---------- */
const P40: React.FC = () => (
  <>
    <Titulo lines={[["Concentrate"], ["en", "tu", "residencia"]]} size={112} hl={[3]} apoyo="Información y gestión, ordenadas" dark />
    <Tarjeta left={70} top={760} w={940} h={860} at={2} bar bg={C.cream}>
      <Lienzo w={940} h={816} src={IMG("panel.png")} nw={2880} keys={[{ f: 0, x: 560, y: 860, z: 0.88 }, { f: 24, x: 560, y: 840, z: 0.9 }, { f: 104, x: 1440, y: 900, z: 0.326 }, { f: 160, x: 1440, y: 900, z: 0.334 }]} />
    </Tarjeta>
  </>
);

/* ---------- 4.1 Perfil Verificado gratis: sello que se estampa (como P5 2.1) ---------- */
export const P41: React.FC = () => {
  const f = useCurrentFrame();
  const golpe = 72;
  const e = ease(f, golpe - 8, golpe + 2);
  const onda = ease(f, golpe, golpe + 22);
  return (
    <>
      <Titulo lines={[["Perfil"], ["Verificado"], ["gratis"]]} size={116} hl={[2]} apoyo="Cada residencia se visita en persona" />
      <Tarjeta left={70} top={790} w={940} h={620} at={2} bar bg={C.forestInk}>
        <Lienzo w={940} h={576} src={IMG("hero.jpg")} nw={3600} keys={[{ f: 0, x: 1500, y: 1330, z: 0.34 }, { f: 18, x: 1500, y: 1330, z: 0.35 }, { f: 54, x: 905, y: 1790, z: 0.6 }, { f: 130, x: 905, y: 1790, z: 0.63 }]}>
          {() => <Img src={IMG("sello.png")} style={{ position: "absolute", left: 1332 - 8, top: 1812 - 8, width: 256, opacity: e }} />}
        </Lienzo>
      </Tarjeta>
      <div style={{ position: "absolute", left: 580, top: 1230, width: 400, height: 400, ...pop(f, golpe - 14) }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: C.forestInk, border: "8px solid #c0521d", boxSizing: "border-box", boxShadow: "0 30px 70px rgba(0,0,0,.45)" }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: `8px solid ${C.gold}`, transform: `scale(${1 + onda * 0.35})`, opacity: f < golpe ? 0 : 1 - onda }} />
        <Img src={IMG("sello.png")} style={{ position: "absolute", left: 21, top: 21, width: 358, opacity: e, transform: `scale(${2.2 - 1.2 * e}) rotate(${-16 + 8 * e}deg)` }} />
      </div>
    </>
  );
};

/* ---------- 4.2 Cierre: logo, «Quiero ser fundadora» y link en la bio (sin cupo) ---------- */
export const Cierre: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 540 + Math.sin(f / 9) * 14, display: "flex", justifyContent: "center", ...pop(f, 4) }}>
        <BrandMark size={170} dark />
      </div>
      <Frase lines={[["Quiero", "ser"], ["fundadora"]]} at={[10, 16, 22]} size={150} y={1030} dark hl={[2]} under={2} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1300, display: "flex", justifyContent: "center", ...pop(f, 34) }}>
        <span style={{ padding: "22px 54px", borderRadius: 999, background: C.gold, color: C.forestInk, fontFamily: BODY, fontWeight: 700, fontSize: 48 }}>Link en la bio</span>
      </div>
    </>
  );
};

/* ---------- Guion: partes y tiempos provisionales (se ajustan a la voz) ---------- */
export const planosP6 = (): Plano[] => [
  { id: "1.1", parte: 1, dur: 124, bg: "oscuro", el: <P11 /> },
  { id: "2.1", parte: 2, dur: 112, bg: "claro", el: <P21 /> },
  { id: "2.2", parte: 2, dur: 215, bg: "oscuro", el: <P22 /> },
  { id: "3.1", parte: 3, dur: 120, bg: "oscuro", el: <P31 /> },
  { id: "3.2", parte: 3, dur: 136, bg: "claro", el: <P32 /> },
  { id: "4.0", parte: 4, dur: 216, bg: "oscuro", el: <P40 /> },
  { id: "4.1", parte: 4, dur: 134, bg: "claro", el: <P41 /> },
  { id: "4.2", parte: 4, dur: 130, bg: "oscuro", el: <Cierre /> },
];

/* ---------- Sonido: voz de Santo (voz-p6.json), música continua a 110 BPM (entra en 2.1) y efectos CC0 ---------- */
const FPS = 30;
const PULSO = (FPS * 60) / 110;
type Clip = { audio: string; seconds: number };
const CLIPS = voz as unknown as Record<string, Clip>;
/** Frame local (desde el inicio del plano) en que entra la voz. */
const VOZ_L: Record<string, number> = { "1.1": 12 };
const FX = {
  whoosh: { src: "hl/sfx/fs-507466.mp3", vol: 0.32, lag: 9 },
  whoosh2: { src: "hl/sfx/fs-389590.mp3", vol: 0.9, lag: 3 },
  clic: { src: "hl/sfx/fs-629020.mp3", vol: 0.45, lag: 7 },
  pop: { src: "hl/sfx/fs-629020.mp3", vol: 0.28, lag: 7 },
  campana: { src: "hl/sfx/fs-878601.mp3", vol: 0.7, lag: 4 },
} as const;

/** Lleva cada corte al pulso de 110 BPM más cercano (hasta 4 frames) y cierra la pista en un pulso. */
const alPulso = (ps: Plano[]): Plano[] => {
  const ini = inicios(ps).map((f, k) => (k === 0 ? 0 : Math.abs(Math.round(f / PULSO) * PULSO - f) <= 4 ? Math.round(Math.round(f / PULSO) * PULSO) : f));
  const total = duracionDe(ps);
  const fin = Math.round(Math.ceil(total / PULSO) * PULSO);
  return ps.map((p, k) => ({ ...p, dur: (k + 1 < ps.length ? ini[k + 1] : fin) - ini[k] }));
};
const PLANOS = alPulso(planosP6());
export const P6_DURACION = duracionDe(PLANOS);
const INI = inicios(PLANOS);
const en = (id: string) => INI[PLANOS.findIndex((p) => p.id === id)];

const Sonido: React.FC = () => {
  const fx: [keyof typeof FX, number][] = [
    ...PLANOS.slice(1).map((p, k): [keyof typeof FX, number] => [k % 2 ? "whoosh2" : "whoosh", INI[k + 1] + 5]),
    ...CONSULTAS.map((_, i): [keyof typeof FX, number] => ["pop", en("1.1") + 14 + i * 13]),
    ["clic", en("2.2") + 50], ["clic", en("3.2") + 48],
    ["campana", en("4.1") + 72],
    ["campana", en("4.2") + 12],
  ];
  const ini21 = en("2.1");
  return (
    <>
      <Audio src={staticFile("hl/musica/p6-consultas.wav")} volume={(f) => 0.13 * interpolate(f, [ini21 - 6, ini21 + 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {PLANOS.map((p) => (
        <Sequence key={p.id} from={en(p.id) + (VOZ_L[p.id] ?? 10)}>
          <Audio src={staticFile(CLIPS[`p6-${p.id}`].audio)} volume={1} />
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

export const P6Consultas: React.FC = () => (<>
  <Historia ps={PLANOS} />
  <Sonido />
</>);
