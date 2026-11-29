/**
 * Portada de destacada (HL). 1080×1080, Instagram la recorta en círculo.
 * Forest oscuro con ícono lineal papel y detalle dorado. «Verificadas» va en forest.
 * Los íconos son SVG propios de trazo (la fuente Material Symbols local no trae el eje de peso).
 */
import type React from "react";
import { AbsoluteFill } from "remotion";
import { C } from "./kit";

export type PortadaProps = { icon: "como"; fondo?: "forestInk" | "forest" };

const STROKE = { fill: "none", stroke: C.paper, strokeWidth: 34, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Escalera de pasos con un punto dorado en el último escalón. */
const Como: React.FC = () => (
  <svg width={620} height={620} viewBox="0 0 620 620">
    <path d="M 90 520 H 210 V 400 H 330 V 280 H 450 V 160 H 540" {...STROKE} />
    <circle cx={540} cy={92} r={34} fill={C.gold} />
  </svg>
);

const ICONOS = { como: Como } as const;

export const Portada: React.FC<PortadaProps> = ({ icon, fondo = "forestInk" }) => {
  const Icono = ICONOS[icon];
  return (
    <AbsoluteFill style={{ backgroundColor: fondo === "forest" ? C.forest : C.forestInk, alignItems: "center", justifyContent: "center" }}>
      <Icono />
    </AbsoluteFill>
  );
};
