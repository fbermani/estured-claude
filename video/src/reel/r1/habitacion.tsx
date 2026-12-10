/**
 * R1: dorso del cuarto. La misma habitación, ahora con personas: cuatro camas vistas de costado,
 * cada una con la manta de su cama del frente, y en cada almohada el avatar con bandera de la captura real
 * (video/public/hl/r1/cuarto.png, ampliado); el nombre, la edad y la carrera van en una etiqueta recortada de la misma fila.
 * Los datos salen de la captura; el círculo y la inicial del avatar se dibujan porque en la app la bandera la tapa. Antes de revelarse, cada cama muestra la silueta «?» del frente.
 * Lienzo: 900×1120 (llena la zona segura x 60–960, y 480–1600).
 */
import type React from "react";
import { staticFile } from "remotion";
import { C, DISPLAY } from "../../hl/kit";
import { ease } from "../../hl/motion";
import { Manta, MANTA } from "./cuarto";

export const HW = 900;
export const HH = 1120;

const SRC_W = 1056;
const SRC_H = 703;
/** Centro vertical de cada fila en la captura (px nativos). */
const FILA_C = [135, 294, 453, 612];
const AV: [number, number, number] = [107, 0, 60]; // avatar: x, dy, r
const FLAG: [number, number] = [139, 32]; // centro de la bandera en la captura: x, dy
const BR = 38; // radio de la insignia ya ampliada
const AVATAR = [
  { inicial: "E", fondo: "#d8efe0" },
  { inicial: "I", fondo: "#f4ecdc" },
  { inicial: "M", fondo: "#e0f0e8" },
  { inicial: "K", fondo: "#e0f2e9" },
];
const TXT = { x0: 188, x1: 737, dy0: -53, dy1: 55 }; // nombre · edad · carrera
const HEAD = { x0: 30, x1: 1040, y0: 4, y1: 56 }; // «Habitación 1 · 4 de 4 camas»

const S = 1.55; // ampliación del avatar y la bandera
const T = 1.05; // ampliación de la etiqueta de texto
const TOP = 96;
const ROW = 250;
const IMG = "hl/r1/cuarto.png";

/** Frame en que se revela cada cama (la ficha «?» gira en 5 f). */
export const revelaCama = (base: number, i: number) => base + i * 30;

const Ficha: React.FC<{ cx: number; cy: number; r: number }> = ({ cx, cy, r }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#1b5a45" />
    <circle cx={cx} cy={cy - r * 0.16} r={r * 0.38} fill="#06231a" />
    <path d={`M${cx - r * 0.72} ${cy + r * 0.86} C${cx - r * 0.66} ${cy + r * 0.38} ${cx - r * 0.34} ${cy + r * 0.26} ${cx} ${cy + r * 0.26} C${cx + r * 0.34} ${cy + r * 0.26} ${cx + r * 0.66} ${cy + r * 0.38} ${cx + r * 0.72} ${cy + r * 0.86} Z`} fill="#06231a" />
    <text x={cx} y={cy + r * 0.12} textAnchor="middle" fontFamily={DISPLAY} fontWeight={800} fontSize={r * 0.72} fill={C.butter}>
      ?
    </text>
  </g>
);

