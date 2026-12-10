/**
 * R1: el cuarto cuádruple (dos cuchetas = cuatro camas) que funciona como máquina de azar.
 * Cada cama es un tambor cilíndrico con fichas de personajes: gira con desenfoque de movimiento
 * (filtro SVG anisotrópico según la velocidad), frena con rebote sobre una ranura exacta y muestra un apodo en una etiqueta.
 * Todo depende del frame global `f` (determinista). Lienzo del cuarto: 880×1000.
 */
import type React from "react";
import { C, DISPLAY } from "../../hl/kit";
import { APODOS, Roomie, TH, TW, type RoomieId } from "./roomies";

export const CW = 880;
export const CH = 1000;

/* ---------------- Tambores ---------------- */

type Seg = { f0: number; f1: number; to: RoomieId; slam?: boolean };
type Reel = { strip: RoomieId[]; segs: Seg[] };

/** Frame del freno en seco (todas las camas a la vez) y del apagón (siluetas). */
export const FRENO = 150;
export const APAGON = 153;

export const REELS: Reel[] = [
  // A · cucheta izquierda, arriba
  { strip: [1, 4, 0, 3, 5, 2], segs: [{ f0: -44, f1: 20, to: 1 }, { f0: 62, f1: 74, to: 4 }, { f0: 120, f1: FRENO, to: 2, slam: true }] },
  // B · cucheta derecha, arriba
  { strip: [0, 2, 5, 1, 3, 4], segs: [{ f0: -44, f1: 30, to: 0 }, { f0: 76, f1: 88, to: 5 }, { f0: 123, f1: FRENO, to: 3, slam: true }] },
  // C · cucheta izquierda, abajo
  { strip: [2, 5, 1, 4, 0, 3], segs: [{ f0: -44, f1: 40, to: 2 }, { f0: 90, f1: 102, to: 1 }, { f0: 126, f1: FRENO, to: 5, slam: true }] },
  // D · cucheta derecha, abajo
  { strip: [4, 1, 3, 0, 2, 5], segs: [{ f0: -44, f1: 50, to: 3 }, { f0: 129, f1: FRENO, to: 1, slam: true }] },
];

const N = 6;
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Posiciones de reposo precalculadas: cada tramo arranca donde terminó el anterior. */
const PLAN = REELS.map((r) => {
  let p = 0;
  return r.segs.map((s) => {
    const L = s.f1 - s.f0;
    const vel = s.slam ? 0.42 : L <= 14 ? 0.26 : 0.36;
    let p1 = Math.ceil(p + L * vel);
    while (r.strip[mod(p1, N)] !== s.to) p1++;
    const out = { ...s, p0: p, p1 };
    p = p1;
    return out;
  });
});

/** Posición continua del tambor (en fichas). Perfil de velocidad: rampa, crucero, frenado (o corte seco), y rebote. */
export const reelPos = (i: number, f: number): number => {
  const plan = PLAN[i];
  let cur = plan[0];
  for (const s of plan) if (f >= s.f0) cur = s;
  const { f0, f1, p0, p1, slam } = cur;
  const L = f1 - f0;
  if (f < f0) return p0;
  if (f < f1) {
    const A = slam ? 8 : L <= 14 ? 4 : 6;
    const D = slam ? 0 : L <= 14 ? 6 : 14;
    const v = (p1 - p0) / (L - A / 2 - D / 2);
    const t = f - f0;
    let d: number;
    if (t < A) d = (v * t * t) / (2 * A);
    else if (t < L - D) d = (v * A) / 2 + v * (t - A);
    else {
      const td = t - (L - D);
      d = (v * A) / 2 + v * (L - D - A) + v * td - (v * td * td) / (2 * D);
    }
    const ant = t < A ? -0.1 * Math.sin((Math.PI * t) / A) : 0;
    return p0 + d + ant;
  }
  const t = f - f1;
  const amp = slam ? 0.24 : 0.11;
  const k = slam ? 3 : 4.5;
  return p1 + amp * Math.sin((t * Math.PI) / (slam ? 4 : 5)) * Math.exp(-t / k);
};

