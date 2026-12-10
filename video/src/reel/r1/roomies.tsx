/**
 * R1 «Ruleta de roomies»: seis compañeros de cuarto inventados, en busto, para los tambores de la ruleta.
 * Estilo de la hoja de personajes (marketing/instagram/assets/ilustraciones/HOJA_DE_PERSONAJES.md):
 * plano, sin contorno, ojos de punto, cejas redondeadas, boca mínima que no habla. Sombras planas en tono.
 * Cada busto vive en una ficha de 352×272 (la ventana de una cama). `sil` dibuja la misma geometría en silueta con «?».
 * Ficha de rasgos: marketing/instagram/produccion/R1/personajes.md.
 */
import type React from "react";
import { DISPLAY } from "../../hl/kit";

export const TW = 352;
export const TH = 272;

const INK = "#1d2722";
const PAPER = "#fffdf8";
const SIL = "#06231a";
export const SIL_BG = "#1b5a45";
const BLUSH = "#e8806b";

export type RoomieId = 0 | 1 | 2 | 3 | 4 | 5;

/** Apodos en pantalla (dos renglones cada uno). Sin cifras: «Madruga…» reemplaza «a las 6» y «Chef…» a «a las 3 AM». */
export const APODOS: [string, string][] = [
  ["Chef de", "madrugada"],
  ["Ceba mate", "todo el día"],
  ["Canta en", "la ducha"],
  ["Madruga más", "que el sol"],
  ["Estudia", "con música"],
  ["Presta el", "cargador"],
];

export const FONDO: string[] = ["#e6e0f4", "#fde1d2", "#d9ebf5", "#d7efe2", "#fbeec3", "#f8d9dc"];

/** Parpadeo determinista: 3 cuadros cerrados cada ~3 s, desfasado por personaje. */
const parpadeo = (f: number, seed: number) => {
  const per = 84 + seed * 11;
  const t = (((f + seed * 37) % per) + per) % per;
  return t < 3 ? 0.12 : 1;
};

type K = (c: string) => string;

/* ---------- Piezas comunes ---------- */

const Busto: React.FC<{ k: K; prenda: string; prendaSombra: string }> = ({ k, prenda, prendaSombra }) => (
  <>
    <path d="M56 272 C58 222 98 190 176 188 C254 190 294 222 296 272 Z" fill={k(prenda)} />
    <path d="M234 194 C272 206 292 232 296 272 L252 272 C254 240 248 214 234 194 Z" fill={k(prendaSombra)} />
  </>
);

const Cuello: React.FC<{ k: K; piel: string; sombra: string }> = ({ k, piel, sombra }) => (
  <>
    <path d="M156 146 L196 146 L198 196 C186 206 166 206 154 196 Z" fill={k(piel)} />
    <path d="M156 146 L196 146 L197 168 C184 176 168 176 155 168 Z" fill={k(sombra)} />
  </>
);

const Cabeza: React.FC<{ k: K; piel: string; sombra: string; orejas?: boolean }> = ({ k, piel, sombra, orejas = true }) => (
  <>
    {orejas ? (
      <>
        <ellipse cx={131} cy={114} rx={9} ry={12} fill={k(piel)} />
        <ellipse cx={221} cy={114} rx={9} ry={12} fill={k(piel)} />
        <ellipse cx={132} cy={115} rx={4} ry={6} fill={k(sombra)} />
        <ellipse cx={220} cy={115} rx={4} ry={6} fill={k(sombra)} />
      </>
    ) : null}
    <ellipse cx={176} cy={108} rx={46} ry={53} fill={k(piel)} />
    <path d="M176 55 A46 53 0 0 1 176 161 A37 53 0 0 0 176 55 Z" fill={k(sombra)} />
  </>
);

