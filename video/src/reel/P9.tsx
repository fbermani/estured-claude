/**
 * Reel P9 «Antes que tu valija» (voz de Santo, música a 110 BPM y efectos CC0). 1080×1920, 30 fps, ~30 s.
 * Guion v2 aprobado: marketing/instagram/produccion/P9/guion.md. Capturas: produccion/P9/storyboard/prep-p9.py → public/hl/p9.
 * Misma gramática que P6.tsx (Titulo, Tarjeta, Lienzo). Los cambios del formulario son cruces entre capturas reales del mismo
 * popup (nada se guardó en la base). Sin contadores ni cupo de fundadoras.
 */
import type React from "react";
import { Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import voz from "./voz-p9.json";
import { BODY, C } from "../hl/kit";
import { BrandMark } from "../ui";
import { ease, Frase, pop, Puntero } from "../hl/motion";
import { duracionDe, Historia, inicios, type Plano } from "./P5";
import { Lienzo, Tarjeta, Titulo } from "./P6";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const IMG = (n: string) => staticFile(`hl/p9/${n}`);
const MW = 2370; // ancho de las capturas del popup «Completá tu perfil»

/** Parche: muestra un rectángulo de otra captura del mismo popup, con fundido. Coordenadas de la captura. */
const Parche: React.FC<{ src: string; x: number; y: number; w: number; h: number; at: number }> = ({ src, x, y, w, h, at }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", opacity: ease(f, at, at + 6) }}>
      <Img src={src} style={{ position: "absolute", left: -x, top: -y, width: MW, maxWidth: "none" }} />
    </div>
  );
};
const Cruce: React.FC<{ src: string; at: number }> = ({ src, at }) => <Parche src={src} x={0} y={0} w={MW} h={1320} at={at} />;

/* ---------- Valija ilustrada (plana, colores de marca) ---------- */
const Valija: React.FC<{ w: number }> = ({ w }) => (
  <svg width={w} height={w * 1.25} viewBox="0 0 200 250">
    <rect x="70" y="8" width="60" height="34" rx="14" fill="none" stroke={C.forestInk} strokeWidth="12" />
    <rect x="20" y="36" width="160" height="196" rx="26" fill="#c0521d" />
    <rect x="20" y="36" width="160" height="196" rx="26" fill="none" stroke={C.forestInk} strokeWidth="6" />
    <rect x="62" y="36" width="16" height="196" fill={C.butter} />
    <rect x="122" y="36" width="16" height="196" fill={C.butter} />
    <rect x="34" y="118" width="132" height="14" rx="7" fill="rgba(0,0,0,.14)" />
    <circle cx="50" cy="240" r="9" fill={C.forestInk} />
    <circle cx="150" cy="240" r="9" fill={C.forestInk} />
  </svg>
);

