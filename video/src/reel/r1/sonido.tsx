/** R1: voz (Santo), música propia y efectos CC0 (public/hl/sfx/FREESOUND-CREDITS.md). Frames a 30 fps. */
import type React from "react";
import { Audio } from "@remotion/media";
import { interpolate, Sequence, staticFile } from "remotion";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const VOZ: [number, number, string][] = [
  // desde, duración, archivo
  [3, 36, "r1-1-pausa"],
  [158, 50, "r1-2-ciegas"],
  [230, 100, "r1-3-companeros"],
  [436, 72, "r1-4-convivencia"],
  [518, 60, "r1-5-sumate"],
];

const CLIC = "fs-629020";
const SWING = "fs-389590";
const SWOOSH = "fs-507466"; // el golpe llega 7 f después de arrancar
const GOLPE = "fs-336495";
const CHIME = "fs-878601";

const FX: [number, string, number][] = [
  ...[20, 30, 40, 50, 74, 88, 102].map((f): [number, string, number] => [f, CLIC, 0.5]),
  ...[0, 62, 76, 90, 120].map((f): [number, string, number] => [f, SWING, 0.45]),
  [150, GOLPE, 1],
  [200, SWOOSH, 0.4],
  ...[256, 286, 316, 346].map((f): [number, string, number] => [f, CLIC, 0.55]),
  [362, CHIME, 0.22],
  [416, SWOOSH, 0.3],
  [591, SWING, 0.5],
];

/** La música corta en seco con el freno y vuelve con el giro; baja cuando habla la voz. */
const musica = (f: number) => {
  if (f >= 150 && f < 204) return 0;
  const habla = Math.max(...VOZ.map(([d, n]) => interpolate(f, [d - 5, d, d + n, d + n + 8], [0, 1, 1, 0], cl)));
  return interpolate(f, [204, 224], [f < 150 ? 1 : 0, 1], cl) * (0.17 - 0.09 * habla);
};

export const Sonido: React.FC = () => (
  <>
    <Audio src={staticFile("hl/musica/r1-ruleta.wav")} volume={musica} />
    {VOZ.map(([d, , a]) => (
      <Sequence key={a} from={d} layout="none">
        <Audio src={staticFile(`hl/voz-santo/${a}.mp3`)} />
      </Sequence>
    ))}
    {FX.map(([d, a, v], k) => (
      <Sequence key={k} from={d} layout="none">
        <Audio src={staticFile(`hl/sfx/${a}.mp3`)} volume={v} />
      </Sequence>
    ))}
  </>
);