/** ¿El tambor está quieto en f? Devuelve el personaje y desde cuándo, o null. */
export const reelRest = (i: number, f: number): { id: RoomieId; since: number; until: number } | null => {
  const plan = PLAN[i];
  for (let j = 0; j < plan.length; j++) {
    const s = plan[j];
    const next = plan[j + 1];
    const until = next ? next.f0 : Infinity;
    if (f >= s.f1 && f < until) return { id: REELS[i].strip[mod(s.p1, N)], since: s.f1, until };
  }
  return null;
};

/* ---------------- Geometría del cuarto ---------------- */

const POST = 22;
const BUNKS = [28, 456];
const BW = 396;
/** Ventanas (x, y) de cada cama dentro del cuarto: A, B, C, D. */
export const WIN: [number, number][] = [
  [BUNKS[0] + POST, 138],
  [BUNKS[1] + POST, 138],
  [BUNKS[0] + POST, 492],
  [BUNKS[1] + POST, 492],
];
export const MANTA = [
  { c: "#fbeec3", d: "#1f7d5c", tipo: "rayas" },
  { c: "#d7efe2", d: "#1f7d5c", tipo: "cuadros" },
  { c: "#fde1d2", d: "#c0521d", tipo: "lunares" },
  { c: "#d9ebf5", d: "#2a6a91", tipo: "rayas" },
];

/* ---------------- Tambor ---------------- */

const DELTA = 0.62; // ángulo de una ficha en el cilindro
const R = TH / 2 / Math.sin(DELTA / 2);

const Tambor: React.FC<{ i: number; f: number; vf: number; sil: boolean }> = ({ i, f, vf, sil }) => {
  const p = reelPos(i, vf);
  const vel = Math.abs(reelPos(i, vf + 0.5) - reelPos(i, vf - 0.5)) * TH;
  const blur = Math.min(34, vel * 0.2);
  const base = Math.floor(p);
  const tiles = [];
  for (let kk = base - 2; kk <= base + 2; kk++) {
    const d = p - kk; // >0: la ficha ya bajó
    const a1 = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, (d - 0.5) * DELTA));
    const a2 = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, (d + 0.5) * DELTA));
    const y1 = TH / 2 + R * Math.sin(a1);
    const y2 = TH / 2 + R * Math.sin(a2);
    if (y2 - y1 < 0.5 || y2 < 0 || y1 > TH) continue;
    const sc = (y2 - y1) / TH;
    const shade = 1 - Math.cos(d * DELTA);
    const id = REELS[i].strip[mod(kk, N)];
    tiles.push(
      <g key={kk} transform={`translate(0 ${y1}) scale(1 ${sc})`}>
        <Roomie id={id} f={f + i * 13} sil={sil} />
        <rect x={0} y={0} width={TW} height={TH} fill="#0c3a2c" opacity={Math.min(0.7, shade * 1.4)} />
        <rect x={0} y={0} width={TW} height={6} fill="#0c3a2c" opacity={0.85} />
      </g>,
    );
  }
  const fid = `mb${i}`;
  return (
    <svg width={TW} height={TH} viewBox={`0 0 ${TW} ${TH}`} style={{ position: "absolute", left: WIN[i][0], top: WIN[i][1], display: "block" }}>
      <defs>
        <filter id={fid} x="-2%" y="-40%" width="104%" height="180%">
          <feGaussianBlur stdDeviation={`0 ${blur.toFixed(2)}`} />
        </filter>
      </defs>
      <g filter={blur > 0.4 ? `url(#${fid})` : undefined}>{tiles}</g>
      {/* bandas planas del cilindro: sombra del cabezal arriba y de los parantes a los costados */}
      <rect x={0} y={0} width={TW} height={16} fill="#0c3a2c" opacity={0.22} />
      <rect x={0} y={16} width={TW} height={10} fill="#0c3a2c" opacity={0.1} />
      <rect x={0} y={0} width={10} height={TH} fill="#0c3a2c" opacity={0.12} />
      <rect x={TW - 10} y={0} width={10} height={TH} fill="#0c3a2c" opacity={0.12} />
    </svg>
  );
};

