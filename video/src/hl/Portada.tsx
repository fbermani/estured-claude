/**
 * Portada de destacada (HL). 1080×1080, Instagram la recorta en círculo.
 * Forest oscuro con ícono lineal papel y detalle dorado. «Verificadas» va en forest.
 * Los íconos son SVG propios de trazo (la fuente Material Symbols local no trae el eje de peso).
 */
import type React from "react";
import { AbsoluteFill } from "remotion";
import { C } from "./kit";

export type PortadaProps = { icon: "como" | "costos"; fondo?: "forestInk" | "forest" };

const STROKE = { fill: "none", stroke: C.paper, strokeWidth: 34, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Escalera de pasos con un punto dorado en el último escalón. */
const Como: React.FC = () => (
  <svg width={620} height={620} viewBox="0 0 620 620">
    <path d="M 90 520 H 210 V 400 H 330 V 280 H 450 V 160 H 540" {...STROKE} />
    <circle cx={540} cy={92} r={34} fill={C.gold} />
  </svg>
);

/** Signo $: la S en papel y la barra vertical en dorado, cortada arriba y abajo. */
const Costos: React.FC = () => (
  <svg width={620} height={620} viewBox="0 0 620 620">
    <path d="M 310 70 V 140 M 310 480 V 550" {...STROKE} stroke={C.gold} />
    <path d="M 420 190 C 395 158 355 140 305 140 C 240 140 195 175 195 228 C 195 290 250 302 310 316 C 375 331 425 348 425 405 C 425 452 380 480 312 480 C 258 480 215 460 190 425" {...STROKE} />
  </svg>
);

const ICONOS = { como: Como, costos: Costos } as const;

export const Portada: React.FC<PortadaProps> = ({ icon, fondo = "forestInk" }) => {
  const Icono = ICONOS[icon];
  return (
    <AbsoluteFill style={{ backgroundColor: fondo === "forest" ? C.forest : C.forestInk, alignItems: "center", justifyContent: "center" }}>
      <Icono />
    </AbsoluteFill>
  );
};
