/** R2: voz (Santo), música propia y sello sonoro grave propio. Sin campanita. Frames a 30 fps. */
import type React from "react";
import { Audio } from "@remotion/media";
import { interpolate, Sequence, staticFile } from "remotion";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const VOZ: [number, number, string][] = [
  // desde, duración, archivo
  [3, 75, "r2b-1"],
  [82, 46, "r2-2"],
  [130, 207, "r2b-3"],
  [340, 266, "r2c-4"],
  [642, 87, "r2b-5"],
  [734, 96, "r2-6"],
];

const SELLO = "hl/sfx/r2-sello.wav";
const SWOOSH = "hl/sfx/fs-507466.mp3";
const CLIC = "hl/sfx/fs-629020.mp3";

const FX: [number, string, number][] = [
  [82, SELLO, 0.5],
  [130, SELLO, 0.8],
  [214, SELLO, 0.55],
  [267, SELLO, 0.55],
  [305, SELLO, 0.55],
  ...[656, 668, 680, 692, 704].map((f): [number, string, number] => [f, SELLO, 0.3]),
  [734, SELLO, 0.6],
  ...[126, 332, 636, 728].map((f): [number, string, number] => [f, SWOOSH, 0.22]),
  ...[467, 521, 578].map((f): [number, string, number] => [f, CLIC, 0.3]),
];

const musica = (f: number) => {
  const habla = Math.max(...VOZ.map(([d, n]) => interpolate(f, [d - 5, d, d + n, d + n + 8], [0, 1, 1, 0], cl)));
  return 0.2 - 0.11 * habla;
};

export const Sonido: React.FC = () => (
  <>
    <Audio src={staticFile("hl/musica/r2-existe.wav")} volume={musica} />
    {VOZ.map(([d, , a]) => (
      <Sequence key={a} from={d} layout="none">
        <Audio src={staticFile(`hl/voz-santo/${a}.mp3`)} />
      </Sequence>
    ))}
    {FX.map(([d, a, v], k) => (
      <Sequence key={k} from={d} layout="none">
        <Audio src={staticFile(a)} volume={v} />
      </Sequence>
    ))}
  </>
);