const Cama: React.FC<{ i: number; f: number; at: number }> = ({ i, f, at }) => {
  const y0 = TOP + i * ROW;
  const c = FILA_C[i];
  const ax = 168;
  const ay = y0 + 104;
  const bx = ax + 78;
  const by = ay + 60;
  const t = f - at;
  const giro = t < 0 ? 1 : Math.cos(Math.min(1, t / 5) * (Math.PI / 2));
  const tag = ease(f, at + 3, at + 13);
  const over = Math.sin(Math.min(1, Math.max(0, (f - at - 3) / 14)) * Math.PI) * 0.05;
  const brillo = t >= 0 ? 1 - ease(f, at + 14, at + 30) : 0;
  const aro = t >= 2 && t < 18 ? (t - 2) / 16 : -1;
  const img = staticFile(IMG);
  const clip = `av${i}`;
  const tclip = `tx${i}`;
  const tw = (TXT.x1 - TXT.x0) * T;
  const th = (TXT.dy1 - TXT.dy0) * T;
  const tx = 300;
  const ty = y0 + 30;
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <circle cx={bx} cy={by} r={BR - 3} />
        </clipPath>
        <clipPath id={tclip}>
          <rect x={tx} y={ty} width={tw} height={th} rx={18} />
        </clipPath>
      </defs>
      {/* cabecera y pie */}
      <rect x={26} y={y0 + 22} width={24} height={214} rx={9} fill="#0c3a2c" />
      <circle cx={38} cy={y0 + 22} r={15} fill="#0c3a2c" />
      <rect x={52} y={y0 + 58} width={10} height={140} rx={4} fill="#1f7d5c" />
      <rect x={852} y={y0 + 120} width={24} height={116} rx={9} fill="#0c3a2c" />
      <circle cx={864} cy={y0 + 120} r={13} fill="#0c3a2c" />
      {/* colchón, larguero, almohada, manta */}
      <rect x={46} y={y0 + 192} width={810} height={30} rx={10} fill={C.paper} />
      <rect x={38} y={y0 + 218} width={826} height={20} rx={7} fill="#1f7d5c" />
      <rect x={38} y={y0 + 232} width={826} height={6} fill="#0c3a2c" opacity={0.35} />
      <rect x={60} y={y0 + 140} width={230} height={62} rx={26} fill={C.paper} />
      <rect x={60} y={y0 + 176} width={230} height={26} rx={12} fill="#e8e0d2" />
      <Manta x={292} y={y0 + 150} m={MANTA[i]} idx={`h${i}`} ancho={560} />
      {/* avatar con la inicial entera y, corrida hacia afuera, la bandera recortada de la captura */}
      <circle cx={ax} cy={ay} r={AV[2] * S} fill={AVATAR[i].fondo} stroke="#ddcfae" strokeWidth={3} />
      <text x={ax - 4} y={ay + 27} textAnchor="middle" fontFamily={DISPLAY} fontWeight={800} fontSize={76} fill="#0d4a35">
        {AVATAR[i].inicial}
      </text>
      <circle cx={bx} cy={by} r={BR} fill={C.paper} stroke="#e8e0d2" strokeWidth={3} />
      <g clipPath={`url(#${clip})`}>
        <image href={img} x={bx - FLAG[0] * S} y={by - (c + FLAG[1]) * S} width={SRC_W * S} height={SRC_H * S} />
      </g>
      {aro >= 0 ? <circle cx={ax} cy={ay} r={AV[2] * S * (1 + aro * 0.6)} fill="none" stroke={C.gold} strokeWidth={10 * (1 - aro)} opacity={1 - aro} /> : null}
      {giro > 0.02 ? (
        <g transform={`translate(${ax} 0) scale(${giro} 1) translate(${-ax} 0)`}>
          <Ficha cx={ax} cy={ay} r={AV[2] * S + 4} />
          <circle cx={bx} cy={by} r={BR + 3} fill="#06231a" />
        </g>
      ) : null}
      {/* etiqueta: nombre, edad y carrera, recortados de la misma fila */}
      {tag > 0 ? (
        <g opacity={tag} transform={`translate(${tx + tw / 2} ${ty + th / 2}) scale(${0.8 + 0.2 * tag + over}) translate(${-tx - tw / 2} ${-ty - th / 2})`}>
          <rect x={tx + 6} y={ty + 8} width={tw} height={th} rx={18} fill="#0c3a2c" opacity={0.22} />
          <rect x={tx} y={ty} width={tw} height={th} rx={18} fill={C.paper} />
          <g clipPath={`url(#${tclip})`}>
            <image href={img} x={tx - TXT.x0 * T} y={ty - (c + TXT.dy0) * T} width={SRC_W * T} height={SRC_H * T} />
          </g>
          <rect x={tx} y={ty} width={tw} height={th} rx={18} fill="none" stroke={C.gold} strokeWidth={5} opacity={brillo} />
        </g>
      ) : null}
    </g>
  );
};

/** Dorso completo. `base` = frame de la primera revelación. */
export const Habitacion: React.FC<{ f: number; base: number }> = ({ f, base }) => {
  const img = staticFile(IMG);
  const hs = 0.8;
  const hw = (HEAD.x1 - HEAD.x0) * hs;
  const hh = (HEAD.y1 - HEAD.y0) * hs;
  return (
    <svg width={HW} height={HH} viewBox={`0 0 ${HW} ${HH}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <clipPath id="hint">
          <rect x={14} y={14} width={HW - 28} height={HH - 28} rx={34} />
        </clipPath>
        <clipPath id="hhead">
          <rect x={(HW - hw) / 2} y={40} width={hw} height={hh} rx={10} />
        </clipPath>
      </defs>
      <rect x={0} y={0} width={HW} height={HH} rx={46} fill="#0c3a2c" />
      <rect x={14} y={14} width={HW - 28} height={HH - 28} rx={34} fill="#f4ecdc" />
      <g clipPath="url(#hint)">
        {Array.from({ length: 19 }, (_, k) => (
          <rect key={k} x={30 + k * 48} y={14} width={18} height={HH} fill="#ebdfc6" />
        ))}
      </g>
      {/* cartel de la habitación, de la captura */}
      <rect x={(HW - hw) / 2 - 8} y={32} width={hw + 16} height={hh + 16} rx={14} fill={C.paper} />
      <g clipPath="url(#hhead)">
        <image href={img} x={(HW - hw) / 2 - HEAD.x0 * hs} y={40 - HEAD.y0 * hs} width={SRC_W * hs} height={SRC_H * hs} />
      </g>
      {[0, 1, 2, 3].map((i) => (
        <Cama key={i} i={i} f={f} at={revelaCama(base, i)} />
      ))}
    </svg>
  );
};