/* ---------------- Guirnalda de luces ---------------- */

const BULB = ["#fbeec3", "#e9b84b", "#fffdf8", "#d7efe2", "#fde1d2"];
const qb = (t: number, a: number[], b: number[], c: number[]) => [
  (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0],
  (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1],
];

export const Guirnalda: React.FC<{ f: number; on: number; w?: number; y?: number; sag?: number }> = ({ f, on, w = CW, y = 56, sag = 64 }) => {
  const halves = [
    [[30, y], [w / 4 + 10, y + sag], [w / 2, y + 12]],
    [[w / 2, y + 12], [(3 * w) / 4 - 10, y + sag], [w - 30, y]],
  ];
  const bulbs: React.ReactNode[] = [];
  halves.forEach(([a, b, c], h) => {
    for (let j = 0; j < 7; j++) {
      const t = (j + 0.5) / 7;
      const [x, yy] = qb(t, a, b, c);
      const n = h * 7 + j;
      const tw = 0.78 + 0.22 * Math.sin(f / 6 + n * 1.9);
      const lit = on * tw;
      bulbs.push(
        <g key={n} transform={`translate(${x} ${yy})`}>
          <circle cx={0} cy={24} r={34} fill={BULB[n % BULB.length]} opacity={0.16 * lit} />
          <circle cx={0} cy={24} r={22} fill={BULB[n % BULB.length]} opacity={0.3 * lit} />
          <rect x={-6} y={-2} width={12} height={12} rx={3} fill="#0c3a2c" />
          <ellipse cx={0} cy={24} rx={12} ry={16} fill={lit > 0.05 ? BULB[n % BULB.length] : "#5e5a50"} />
          <ellipse cx={-4} cy={19} rx={3.5} ry={5} fill="#fffdf8" opacity={0.85 * lit} />
        </g>,
      );
    }
  });
  return (
    <g>
      {halves.map(([a, b, c], h) => (
        <path key={h} d={`M${a[0]} ${a[1]} Q${b[0]} ${b[1]} ${c[0]} ${c[1]}`} stroke="#0c3a2c" strokeWidth={4} fill="none" />
      ))}
      {bulbs}
    </g>
  );
};

/* ---------------- Manta, cucheta ---------------- */

export const Manta: React.FC<{ x: number; y: number; m: (typeof MANTA)[number]; idx: number | string; ancho?: number }> = ({ x, y, m, idx, ancho }) => {
  const w = ancho ?? BW - 2 * POST + 12;
  const id = `manta${idx}`;
  return (
    <g transform={`translate(${x - 6} ${y})`}>
      <defs>
        <clipPath id={id}>
          <rect x={0} y={0} width={w} height={70} rx={16} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect x={0} y={0} width={w} height={70} fill={m.c} />
        {m.tipo === "rayas" ? Array.from({ length: Math.ceil(w / 46) + 1 }, (_, k) => <rect key={k} x={k * 46 + 8} y={0} width={16} height={70} fill={m.d} opacity={0.22} />) : null}
        {m.tipo === "cuadros"
          ? Array.from({ length: Math.ceil(w / 46) + 1 }, (_, k) => (
              <g key={k}>
                <rect x={k * 46} y={0} width={20} height={70} fill={m.d} opacity={0.16} />
                <rect x={0} y={k * 30 + 26} width={w} height={14} fill={m.d} opacity={0.16} />
              </g>
            ))
          : null}
        {m.tipo === "lunares" ? Array.from({ length: 2 * Math.ceil(w / 48) }, (_, k) => <circle key={k} cx={(k % Math.ceil(w / 48)) * 48 + 24 + (Math.floor(k / Math.ceil(w / 48)) % 2) * 24} cy={34 + Math.floor(k / Math.ceil(w / 48)) * 22} r={6} fill={m.d} opacity={0.35} />) : null}
        <rect x={0} y={0} width={w} height={18} fill="#fffdf8" />
        <rect x={0} y={18} width={w} height={6} fill="#0c3a2c" opacity={0.12} />
        <rect x={w * 0.62} y={0} width={w * 0.38} height={70} fill="#0c3a2c" opacity={0.08} />
      </g>
    </g>
  );
};

