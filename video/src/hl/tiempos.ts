/** Tiempos de las historias HL a partir de la voz (src/hl/voz.json, generado por scripts/generate-hl-voice.py). */
import voz from "./voz.json";

export const FPS = 30;
export const DELAY = 0.3; // la voz arranca a los 0,3 s
export const TAIL = 1.0; // aire después de la última palabra (misma fórmula que scripts/make-hl-music.py)

type Palabra = { text: string; start: number; end: number };
type Voz = { audio: string; seconds: number; segments: Record<string, Palabra[]> };
const VOCES = voz as unknown as Record<string, Voz>;

/** Cola extra (frames) de historias que necesitan más aire que su voz (la música la sigue: make-hl-music.py usa los mismos valores). */
export const EXTRA: Record<string, number> = { "como-1": 85 };

export const duracion = (id: string) => Math.ceil((VOCES[id].seconds + DELAY + TAIL) * FPS) + (EXTRA[id] ?? 0);

/** Frame en que la voz empieza la palabra `i` del segmento. */
export const cue = (id: string, seg: string, i: number) => Math.round((VOCES[id].segments[seg][i].start + DELAY) * FPS);

/** Frames de todas las palabras de un segmento (para el subtítulo cinético). */
export const cues = (id: string, seg: string) => VOCES[id].segments[seg].map((w) => Math.round((w.start + DELAY) * FPS));

export const textoDe = (id: string, seg: string) => VOCES[id].segments[seg].map((w) => w.text).join(" ");

export const audios = (id: string) => ({ voz: VOCES[id].audio, musica: `hl/musica/${id}.wav`, delay: Math.round(DELAY * FPS) });

/** Pulso de la música de las destacadas (scripts/make-hl-music.py): 110 BPM. */
export const BPM = 110;
const PULSO = (FPS * 60) / BPM;

/** Frame en que empieza la historia dentro de la pista continua de su destacada. */
export const inicio = (id: string) => {
  const key = id.split("-")[0];
  const ids = Object.keys(VOCES).filter((k) => k.startsWith(key + "-")).sort();
  return ids.slice(0, ids.indexOf(id)).reduce((a, k) => a + duracion(k), 0);
};

/** Lleva un corte al pulso más cercano si queda a `tol` frames o menos (cortes a tempo, video-shotcraft). */
export const pulso = (id: string, f: number, tol = 4) => {
  const g = inicio(id) + f;
  const b = Math.round(g / PULSO) * PULSO;
  return Math.abs(b - g) <= tol ? Math.round(b - inicio(id)) : f;
};