/* ---------- 1.1 ¿Sin conocer a nadie? La valija entra sola ---------- */
const P11: React.FC = () => {
  const f = useCurrentFrame();
  const x = interpolate(f, [8, 34], [-420, 0], { ...cl, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const rot = Math.sin(f / 6) * (f < 34 ? 4 : 1.2);
  return (
    <>
      <Titulo lines={[["¿Sin", "conocer"], ["a", "nadie?"]]} size={140} hl={[3]} apoyo="" pill="Para estudiantes" dark />
      <div style={{ position: "absolute", left: 340 + x, top: 900, transform: `rotate(${rot}deg)`, transformOrigin: "50% 100%" }}>
        <Valija w={400} />
      </div>
    </>
  );
};

/* ---------- 1.2 Tu perfil llega antes: la tarjeta de Joaquín pasa adelante de la valija ---------- */
const P12: React.FC = () => {
  const f = useCurrentFrame();
  const corre = ease(f, 40, 62);
  return (
    <>
      <Titulo lines={[["Antes", "que"], ["tu", "valija"]]} size={150} hl={[3]} apoyo="Tu perfil en EstuRed" dark />
      <div style={{ position: "absolute", left: 340 - corre * 170, top: 1010 + corre * 220, opacity: 1 - corre * 0.45, transform: `scale(${1 - corre * 0.35}) rotate(${Math.sin(f / 9) * 1.2}deg)`, transformOrigin: "50% 100%" }}>
        <Valija w={400} />
      </div>
      <Tarjeta left={130} top={900} w={820} h={608} at={22} tilt={[8, 8]} radius={36} bg={C.cream}>
        <Img src={IMG("tarjeta-joaquin.png")} style={{ width: 820 }} />
      </Tarjeta>
    </>
  );
};

/* ---------- 2.1 De dónde sos y qué estudiás: universidad y carrera se completan, la tarjeta se arma ---------- */
const P21: React.FC = () => (
  <>
    <Titulo lines={[["De", "dónde", "sos"], ["y", "qué", "estudiás"]]} size={112} hl={[5]} apoyo="Tu perfil, en vivo" />
    <Tarjeta left={70} top={700} w={940} h={860} at={2} bar bg={C.cream}>
      <Lienzo w={940} h={816} src={IMG("k12-medio.png")} nw={MW} keys={[{ f: 0, x: 470, y: 430, z: 1.1 }, { f: 66, x: 470, y: 450, z: 1.12 }, { f: 98, x: 2075, y: 300, z: 1.55 }, { f: 123, x: 2075, y: 300, z: 1.58 }]}>
        {(z) => (
          <>
            <Parche src={IMG("k12-lleno.png")} x={61} y={430} w={396} h={111} at={38} />
            <Cruce src={IMG("k12-lleno.png")} at={60} />
            <Puntero path={[{ f: 12, x: 420, y: 760 }, { f: 34, x: 259, y: 495 }, { f: 56, x: 673, y: 495 }]} clicks={[36, 58]} size={76 / z} />
          </>
        )}
      </Lienzo>
    </Tarjeta>
  </>
);

/* ---------- 2.2 Hábitos e intereses: dos toques y las etiquetas llegan a la tarjeta ---------- */
const P22: React.FC = () => (
  <>
    <Titulo lines={[["Hábitos", "e"], ["intereses"]]} size={140} hl={[2]} apoyo="Vos decidís cuáles" dark />
    <Tarjeta left={70} top={720} w={940} h={860} at={2} bar bg={C.cream}>
      <Lienzo w={940} h={816} src={IMG("k12-sin-habitos.png")} nw={MW} keys={[{ f: 0, x: 1290, y: 450, z: 0.98 }, { f: 46, x: 1290, y: 440, z: 1.0 }, { f: 72, x: 2075, y: 330, z: 1.45 }, { f: 89, x: 2075, y: 330, z: 1.47 }]}>
        {(z) => (
          <>
            <Parche src={IMG("k12-lleno.png")} x={1080} y={280} w={330} h={80} at={28} />
            <Cruce src={IMG("k12-lleno.png")} at={48} />
            <Puntero path={[{ f: 6, x: 1500, y: 700 }, { f: 24, x: 1243, y: 319 }, { f: 44, x: 1052, y: 560 }]} clicks={[26, 46]} size={76 / z} />
          </>
        )}
      </Lienzo>
    </Tarjeta>
  </>
);

/* ---------- 2.3 Vos elegís: zoom al casillero de la comunidad y toque ---------- */
const P23: React.FC = () => (
  <>
    <Titulo lines={[["Vos", "elegís"]]} size={170} hl={[1]} apoyo="Es opcional" />
    <Tarjeta left={70} top={640} w={940} h={900} at={2} bar bg={C.cream}>
      <Lienzo w={940} h={856} src={IMG("k12-comunidad-off.png")} nw={MW} keys={[{ f: 0, x: 1320, y: 820, z: 0.72 }, { f: 12, x: 1320, y: 820, z: 0.72 }, { f: 44, x: 1323, y: 1070, z: 1.1 }, { f: 58, x: 1323, y: 1070, z: 1.12 }, { f: 80, x: 2075, y: 820, z: 1.2 }, { f: 89, x: 2075, y: 820, z: 1.21 }]}>
        {(z) => (
          <>
            <Parche src={IMG("k12-lleno.png")} x={928} y={1018} w={84} h={84} at={54} />
            <Parche src={IMG("k12-lleno.png")} x={1815} y={965} w={555} h={105} at={66} />
            <Puntero path={[{ f: 20, x: 1200, y: 1250 }, { f: 48, x: 966, y: 1057 }]} clicks={[52]} size={76 / z} />
          </>
        )}
      </Lienzo>
    </Tarjeta>
  </>
);

/* ---------- 3.1 Otros que también llegan: el carrusel del popup se desplaza ---------- */
const P31: React.FC = () => (
  <>
    <Titulo lines={[["Otros", "que", "también"], ["llegan"]]} size={120} hl={[3]} apoyo="Carrera, país e intereses" dark />
    <Tarjeta left={70} top={800} w={940} h={560} at={2} tilt={[6, -6]} bg={C.cream}>
      <Lienzo w={940} h={560} src={IMG("carrusel.png")} nw={1198} keys={[{ f: 0, x: 330, y: 190, z: 1.48 }, { f: 96, x: 870, y: 190, z: 1.48 }]} />
    </Tarjeta>
  </>
);

/* ---------- 3.2 Tus posibles compañeros: comunidad de la residencia, de lejos a dos residentes ---------- */
const P32: React.FC = () => (
  <>
    <Titulo lines={[["Tus", "posibles"], ["compañeros"]]} size={130} hl={[2]} apoyo="En las residencias que activan la comunidad" />
    <Tarjeta left={70} top={800} w={940} h={760} at={2} bar="estured.com/residencias/residencia-norte-demo/comunidad" bg={C.cream}>
      <Lienzo w={940} h={716} src={IMG("comunidad.png")} nw={2208} keys={[{ f: 0, x: 1104, y: 390, z: 0.62 }, { f: 30, x: 1104, y: 390, z: 0.63 }, { f: 74, x: 1120, y: 360, z: 1.0 }, { f: 108, x: 1120, y: 360, z: 1.0 }, { f: 146, x: 1820, y: 360, z: 1.0 }, { f: 171, x: 1820, y: 360, z: 1.01 }]} />
    </Tarjeta>
  </>
);

/* ---------- 4.1 Cierre: logo, «Creá tu cuenta y sumate ya» y link en la bio ---------- */
const Cierre: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 540 + Math.sin(f / 9) * 14, display: "flex", justifyContent: "center", ...pop(f, 4) }}>
        <BrandMark size={170} dark />
      </div>
      <Frase lines={[["Creá", "tu", "cuenta"], ["y", "sumate", "ya"]]} at={[12, 19, 23, 38, 41, 56]} size={122} y={1030} dark hl={[4, 5]} under={5} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1300, display: "flex", justifyContent: "center", ...pop(f, 60) }}>
        <span style={{ padding: "22px 54px", borderRadius: 999, background: C.gold, color: C.forestInk, fontFamily: BODY, fontWeight: 700, fontSize: 48 }}>Gratis · Link en la bio</span>
      </div>
    </>
  );
};