const Cucheta: React.FC<{ x: number; b: number }> = ({ x, b }) => (
  <g>
    {/* parantes con remate */}
    {[x, x + BW - POST].map((px) => (
      <g key={px}>
        <rect x={px} y={104} width={POST} height={836} rx={8} fill="#0c3a2c" />
        <circle cx={px + POST / 2} cy={104} r={15} fill="#0c3a2c" />
        <rect x={px + 4} y={110} width={5} height={820} rx={2.5} fill="#1f7d5c" opacity={0.6} />
      </g>
    ))}
    {/* cabezal de arriba */}
    <rect x={x + POST} y={116} width={BW - 2 * POST} height={22} fill="#1f7d5c" />
    {/* cama de arriba: manta, larguero, fondo */}
    <Manta x={x + POST} y={372} m={MANTA[b]} idx={b} />
    <rect x={x + 8} y={436} width={BW - 16} height={34} rx={8} fill="#1f7d5c" />
    <rect x={x + 8} y={462} width={BW - 16} height={8} fill="#0c3a2c" opacity={0.35} />
    <rect x={x + POST} y={470} width={BW - 2 * POST} height={22} fill="#0c3a2c" />
    {/* cama de abajo */}
    <Manta x={x + POST} y={726} m={MANTA[b + 2]} idx={b + 2} />
    <rect x={x + 8} y={790} width={BW - 16} height={34} rx={8} fill="#1f7d5c" />
    <rect x={x + 8} y={816} width={BW - 16} height={8} fill="#0c3a2c" opacity={0.35} />
  </g>
);

/** Fondo del cuarto (pared, piso, alfombra): detrás de los tambores. */
const Pared: React.FC<{ f: number; luz: number }> = ({ f, luz }) => (
  <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0 }}>
    <rect x={0} y={0} width={CW} height={CH} rx={46} fill="#0c3a2c" />
    <defs>
      <clipPath id="interior">
        <rect x={14} y={14} width={CW - 28} height={CH - 28} rx={34} />
      </clipPath>
    </defs>
    <rect x={14} y={14} width={CW - 28} height={CH - 28} rx={34} fill="#f4ecdc" />
    <g clipPath="url(#interior)">
      {Array.from({ length: 18 }, (_, k) => (
        <rect key={k} x={30 + k * 48} y={14} width={18} height={870} fill="#ebdfc6" />
      ))}
    </g>
    <rect x={14} y={872} width={CW - 28} height={12} fill="#d8c8a8" />
    <path d={`M14 884 H${CW - 14} V${CH - 48} A34 34 0 0 1 ${CW - 48} ${CH - 14} H48 A34 34 0 0 1 14 ${CH - 48} Z`} fill="#ead09e" />
    {[916, 950].map((y) => (
      <rect key={y} x={14} y={y} width={CW - 28} height={3} fill="#d6b77c" />
    ))}
    {[120, 330, 560, 760, 220, 470, 690].map((x, k) => (
      <rect key={k} x={x} y={k < 4 ? 884 : 919} width={3} height={k < 4 ? 32 : 31} fill="#d6b77c" />
    ))}
    <ellipse cx={440} cy={948} rx={330} ry={30} fill="#d7efe2" />
    <ellipse cx={440} cy={948} rx={300} ry={20} fill="none" stroke="#1f7d5c" strokeWidth={4} strokeDasharray="14 10" opacity={0.5} />
    {/* sombras planas de las cuchetas sobre el piso */}
    <rect x={BUNKS[0] - 6} y={930} width={BW + 12} height={14} rx={7} fill="#0c3a2c" opacity={0.18} />
    <rect x={BUNKS[1] - 6} y={930} width={BW + 12} height={14} rx={7} fill="#0c3a2c" opacity={0.18} />
    {/* pantuflas */}
    <g transform="translate(300 900)">
      <ellipse cx={0} cy={0} rx={26} ry={11} fill="#e9b84b" />
      <ellipse cx={34} cy={4} rx={26} ry={11} fill="#e9b84b" />
      <ellipse cx={-8} cy={-2} rx={12} ry={6} fill="#fffdf8" opacity={0.7} />
      <ellipse cx={26} cy={2} rx={12} ry={6} fill="#fffdf8" opacity={0.7} />
    </g>
    <Guirnalda f={f} on={luz} />
  </svg>
);

