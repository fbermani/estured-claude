/**
 * Reel P10 «Se liberó un lugar» (voz de Santo, música a 110 BPM y efectos CC0). 1080×1920, 30 fps, ~30 s.
 * Guion v1 aprobado: marketing/instagram/produccion/P10/guion.md. Capturas: produccion/P10/storyboard/prep-p10.py → public/hl/p10.
 * Misma gramática que P6.tsx (Titulo, Tarjeta, Lienzo, Burbuja) y mismo cierre (sello y «Quiero ser fundadora»).
 * Los cambios en pantalla son cruces entre capturas reales: nada se guardó ni se envió. Sin montos, contadores ni cupo.
 */
import type React from "react";
import { Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import voz from "./voz-p10.json";
import { C, SAFE_X } from "../hl/kit";
import { ease, Puntero } from "../hl/motion";
import { duracionDe, Historia, inicios, type Plano } from "./P5";
import { Burbuja, Cierre, Lienzo, P41, Tarjeta, Titulo } from "./P6";

const IMG = (n: string) => staticFile(`hl/p10/${n}`);

/** Parche: rectángulo de otra captura del mismo encuadre, con fundido. Coordenadas de la captura. */
const Parche: React.FC<{ src: string; nw: number; x: number; y: number; w: number; h: number; at: number }> = ({ src, nw, x, y, w, h, at }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", opacity: ease(f, at, at + 6) }}>
      <Img src={src} style={{ position: "absolute", left: -x, top: -y, width: nw, maxWidth: "none" }} />
    </div>
  );
};

/* ---------- 1.1 Se liberó un lugar: «Completa» pasa a «Disponible» ---------- */
const DW = 1635; // ancho de las capturas de disponibilidad
const P11: React.FC = () => (
  <>
    <Titulo lines={[["Se", "liberó"], ["un", "lugar"]]} size={150} hl={[3]} apoyo="" pill="Para residencias" dark />
    <Tarjeta left={70} top={880} w={940} h={520} at={2} bar bg={C.paper}>
      <Lienzo w={940} h={476} src={IMG("disp-completa.png")} nw={DW} keys={[{ f: 0, x: 660, y: 205, z: 0.75 }, { f: 10, x: 660, y: 205, z: 0.76 }, { f: 34, x: 430, y: 215, z: 1.08 }, { f: 75, x: 440, y: 215, z: 1.1 }]}>
        {(z) => (
          <>
            {/* Sin «1 cama libre de 8»: contradice el estado «Completa» del primer cuadro. */}
            <div style={{ position: "absolute", left: 40, top: 92, width: 600, height: 46, background: "rgb(255,253,248)" }} />
            <Parche src={IMG("disp-disponible.png")} nw={DW} x={40} y={150} w={780} h={125} at={44} />
            <Puntero path={[{ f: 16, x: 560, y: 380 }, { f: 36, x: 230, y: 222 }]} clicks={[40]} size={76 / z} />
          </>
        )}
      </Lienzo>
    </Tarjeta>
  </>
);

/* ---------- 1.2 ¿A quién le avisás? Pedidos de aviso que se apilan y se desordenan ---------- */
const PEDIDOS = ["¿Me avisás si se libera algo?", "Avisame para marzo", "¿Hay lugar en doble?", "¿Se liberó algo?"];
const P12: React.FC = () => {
  const f = useCurrentFrame();
  const mezcla = ease(f, 62, 92);
  return (
    <>
      <Titulo lines={[["¿A", "quién"], ["le", "avisás?"]]} size={140} hl={[3]} apoyo="" dark />
      {PEDIDOS.map((t, i) => (
        <div key={t} style={{ position: "absolute", inset: 0, transform: `translate(${[-40, 50, -30, 45][i] * mezcla}px, ${[-25, 20, -15, 25][i] * mezcla}px) rotate(${[-4, 3, 4, -3][i] * mezcla}deg)`, opacity: 1 - (i < 2 ? 0.35 * mezcla : 0) }}>
          <Burbuja text={t} at={10 + i * 12} top={720 + i * 190} rot={[-2, 1.5, -1, 2][i]} mint={i % 2 === 1} size={i === 0 ? 42 : 46} {...(i % 2 === 1 ? { right: SAFE_X + 10 } : { left: SAFE_X + 10 })} />
        </div>
      ))}
    </>
  );
};