/* ---------- Guion: partes y tiempos ajustados a la voz (dur = toma + 17 f; la voz entra 10 f después del corte) ---------- */
export const planosP9 = (): Plano[] => [
  { id: "1.1", parte: 1, dur: 99, bg: "oscuro", el: <P11 /> },
  { id: "1.2", parte: 1, dur: 101, bg: "oscuro", el: <P12 /> },
  { id: "2.1", parte: 2, dur: 123, bg: "claro", el: <P21 /> },
  { id: "2.2", parte: 2, dur: 89, bg: "oscuro", el: <P22 /> },
  { id: "2.3", parte: 2, dur: 89, bg: "claro", el: <P23 /> },
  { id: "3.1", parte: 3, dur: 96, bg: "oscuro", el: <P31 /> },
  { id: "3.2", parte: 3, dur: 171, bg: "claro", el: <P32 /> },
  { id: "4.1", parte: 4, dur: 96, bg: "oscuro", el: <Cierre /> },
];

/* ---------- Sonido: voz de Santo (voz-p9.json), música continua a 110 BPM (entra en 1.2) y efectos CC0 ---------- */
const FPS = 30;
const PULSO = (FPS * 60) / 110;
type Clip = { audio: string; seconds: number };
const CLIPS = voz as unknown as Record<string, Clip>;
const VOZ_L = 10; // frame local en que entra la voz
const FX = {
  whoosh: { src: "hl/sfx/fs-507466.mp3", vol: 0.32, lag: 9 },
  whoosh2: { src: "hl/sfx/fs-389590.mp3", vol: 0.9, lag: 3 },
  clic: { src: "hl/sfx/fs-629020.mp3", vol: 0.45, lag: 7 },
} as const;

/** Lleva cada corte al pulso de 110 BPM más cercano (hasta 4 frames) y cierra la pista en un pulso. */
const alPulso = (ps: Plano[]): Plano[] => {
  const ini = inicios(ps).map((f, k) => (k === 0 ? 0 : Math.abs(Math.round(f / PULSO) * PULSO - f) <= 4 ? Math.round(Math.round(f / PULSO) * PULSO) : f));
  const total = duracionDe(ps);
  const fin = Math.round(Math.ceil(total / PULSO) * PULSO);
  return ps.map((p, k) => ({ ...p, dur: (k + 1 < ps.length ? ini[k + 1] : fin) - ini[k] }));
};
const PLANOS = alPulso(planosP9());
export const P9_DURACION = duracionDe(PLANOS);
const INI = inicios(PLANOS);
const en = (id: string) => INI[PLANOS.findIndex((p) => p.id === id)];

const Sonido: React.FC = () => {
  const fx: [keyof typeof FX, number][] = [
    ["whoosh2", en("1.1") + 8], // la valija entra
    ["whoosh", en("1.2") + 22], // la tarjeta entra
    ["clic", en("2.1") + 36], ["clic", en("2.1") + 58],
    ["clic", en("2.2") + 26], ["clic", en("2.2") + 46],
    ["clic", en("2.3") + 52],
  ];
  const ini12 = en("1.2");
  return (
    <>
      <Audio src={staticFile("hl/musica/p9-comunidad.wav")} volume={(f) => 0.13 * interpolate(f, [ini12 - 6, ini12 + 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {PLANOS.map((p) => (
        <Sequence key={p.id} from={en(p.id) + VOZ_L}>
          <Audio src={staticFile(CLIPS[`p9-${p.id}`].audio)} volume={1} />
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

export const P9Comunidad: React.FC = () => (<>
  <Historia ps={PLANOS} />
  <Sonido />
</>);