/** Rasgos de la cara: se omiten en silueta. */
const Cara: React.FC<{
  sil?: boolean;
  f: number;
  seed: number;
  sombra: string;
  ojos?: "punto" | "feliz" | "sueño" | "grandes";
  cejas?: string[];
  boca?: React.ReactNode;
  rubor?: boolean;
  cejaColor?: string;
}> = ({ sil, f, seed, sombra, ojos = "punto", cejas, boca, rubor = true, cejaColor = INK }) => {
  if (sil) return null;
  const b = parpadeo(f, seed);
  const ojo = (cx: number) => {
    if (ojos === "feliz") return <path key={cx} d={`M${cx - 7} 114 Q${cx} 105 ${cx + 7} 114`} stroke={INK} strokeWidth={4.5} fill="none" strokeLinecap="round" />;
    if (ojos === "sueño")
      return (
        <g key={cx}>
          <path d={`M${cx - 6} 112 A6 6 0 0 0 ${cx + 6} 112 Z`} fill={INK} transform={`translate(0 ${112 * (1 - b)}) scale(1 ${b})`} />
          <path d={`M${cx - 8} 112 L${cx + 8} 112`} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
        </g>
      );
    const r = ojos === "grandes" ? 6.8 : 5.6;
    return (
      <g key={cx} transform={`translate(0 ${112 * (1 - b)}) scale(1 ${b})`}>
        <ellipse cx={cx} cy={112} rx={r} ry={r * 1.1} fill={INK} />
        {ojos === "grandes" ? <circle cx={cx + 2} cy={109.5} r={2.2} fill={PAPER} /> : null}
      </g>
    );
  };
  return (
    <>
      {rubor ? (
        <>
          <ellipse cx={147} cy={131} rx={10} ry={6} fill={BLUSH} opacity={0.32} />
          <ellipse cx={205} cy={131} rx={10} ry={6} fill={BLUSH} opacity={0.32} />
        </>
      ) : null}
      {ojo(158)}
      {ojo(194)}
      {(cejas ?? ["M148 97 Q158 90 168 96", "M184 96 Q194 90 204 97"]).map((d) => (
        <path key={d} d={d} stroke={cejaColor} strokeWidth={4.6} fill="none" strokeLinecap="round" />
      ))}
      <path d="M177 115 Q183 125 175 128" stroke={sombra} strokeWidth={4} fill="none" strokeLinecap="round" />
      {boca}
    </>
  );
};

const sonrisa = <path d="M165 139 Q176 148 187 139" stroke={INK} strokeWidth={4.2} fill="none" strokeLinecap="round" />;

/** Brazo (manga) con mano redonda. */
const Brazo: React.FC<{ k: K; d: string; manga: string; mano: [number, number]; piel: string; sombra: string; w?: number }> = ({ k, d, manga, mano, piel, sombra, w = 34 }) => (
  <>
    <path d={d} stroke={k(manga)} strokeWidth={w} fill="none" strokeLinecap="round" />
    <circle cx={mano[0]} cy={mano[1]} r={14} fill={k(piel)} />
    <path d={`M${mano[0] + 4} ${mano[1] - 12} A14 14 0 0 1 ${mano[0] + 4} ${mano[1] + 12}`} fill={k(sombra)} />
  </>
);

/* ---------- Los seis ---------- */

type P = { f: number; sil?: boolean };