/** Frente del cuarto: cucheta, mantas y largueros por delante de los tambores. */
const Frente: React.FC = () => (
  <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0 }}>
    <Cucheta x={BUNKS[0]} b={0} />
    <Cucheta x={BUNKS[1]} b={1} />
  </svg>
);

/** Etiqueta pegada con cinta sobre el larguero: el apodo del personaje. */
const Etiqueta: React.FC<{ i: number; f: number; vf: number }> = ({ i, f, vf }) => {
  const rest = reelRest(i, vf);
  if (!rest || rest.until === Infinity) return null;
  const tin = vf - rest.since - 2;
  const tout = rest.until - vf;
  if (tin < 0) return null;
  const e = Math.min(1, tin / 9);
  const over = Math.sin(Math.min(1, tin / 12) * Math.PI) * 0.08;
  const x = Math.min(1, tout / 5);
  const s = (0.55 + 0.45 * (1 - Math.pow(1 - e, 3)) + over) * x;
  const rot = [-3, 2.5, 2, -2.5][i];
  const [wx, wy] = WIN[i];
  const cx = wx + TW / 2;
  const cy = wy + (i < 2 ? 316 : 312);
  const [l1, l2] = APODOS[rest.id];
  return (
    <div
      style={{
        position: "absolute",
        left: cx - 160,
        top: cy - 58,
        width: 320,
        height: 116,
        transform: `rotate(${rot + (1 - e) * -8}deg) scale(${s})`,
        opacity: Math.min(1, tin / 3) * x,
      }}
    >
      <div style={{ position: "absolute", inset: 0, transform: "translate(6px, 8px)", borderRadius: 14, background: "#0c3a2c", opacity: 0.28 }} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 14,
          background: C.paper,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: DISPLAY,
          fontWeight: 800,
          fontSize: 42,
          lineHeight: 1.02,
          letterSpacing: "-0.02em",
          color: C.ink,
        }}
      >
        <span>{l1}</span>
        <span>{l2}</span>
      </div>
      <div style={{ position: "absolute", left: 120, top: -14, width: 80, height: 26, background: C.gold, opacity: 0.85, transform: `rotate(${-rot * 1.5}deg)` }} />
    </div>
  );
};

/** El cuarto completo. `vf` = frame de la ruleta (puede ser negativo en el bucle); `f` = frame para la vida de los personajes. */
export const Cuarto: React.FC<{ f: number; vf: number; luz: number; sil: boolean; etiquetas: boolean }> = ({ f, vf, luz, sil, etiquetas }) => (
  <div style={{ position: "relative", width: CW, height: CH }}>
    <Pared f={f} luz={luz} />
    {[0, 1, 2, 3].map((i) => (
      <Tambor key={i} i={i} f={f} vf={vf} sil={sil} />
    ))}
    <Frente />
    {/* el cuarto se apaga: velo sobre pared y camas, no sobre las siluetas */}
    {luz < 1 ? (
      <svg width={CW} height={CH} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
        <defs>
          <mask id="velo">
            <rect x={0} y={0} width={CW} height={CH} fill="white" />
            {WIN.map(([x, y], k) => (
              <rect key={k} x={x} y={y} width={TW} height={234} fill="black" />
            ))}
          </mask>
        </defs>
        <rect x={0} y={0} width={CW} height={CH} rx={46} fill="#04150f" opacity={(1 - luz) * 0.5} mask="url(#velo)" />
      </svg>
    ) : null}
    {etiquetas ? [0, 1, 2, 3].map((i) => <Etiqueta key={i} i={i} f={f} vf={vf} />) : null}
  </div>
);