/* ---------- 2.1 Se anotan solos: panel «Lista de espera» de la ficha, elige mes y toca «Sumarme» ---------- */
const PK = 700 / 736;
const P21: React.FC = () => {
  const f = useCurrentFrame();
  const toque = 116;
  const brillo = ease(f, toque, toque + 14);
  return (
    <>
      <Titulo lines={[["Se", "anotan"], ["solos"]]} size={150} hl={[2]} apoyo="Desde tu ficha" />
      <Tarjeta left={190} top={700} w={700} h={Math.round(996 * PK)} at={2} tilt={[6, 6]} bg={C.paper}>
        <Img src={IMG("panel-vacio.png")} style={{ position: "absolute", width: 700 }} />
        <div style={{ position: "absolute", inset: 0, opacity: ease(f, 66, 72) }}>
          <Img src={IMG("panel-mes.png")} style={{ width: 700 }} />
        </div>
        <div style={{ position: "absolute", left: 52 * PK, top: 858 * PK, width: 634 * PK, height: 92 * PK, borderRadius: 999, border: `5px solid ${C.gold}`, boxSizing: "border-box", opacity: f < toque ? 0 : 1 - brillo, transform: `scale(${1 + brillo * 0.08})` }} />
        <Puntero path={[{ f: 20, x: 560, y: 900 }, { f: 58, x: 360, y: 690 * PK }, { f: 92, x: 380, y: 760 }, { f: toque - 4, x: 368 * PK, y: 905 * PK }]} clicks={[62, toque]} size={76} />
      </Tarjeta>
    </>
  );
};

/* ---------- 2.2 Todo ordenado: la lista entera y después tipo de habitación, ingreso y el filtro ---------- */
const LW = 2280; // ancho de las capturas de la lista
const P22: React.FC = () => (
  <>
    <Titulo lines={[["Todo"], ["ordenado"]]} size={150} hl={[1]} apoyo="Tipo de habitación y mes" dark />
    <Tarjeta left={70} top={700} w={940} h={860} at={2} bar bg={C.paper}>
      <Lienzo w={940} h={816} src={IMG("lista-todos.png")} nw={LW} keys={[{ f: 0, x: 1140, y: 990, z: 0.412 }, { f: 16, x: 1140, y: 990, z: 0.415 }, { f: 58, x: 660, y: 760, z: 0.95 }, { f: 80, x: 680, y: 780, z: 0.96 }, { f: 94, x: 1640, y: 300, z: 1.0 }, { f: 104, x: 1640, y: 300, z: 1.01 }]} />
    </Tarjeta>
  </>
);

/* ---------- 3.1 Avisás de una vez: tres casillas, la barra «Avisar a 3» y toque ---------- */
const CASILLAS = [766, 896, 1026];
const P31: React.FC = () => {
  const f = useCurrentFrame();
  const toque = 118;
  const brillo = ease(f, toque, toque + 14);
  return (
    <>
      <Titulo lines={[["Avisás"], ["de", "una", "vez"]]} size={140} hl={[3]} apoyo="Desde tu panel" />
      <Tarjeta left={70} top={720} w={940} h={860} at={2} bar bg={C.paper}>
        <Lienzo w={940} h={816} src={IMG("lista-todos.png")} nw={LW} keys={[{ f: 0, x: 560, y: 900, z: 0.9 }, { f: 80, x: 560, y: 900, z: 0.9 }, { f: 100, x: 980, y: 1520, z: 0.82 }, { f: 137, x: 990, y: 1520, z: 0.83 }]}>
          {(z) => (
            <>
              {CASILLAS.map((y, i) => <Parche key={y} src={IMG("lista-avisar-3.png")} nw={LW} x={20} y={y - 45} w={90} h={90} at={50 + i * 12} />)}
              <Parche src={IMG("lista-avisar-3.png")} nw={LW} x={230} y={1795} w={1310} h={175} at={88} />
              <div style={{ position: "absolute", left: 1220, top: 1838, width: 270, height: 92, borderRadius: 999, border: `6px solid ${C.gold}`, boxSizing: "border-box", opacity: f < toque ? 0 : 1 - brillo, transform: `scale(${1 + brillo * 0.12})` }} />
              <Puntero path={[{ f: 34, x: 400, y: 1200 }, ...CASILLAS.map((y, i) => ({ f: 46 + i * 12, x: 61, y })), { f: 108, x: 1355, y: 1886 }]} clicks={[50, 62, 74, toque]} size={76 / z} />
            </>
          )}
        </Lienzo>
      </Tarjeta>
    </>
  );
};

/* ---------- 3.2 Sin perder a nadie: avisados y «Decidieron esperar» ---------- */
const P32: React.FC = () => (
  <>
    <Titulo lines={[["Sin", "perder"], ["a", "nadie"]]} size={140} hl={[3]} apoyo="Avisados y en espera" dark />
    <Tarjeta left={70} top={700} w={940} h={440} at={2} tilt={[5, 6]} bg={C.paper}>
      <Lienzo w={940} h={440} src={IMG("lista-todos.png")} nw={LW} keys={[{ f: 0, x: 1380, y: 520, z: 0.9 }, { f: 110, x: 1500, y: 520, z: 0.92 }]} />
    </Tarjeta>
    <Tarjeta left={70} top={1180} w={940} h={470} at={40} tilt={[5, -6]} bg={C.paper}>
      <Lienzo w={940} h={470} src={IMG("lista-decidieron.png")} nw={LW} keys={[{ f: 40, x: 1390, y: 330, z: 0.78 }, { f: 110, x: 1440, y: 360, z: 0.8 }]} />
    </Tarjeta>
  </>
);