/** 0 · Chef de madrugada: rulos cortos, pijama petróleo con lunares, sartén con huevo que salta. */
const Chef: React.FC<P> = ({ f, sil }) => {
  const k: K = (c) => (sil ? SIL : c);
  const piel = "#6b4430";
  const sombra = "#563322";
  const salto = Math.abs(Math.sin((f * Math.PI) / 32));
  const giro = (((f % 64) + 64) % 64) / 64;
  return (
    <>
      {!sil ? (
        <>
          <circle cx={62} cy={62} r={28} fill="#f6d98a" />
          <circle cx={74} cy={52} r={24} fill={FONDO[0]} />
          {[[296, 48, 1], [318, 116, 0.7], [44, 150, 0.8], [270, 96, 0.55]].map(([x, y, s], i) => {
            const tw = 0.7 + 0.3 * Math.sin(f / 7 + i * 2);
            return <path key={i} d="M0 -12 L3 -3 L12 0 L3 3 L0 12 L-3 3 L-12 0 L-3 -3 Z" fill="#e9b84b" transform={`translate(${x} ${y}) scale(${s * tw})`} />;
          })}
        </>
      ) : null}
      <Busto k={k} prenda="#0f5c7a" prendaSombra="#0b4b64" />
      {!sil
        ? [[110, 236], [150, 214], [214, 226], [250, 250], [124, 262], [196, 258], [272, 230]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4} fill="#d9ebf5" opacity={0.9} />)
        : null}
      <path d="M150 192 L176 220 L202 192 Z" fill={k(sombra)} />
      <path d="M146 190 L176 222 L206 190" stroke={k("#d9ebf5")} strokeWidth={5} fill="none" strokeLinejoin="round" />
      <Cuello k={k} piel={piel} sombra={sombra} />
      <g transform={`rotate(${Math.sin(f / 16) * 2} 176 190)`}>
        <Cabeza k={k} piel={piel} sombra={sombra} />
        <path d="M128 102 C124 62 150 48 176 48 C202 48 228 62 224 102 C212 86 196 80 176 80 C156 80 140 86 128 102 Z" fill={k("#1a1412")} />
        {[[136, 74, 17], [152, 60, 18], [172, 53, 19], [194, 56, 18], [212, 66, 17], [224, 84, 13], [128, 90, 13], [184, 46, 12]].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={k("#1a1412")} />
        ))}
        <Cara sil={sil} f={f} seed={0} sombra={sombra} ojos="sueño" cejas={["M148 96 Q158 92 168 95", "M184 93 Q194 86 204 92"]} boca={sonrisa} />
      </g>
      <g transform={`rotate(${Math.sin(f / 10) * 5} 240 224)`}>
        <path d="M240 224 L264 196" stroke={k("#2b2f2d")} strokeWidth={10} strokeLinecap="round" />
        <ellipse cx={288} cy={176} rx={46} ry={17} fill={k("#2b2f2d")} />
        <ellipse cx={288} cy={173} rx={38} ry={11} fill={k("#41484a")} />
        {!sil ? (
          <g transform={`translate(${288} ${168 - salto * 54}) rotate(${giro * 360})`}>
            <path d="M-20 2 C-22 -10 -8 -14 2 -12 C14 -14 22 -6 18 4 C14 12 -14 12 -20 2 Z" fill={PAPER} />
            <circle cx={0} cy={-2} r={8} fill="#e9b84b" />
          </g>
        ) : null}
      </g>
      <Brazo k={k} d="M286 266 C276 246 258 232 244 226" manga="#0f5c7a" mano={[240, 224]} piel={piel} sombra={sombra} />
    </>
  );
};

