/**
 * Reel P10 «Se liberó un lugar» (storyboard, sin voz ni música). 1080×1920, 30 fps, ~30 s.
 * Guion v1 aprobado: marketing/instagram/produccion/P10/guion.md. Capturas: produccion/P10/storyboard/prep-p10.py → public/hl/p10.
 * Misma gramática que P6.tsx (Titulo, Tarjeta, Lienzo, Burbuja) y mismo cierre (sello y «Quiero ser fundadora»).
 * Los cambios en pantalla son cruces entre capturas reales: nada se guardó ni se envió. Sin montos, contadores ni cupo.
 */
import type React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import { C, SAFE_X } from "../hl/kit";
import { ease, Puntero } from "../hl/motion";
import { duracionDe, Historia, type Plano } from "./P5";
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
  const mezcla = ease(f, 66, 96);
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
        <div style={{ position: "absolute", inset: 0, opacity: ease(f, 62, 68) }}>
          <Img src={IMG("panel-mes.png")} style={{ width: 700 }} />
        </div>
        <div style={{ position: "absolute", left: 52 * PK, top: 858 * PK, width: 634 * PK, height: 92 * PK, borderRadius: 999, border: `5px solid ${C.gold}`, boxSizing: "border-box", opacity: f < toque ? 0 : 1 - brillo, transform: `scale(${1 + brillo * 0.08})` }} />
        <Puntero path={[{ f: 20, x: 560, y: 900 }, { f: 52, x: 360, y: 690 * PK }, { f: 90, x: 380, y: 760 }, { f: toque - 4, x: 368 * PK, y: 905 * PK }]} clicks={[56, toque]} size={76} />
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
      <Lienzo w={940} h={816} src={IMG("lista-todos.png")} nw={LW} keys={[{ f: 0, x: 1140, y: 990, z: 0.412 }, { f: 16, x: 1140, y: 990, z: 0.415 }, { f: 58, x: 660, y: 760, z: 0.95 }, { f: 84, x: 680, y: 780, z: 0.96 }, { f: 112, x: 1640, y: 300, z: 1.0 }, { f: 120, x: 1640, y: 300, z: 1.01 }]} />
    </Tarjeta>
  </>
);

/* ---------- 3.1 Avisás de una vez: tres casillas, la barra «Avisar a 3» y toque ---------- */
const CASILLAS = [766, 896, 1026];
const P31: React.FC = () => {
  const f = useCurrentFrame();
  const toque = 116;
  const brillo = ease(f, toque, toque + 14);
  return (
    <>
      <Titulo lines={[["Avisás"], ["de", "una", "vez"]]} size={140} hl={[3]} apoyo="Desde tu panel" />
      <Tarjeta left={70} top={720} w={940} h={860} at={2} bar bg={C.paper}>
        <Lienzo w={940} h={816} src={IMG("lista-todos.png")} nw={LW} keys={[{ f: 0, x: 560, y: 900, z: 0.9 }, { f: 72, x: 560, y: 900, z: 0.9 }, { f: 100, x: 980, y: 1520, z: 0.82 }, { f: 130, x: 990, y: 1520, z: 0.83 }]}>
          {(z) => (
            <>
              {CASILLAS.map((y, i) => <Parche key={y} src={IMG("lista-avisar-3.png")} nw={LW} x={20} y={y - 45} w={90} h={90} at={30 + i * 16} />)}
              <Parche src={IMG("lista-avisar-3.png")} nw={LW} x={230} y={1795} w={1310} h={175} at={78} />
              <div style={{ position: "absolute", left: 1220, top: 1838, width: 270, height: 92, borderRadius: 999, border: `6px solid ${C.gold}`, boxSizing: "border-box", opacity: f < toque ? 0 : 1 - brillo, transform: `scale(${1 + brillo * 0.12})` }} />
              <Puntero path={[{ f: 14, x: 400, y: 1200 }, ...CASILLAS.map((y, i) => ({ f: 26 + i * 16, x: 61, y })), { f: 104, x: 1355, y: 1886 }]} clicks={[30, 46, 62, toque]} size={76 / z} />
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

/* ---------- Guion: partes y tiempos provisionales (se ajustan a la voz) ---------- */
export const planosP10 = (): Plano[] => [
  { id: "1.1", parte: 1, dur: 80, bg: "oscuro", el: <P11 /> },
  { id: "1.2", parte: 1, dur: 110, bg: "oscuro", el: <P12 /> },
  { id: "2.1", parte: 2, dur: 150, bg: "claro", el: <P21 /> },
  { id: "2.2", parte: 2, dur: 120, bg: "oscuro", el: <P22 /> },
  { id: "3.1", parte: 3, dur: 140, bg: "claro", el: <P31 /> },
  { id: "3.2", parte: 3, dur: 110, bg: "oscuro", el: <P32 /> },
  { id: "4.1", parte: 4, dur: 110, bg: "claro", el: <P41 /> },
  { id: "4.2", parte: 4, dur: 96, bg: "oscuro", el: <Cierre /> },
];

const PLANOS = planosP10();
export const P10_DURACION = duracionDe(PLANOS);
export const P10ListaEspera: React.FC = () => <Historia ps={PLANOS} />;