/* ---------- Guion: partes y tiempos ajustados a la voz (dur = toma + 17 f; la voz entra 10 f después del corte) ---------- */
export const planosP10 = (): Plano[] => [
  { id: "1.1", parte: 1, dur: 80, bg: "oscuro", el: <P11 /> },
  { id: "1.2", parte: 1, dur: 100, bg: "oscuro", el: <P12 /> },
  { id: "2.1", parte: 2, dur: 168, bg: "claro", el: <P21 /> },
  { id: "2.2", parte: 2, dur: 125, bg: "oscuro", el: <P22 /> },
  { id: "3.1", parte: 3, dur: 140, bg: "claro", el: <P31 /> },
  { id: "3.2", parte: 3, dur: 120, bg: "oscuro", el: <P32 /> },
  { id: "4.1", parte: 4, dur: 125, bg: "claro", el: <P41 /> },
  { id: "4.2", parte: 4, dur: 110, bg: "oscuro", el: <Cierre /> },
];

/* ---------- Sonido: voz de Santo (voz-p10.json), música continua a 110 BPM (entra en 2.1) y efectos CC0 ---------- */
const FPS = 30;
const PULSO = (FPS * 60) / 110;
type Clip = { audio: string; seconds: number };
const CLIPS = voz as unknown as Record<string, Clip>;
const VOZ_L = 10; // frame local en que entra la voz
const FX = {
  whoosh: { src: "hl/sfx/fs-507466.mp3", vol: 0.32, lag: 9 },
  whoosh2: { src: "hl/sfx/fs-389590.mp3", vol: 0.9, lag: 3 },
  clic: { src: "hl/sfx/fs-629020.mp3", vol: 0.45, lag: 7 },
  pop: { src: "hl/sfx/fs-629020.mp3", vol: 0.28, lag: 7 },
  golpe: { src: "hl/sfx/fs-336495.mp3", vol: 0.8, lag: 2 },
  campana: { src: "hl/sfx/fs-878601.mp3", vol: 0.7, lag: 4 },
} as const;

/** Lleva cada corte al pulso de 110 BPM más cercano (hasta 4 frames) y cierra la pista en un pulso. */
const alPulso = (ps: Plano[]): Plano[] => {
  const ini = inicios(ps).map((f, k) => (k === 0 ? 0 : Math.abs(Math.round(f / PULSO) * PULSO - f) <= 4 ? Math.round(Math.round(f / PULSO) * PULSO) : f));
  const total = duracionDe(ps);
  const fin = Math.round(Math.ceil(total / PULSO) * PULSO);
  return ps.map((p, k) => ({ ...p, dur: (k + 1 < ps.length ? ini[k + 1] : fin) - ini[k] }));
};
const PLANOS = alPulso(planosP10());
export const P10_DURACION = duracionDe(PLANOS);
const INI = inicios(PLANOS);
const en = (id: string) => INI[PLANOS.findIndex((p) => p.id === id)];

const Sonido: React.FC = () => {
  const fx: [keyof typeof FX, number][] = [
    ...PLANOS.slice(1).map((p, k): [keyof typeof FX, number] => [k % 2 ? "whoosh2" : "whoosh", INI[k + 1] + 5]),
    ["clic", en("1.1") + 40], // select: «Completa» pasa a «Disponible»
    ...[0, 1, 2, 3].map((i): [keyof typeof FX, number] => ["pop", en("1.2") + 10 + i * 12]),
    ["clic", en("2.1") + 62], ["clic", en("2.1") + 116],
    ...[50, 62, 74, 118].map((a): [keyof typeof FX, number] => ["clic", en("3.1") + a]),
    ["golpe", en("4.1") + 72],
    ["campana", en("4.2") + 12],
  ];
  const ini21 = en("2.1");
  return (
    <>
      <Audio src={staticFile("hl/musica/p10-lista-espera.wav")} volume={(f) => 0.13 * interpolate(f, [ini21 - 6, ini21 + 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      {PLANOS.map((p) => (
        <Sequence key={p.id} from={en(p.id) + VOZ_L}>
          <Audio src={staticFile(CLIPS[`p10-${p.id}`].audio)} volume={1} />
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

export const P10ListaEspera: React.FC = () => (<>
  <Historia ps={PLANOS} />
  <Sonido />
</>);