/** 1 · Ceba mate todo el día: pelo largo con raya al medio, buzo forest, mate con bombilla y termo bajo el brazo. */
const Mate: React.FC<P> = ({ f, sil }) => {
  const k: K = (c) => (sil ? SIL : c);
  const piel = "#e8b48c";
  const sombra = "#cf9671";
  const pelo = "#3b2418";
  const per = 80;
  const t = (((f + 20) % per) + per) % per;
  const sorbo = t < 26 ? Math.sin((t / 26) * Math.PI) : 0;
  return (
    <>
      {!sil
        ? [[40, 52, -30], [312, 70, 40], [300, 170, -20], [56, 168, 25]].map(([x, y, r], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${r + Math.sin(f / 20 + i) * 6})`}>
              <ellipse cx={0} cy={0} rx={18} ry={8} fill="#9fd3b8" />
              <path d="M-16 0 L16 0" stroke="#5fa884" strokeWidth={2} />
            </g>
          ))
        : null}
      <path d="M118 108 C114 50 150 40 176 40 C202 40 238 50 234 108 L242 236 L110 236 Z" fill={k(pelo)} />
      <Busto k={k} prenda="#1f7d5c" prendaSombra="#186a4c" />
      <path d="M146 192 C158 206 194 206 206 192" stroke={k("#145a41")} strokeWidth={9} fill="none" strokeLinecap="round" />
      <Cuello k={k} piel={piel} sombra={sombra} />
      <g transform={`rotate(${Math.sin(f / 18) * 1.6} 176 190)`}>
        <Cabeza k={k} piel={piel} sombra={sombra} orejas={false} />
        <path d="M128 112 C124 60 150 46 176 48 C202 46 228 60 224 112 C216 86 200 70 178 64 C158 70 136 86 128 112 Z" fill={k(pelo)} />
        <path d="M128 100 L118 196 L140 200 L142 116 Z" fill={k(pelo)} />
        <path d="M224 100 L234 196 L212 200 L210 116 Z" fill={k(pelo)} />
        <Cara sil={sil} f={f} seed={1} sombra={sombra} ojos={sorbo > 0.35 ? "feliz" : "punto"} boca={sorbo > 0.35 ? <ellipse cx={176} cy={141} rx={5} ry={4} fill={INK} /> : sonrisa} />
      </g>
      {/* termo bajo el brazo */}
      <rect x={238} y={142} width={36} height={104} rx={11} fill={k(PAPER)} />
      <rect x={238} y={166} width={36} height={14} fill={k("#1f7d5c")} />
      <rect x={244} y={130} width={24} height={18} rx={6} fill={k(INK)} />
      <rect x={262} y={146} width={8} height={96} rx={4} fill={k("#e8e0d2")} />
      <Brazo k={k} d="M292 266 C286 244 270 228 252 222" manga="#1f7d5c" mano={[250, 220]} piel={piel} sombra={sombra} />
      {/* mate: sube al sorbo */}
      <g transform={`translate(${sorbo * 10} ${-sorbo * 34}) rotate(${-sorbo * 12} 128 214)`}>
        {!sil
          ? [0, 1].map((i) => {
              const u = ((f / 24 + i * 0.5) % 1 + 1) % 1;
              return <path key={i} d="M0 0 C6 -8 -6 -14 0 -22" stroke={PAPER} strokeWidth={4} fill="none" strokeLinecap="round" opacity={(1 - u) * 0.9} transform={`translate(${120 + i * 14} ${172 - u * 26})`} />;
            })
          : null}
        <path d="M146 182 L160 140" stroke={k("#b9bcb8")} strokeWidth={5} strokeLinecap="round" />
        <path d="M104 184 C100 214 114 236 130 236 C146 236 158 214 154 184 Z" fill={k("#8a5a33")} />
        <path d="M108 206 C122 212 140 212 152 206" stroke={k("#e9b84b")} strokeWidth={5} fill="none" />
        <ellipse cx={129} cy={184} rx={25} ry={7} fill={k("#6e4423")} />
        <ellipse cx={129} cy={183} rx={19} ry={4} fill={k("#6f9a44")} />
      </g>
      <Brazo k={k} d="M70 266 C82 246 108 232 126 228" manga="#1f7d5c" mano={[130 + sorbo * 10, 226 - sorbo * 34]} piel={piel} sombra={sombra} />
    </>
  );
};

/** 2 · Canta en la ducha: gorro de baño con volado, bata azul, toalla al cuello, frasco de micrófono, notas y burbujas. */
const Ducha: React.FC<P> = ({ f, sil }) => {
  const k: K = (c) => (sil ? SIL : c);
  const piel = "#f1c7a3";
  const sombra = "#d9a884";
  const swing = Math.sin(f / 9);
  return (
    <>
      {!sil
        ? [0, 1, 2, 3, 4].map((i) => {
            const u = ((f / 70 + i * 0.21) % 1 + 1) % 1;
            const x = [52, 300, 82, 318, 268][i] + Math.sin(f / 12 + i) * 8;
            return <circle key={i} cx={x} cy={240 - u * 230} r={6 + (i % 3) * 4} fill="none" stroke="#7fb3d3" strokeWidth={3} opacity={1 - u * 0.6} />;
          })
        : null}
      <Busto k={k} prenda="#2a6a91" prendaSombra="#235a7c" />
      <path d="M148 190 L176 236 L204 190 Z" fill={k(piel)} />
      <path d="M130 194 L176 250 L150 194 Z" fill={k("#3b82ad")} />
      <path d="M222 194 L176 250 L202 194 Z" fill={k("#3b82ad")} />
      {/* toalla */}
      <path d="M118 200 C130 232 150 246 160 272 L134 272 C124 246 108 224 104 204 Z" fill={k("#d7efe2")} />
      <path d="M234 200 C222 232 202 246 192 272 L218 272 C228 246 244 224 248 204 Z" fill={k("#d7efe2")} />
      <path d="M112 210 C124 236 138 250 146 268" stroke={k("#1f7d5c")} strokeWidth={4} fill="none" opacity={0.5} />
      <path d="M240 210 C228 236 214 250 206 268" stroke={k("#1f7d5c")} strokeWidth={4} fill="none" opacity={0.5} />
      <Cuello k={k} piel={piel} sombra={sombra} />
      <g transform={`rotate(${swing * 3} 176 190)`}>
        <Cabeza k={k} piel={piel} sombra={sombra} />
        <rect x={128} y={96} width={8} height={18} rx={3} fill={k("#b5562b")} />
        <rect x={216} y={96} width={8} height={18} rx={3} fill={k("#b5562b")} />
        <path d="M120 90 C116 44 148 28 176 28 C204 28 236 44 232 90 Z" fill={k("#f2a39a")} />
        {!sil ? [[150, 56], [184, 46], [210, 68], [164, 76], [196, 80], [136, 76]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4.5} fill={PAPER} opacity={0.85} />) : null}
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={122 + i * 13.5} cy={89} r={8} fill={k("#e48b82")} />
        ))}
        {!sil ? [[146, 126], [152, 132], [140, 133], [206, 126], [200, 132], [212, 133]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.8} fill={sombra} />) : null}
        <Cara sil={sil} f={f} seed={2} sombra={sombra} ojos="feliz" rubor={false} cejas={["M149 103 Q158 97 167 101", "M185 101 Q194 97 203 103"]} boca={<ellipse cx={177} cy={143} rx={6.5} ry={8.5} fill={INK} />} />
      </g>
      {/* frasco micrófono */}
      <g transform={`rotate(${-16 + swing * 4} 128 190)`}>
        <rect x={112} y={124} width={32} height={66} rx={11} fill={k("#f2c14e")} />
        <rect x={117} y={146} width={22} height={26} rx={5} fill={k(PAPER)} opacity={sil ? 1 : 0.9} />
        <rect x={119} y={110} width={18} height={18} rx={4} fill={k("#1f7d5c")} />
      </g>
      <Brazo k={k} d="M74 266 C86 236 108 210 126 196" manga="#2a6a91" mano={[128, 194]} piel={piel} sombra={sombra} />
      {!sil
        ? [0, 1].map((i) => {
            const u = ((f / 40 + i * 0.5) % 1 + 1) % 1;
            const x = 252 + i * 34 + Math.sin(u * 6) * 8;
            const y = 150 - u * 110;
            return (
              <g key={i} opacity={Math.min(1, u * 4) * (1 - u)} transform={`translate(${x} ${y}) rotate(-12)`}>
                <ellipse cx={0} cy={0} rx={9} ry={7} fill="#1f7d5c" />
                <path d="M8 0 L8 -30 L20 -24" stroke="#1f7d5c" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })
        : null}
    </>
  );
};

/** 3 · Madruga más que el sol: dos rodetes afro con vincha, campera deportiva amarilla, despertador que suena. */
const Madruga: React.FC<P> = ({ f, sil }) => {
  const k: K = (c) => (sil ? SIL : c);
  const piel = "#8a5a3c";
  const sombra = "#714730";
  const per = 54;
  const t = (((f + 10) % per) + per) % per;
  const suena = t < 22;
  const temblor = suena ? Math.sin(f * 2.3) * 9 : 0;
  return (
    <>
      {!sil ? (
        <g transform={`translate(300 58) rotate(${f * 0.8})`}>
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x={-4} y={-50} width={8} height={14} rx={4} fill="#e9b84b" transform={`rotate(${i * 36})`} />
          ))}
          <circle cx={0} cy={0} r={28} fill="#e9b84b" />
        </g>
      ) : null}
      <Busto k={k} prenda="#e9b84b" prendaSombra="#d29f36" />
      <path d="M150 188 C160 198 192 198 202 188 L204 200 C192 210 160 210 148 200 Z" fill={k("#1f7d5c")} />
      <path d="M176 204 L176 272" stroke={k(INK)} strokeWidth={4} />
      <rect x={170} y={214} width={12} height={20} rx={4} fill={k(INK)} />
      <Cuello k={k} piel={piel} sombra={sombra} />
      <g transform={`rotate(${Math.sin(f / 11) * 2.2} 176 190)`}>
        <circle cx={124} cy={58} r={30} fill={k("#1a1412")} />
        <circle cx={228} cy={58} r={30} fill={k("#1a1412")} />
        <Cabeza k={k} piel={piel} sombra={sombra} />
        <path d="M128 100 C126 64 150 52 176 52 C202 52 226 64 224 100 C212 84 196 78 176 78 C156 78 140 84 128 100 Z" fill={k("#1a1412")} />
        <path d="M132 80 C148 62 204 62 220 80" stroke={k("#1f7d5c")} strokeWidth={11} fill="none" strokeLinecap="round" />
        <Cara
          sil={sil}
          f={f}
          seed={3}
          sombra={sombra}
          ojos="grandes"
          cejas={["M147 94 Q157 86 167 92", "M185 92 Q195 86 205 94"]}
          boca={<path d="M162 136 Q176 156 190 136 Z" fill={INK} />}
        />
      </g>
      <g transform={`translate(252 190) rotate(${temblor})`}>
        <path d="M-22 26 L-28 38 M22 26 L28 38" stroke={k(INK)} strokeWidth={6} strokeLinecap="round" />
        <circle cx={-20} cy={-26} r={11} fill={k("#e9b84b")} />
        <circle cx={20} cy={-26} r={11} fill={k("#e9b84b")} />
        <circle cx={0} cy={2} r={32} fill={k("#1f7d5c")} />
        <circle cx={0} cy={2} r={24} fill={k(PAPER)} />
        {!sil ? (
          <>
            <path d="M0 2 L0 -12 M0 2 L10 8" stroke={INK} strokeWidth={4} strokeLinecap="round" />
            <circle cx={0} cy={2} r={3} fill="#c0521d" />
          </>
        ) : null}
      </g>
      {!sil && suena
        ? [-1, 1].map((s) => (
            <g key={s} stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.85}>
              <path d={`M${252 + s * 44} ${160} l${s * 12} -10`} />
              <path d={`M${252 + s * 48} ${184} l${s * 15} 0`} />
              <path d={`M${252 + s * 44} ${208} l${s * 12} 10`} />
            </g>
          ))
        : null}
      <Brazo k={k} d="M292 266 C284 246 266 232 254 228" manga="#e9b84b" mano={[252, 228]} piel={piel} sombra={sombra} />
    </>
  );
};

/** 4 · Estudia con música: bob con flequillo, anteojos redondos, auriculares forest, libro abierto, cabeceo al ritmo. */
const Musica: React.FC<P> = ({ f, sil }) => {
  const k: K = (c) => (sil ? SIL : c);
  const piel = "#c98e63";
  const sombra = "#ad744d";
  const pelo = "#1a1412";
  const cab = Math.sin((f * Math.PI) / 11);
  return (
    <>
      {!sil
        ? Array.from({ length: 12 }, (_, i) => <circle key={i} cx={30 + (i % 4) * 96 + (Math.floor(i / 4) % 2) * 48} cy={34 + Math.floor(i / 4) * 92} r={5} fill="#f1d9a8" />)
        : null}
      <Busto k={k} prenda="#6fb894" prendaSombra="#5aa07f" />
      <path d="M150 190 L166 210 L176 194 L186 210 L202 190 Z" fill={k(PAPER)} />
      <Cuello k={k} piel={piel} sombra={sombra} />
      <g transform={`translate(0 ${Math.max(0, cab) * 4}) rotate(${cab * 3.2} 176 190)`}>
        <path d="M120 104 C114 46 150 38 176 38 C202 38 238 46 232 104 L236 156 C222 164 208 160 204 150 L148 150 C144 160 130 164 116 156 Z" fill={k(pelo)} />
        <Cabeza k={k} piel={piel} sombra={sombra} orejas={false} />
        <path d="M128 98 L128 74 C138 56 158 50 176 50 C194 50 214 56 224 74 L224 98 C204 90 148 90 128 98 Z" fill={k(pelo)} />
        <Cara sil={sil} f={f} seed={4} sombra={sombra} cejas={["M148 92 Q158 88 168 92", "M184 92 Q194 88 204 92"]} boca={<path d="M168 140 Q176 145 184 140" stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />} />
        {!sil ? (
          <g stroke={INK} strokeWidth={3.5} fill={PAPER} fillOpacity={0.22}>
            <circle cx={158} cy={112} r={14} />
            <circle cx={194} cy={112} r={14} />
            <path d="M172 110 Q176 106 180 110" fill="none" />
          </g>
        ) : null}
        <path d="M122 116 C118 40 234 40 230 116" stroke={k(INK)} strokeWidth={10} fill="none" strokeLinecap="round" />
        <rect x={110} y={96} width={24} height={42} rx={10} fill={k("#1f7d5c")} />
        <rect x={218} y={96} width={24} height={42} rx={10} fill={k("#1f7d5c")} />
        <rect x={114} y={106} width={8} height={22} rx={4} fill={k("#e9b84b")} />
        <rect x={230} y={106} width={8} height={22} rx={4} fill={k("#e9b84b")} />
      </g>
      {!sil
        ? [0, 1, 2].map((i) => {
            const u = ((f / 18 + i / 3) % 1 + 1) % 1;
            return <path key={i} d={`M${258 + u * 30} ${96 - 16 - u * 10} q${10 + u * 8} ${16 + u * 10} 0 ${32 + u * 20}`} stroke="#1f7d5c" strokeWidth={4} fill="none" strokeLinecap="round" opacity={1 - u} />;
          })
        : null}
      {/* libro abierto */}
      <path d="M108 210 L176 222 L244 210 L248 262 L176 272 L104 262 Z" fill={k("#0c3a2c")} />
      <path d="M114 206 C140 200 162 206 176 216 L176 266 C160 258 138 254 112 258 Z" fill={k(PAPER)} />
      <path d="M238 206 C212 200 190 206 176 216 L176 266 C192 258 214 254 240 258 Z" fill={k("#f4ecdc")} />
      {!sil ? [0, 1, 2, 3].map((i) => <path key={i} d={`M${124} ${220 + i * 10} L${162} ${224 + i * 10}`} stroke="#c9bfae" strokeWidth={3} strokeLinecap="round" />) : null}
      {!sil ? [0, 1, 2, 3].map((i) => <path key={i} d={`M${190} ${224 + i * 10} L${228} ${220 + i * 10}`} stroke="#c9bfae" strokeWidth={3} strokeLinecap="round" />) : null}
      <circle cx={112} cy={236} r={14} fill={k(piel)} />
      <circle cx={240} cy={236} r={14} fill={k(piel)} />
    </>
  );
};

/** 5 · Presta el cargador: jopo, barba corta, campera de jean, ofrece el cargador con el cable enrollado. */
const Cargador: React.FC<P> = ({ f, sil }) => {
  const k: K = (c) => (sil ? SIL : c);
  const piel = "#a8714b";
  const sombra = "#8c5a38";
  const ofrece = Math.sin(f / 8);
  return (
    <>
      {!sil
        ? [[48, 58, 1], [312, 150, 0.8], [56, 176, 0.7]].map(([x, y, s], i) => (
            <path key={i} d="M4 -18 L-8 2 L0 2 L-4 18 L10 -4 L2 -4 Z" fill="#e9b84b" transform={`translate(${x} ${y}) scale(${s * (0.85 + 0.15 * Math.sin(f / 6 + i * 2))})`} />
          ))
        : null}
      <Busto k={k} prenda="#3d6e9e" prendaSombra="#335d86" />
      <path d="M152 190 L176 232 L200 190 Z" fill={k(PAPER)} />
      <path d="M140 192 L162 236 L152 194 Z M212 192 L190 236 L200 194 Z" fill={k("#4f84b8")} />
      <circle cx={136} cy={246} r={4} fill={k("#e9b84b")} />
      <Cuello k={k} piel={piel} sombra={sombra} />
      <g transform={`rotate(${Math.sin(f / 15) * 2} 176 190)`}>
        <Cabeza k={k} piel={piel} sombra={sombra} />
        <path d="M132 120 C134 158 154 170 176 170 C198 170 218 158 220 120 C214 142 200 152 176 152 C152 152 138 142 132 120 Z" fill={k("#2a1c14")} />
        <path d="M128 100 C124 62 148 44 178 44 C206 42 228 56 224 96 C214 80 198 74 184 76 C168 70 148 80 128 100 Z" fill={k("#1a1412")} />
        <path d="M150 56 C166 30 206 32 214 56 C196 48 172 48 150 56 Z" fill={k("#1a1412")} />
        <Cara
          sil={sil}
          f={f}
          seed={5}
          sombra={sombra}
          cejas={["M148 95 Q158 88 168 94", "M184 90 Q194 82 204 90"]}
          boca={
            <>
              <path d="M162 134 Q176 152 190 134 Z" fill={INK} />
              <path d="M165 136 L187 136" stroke={PAPER} strokeWidth={4} strokeLinecap="round" />
            </>
          }
        />
      </g>
      <g transform={`rotate(${ofrece * 6} 266 214)`}>
        <path d="M282 196 C306 214 300 240 280 246 C262 252 268 272 288 272" stroke={k(PAPER)} strokeWidth={6} fill="none" strokeLinecap="round" />
        <rect x={258} y={150} width={38} height={44} rx={8} fill={k(PAPER)} />
        <rect x={278} y={150} width={18} height={44} rx={6} fill={k("#e8e0d2")} />
        <rect x={266} y={134} width={6} height={18} rx={2} fill={k(INK)} />
        <rect x={282} y={134} width={6} height={18} rx={2} fill={k(INK)} />
      </g>
      <Brazo k={k} d="M290 266 C284 246 276 226 268 212" manga="#3d6e9e" mano={[266, 206]} piel={piel} sombra={sombra} />
    </>
  );
};

const DIBUJO: React.FC<P>[] = [Chef, Mate, Ducha, Madruga, Musica, Cargador];

/** Ficha completa: fondo + personaje (o su silueta con «?»). Se dibuja dentro de un <svg> de 352×272. */
export const Roomie: React.FC<{ id: RoomieId; f: number; sil?: boolean }> = ({ id, f, sil }) => {
  const D = DIBUJO[id];
  const q = Math.sin(f / 7 + id) * 5;
  return (
    <g>
      <rect x={0} y={0} width={TW} height={TH} fill={sil ? SIL_BG : FONDO[id]} />
      <D f={f} sil={sil} />
      {sil ? (
        <text
          x={176}
          y={140}
          textAnchor="middle"
          fontFamily={DISPLAY}
          fontWeight={800}
          fontSize={112}
          fill="#fbeec3"
          transform={`rotate(${q} 176 104)`}
        >
          ?
        </text>
      ) : null}
    </g>
  );
};

