/**
 * Destacada «Cómo funciona» v5 (5 historias), en gramática de planos (src/hl/motion.tsx).
 * Guion v5 aprobado (produccion/HL/como-funciona/GUION_v5.md) y storyboard aprobado. Voz Santo (ElevenLabs) con tiempos
 * por palabra de Whisper (src/hl/voz.json). Cortes llevados al pulso de la música (110 BPM). Efectos CC0 de Freesound.
 * Capturas reales de staging (public/hl/c*.png), con sesión de usuario activo y sin difuminar nada (todo es ficticio); solo se ocultan contadores de búsqueda y el cupo.
 */
import type React from "react";
import { useId } from "react";
import { AbsoluteFill, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { BODY, C, DISPLAY } from "./kit";
import { audios, cue, pulso } from "./tiempos";
import { BrandMark } from "../ui";
import { Camara, Chip, ease, Empujon, Frase, Historia, INOUT, ORANGE, OUT, type Plano, pop, Puntero, SKY, Tilde, Ventana3D } from "./motion";
import { BRAND_ICON_PATHS } from "../brandIcon";
import { MARK_PATHS, MARK_VIEWBOX } from "./markPath";

const BASE = "#082a20";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------- Sonido ---------- */

/** Efectos: archivo, volumen y retardo de su pico (frames) para que el pico caiga en el frame pedido (sound-design §4.6). */
const FX = {
  whoosh: { src: "hl/sfx/fs-507466.mp3", vol: 0.32, lag: 9 },
  whoosh2: { src: "hl/sfx/fs-389590.mp3", vol: 0.9, lag: 3 },
  clic: { src: "hl/sfx/fs-629020.mp3", vol: 0.45, lag: 7 },
  campana: { src: "hl/sfx/fs-878601.mp3", vol: 0.7, lag: 4 },
  golpe: { src: "hl/sfx/fs-336495.mp3", vol: 1, lag: 1 },
} as const;
type Fx = keyof typeof FX;

const Sonido: React.FC<{ id: string; planos: Plano[]; fx: [Fx, number][] }> = ({ id, planos, fx }) => {
  const a = audios(id);
  // Un soplido por corte, alternando dos muestras para que no suene repetido (aesthetic-rules S2).
  const cortes: [Fx, number][] = planos.slice(1).map((p, k) => [k % 2 ? "whoosh2" : "whoosh", p.at + 5]);
  return (
    <>
      <Audio src={staticFile(a.musica)} volume={0.13} />
      <Sequence from={a.delay}>
        <Audio src={staticFile(a.voz)} volume={1} />
      </Sequence>
      {[...cortes, ...fx].map(([n, f], k) => {
        const s = FX[n];
        return (
          <Sequence key={k} from={Math.max(0, Math.round(f - s.lag))} durationInFrames={50}>
            <Audio src={staticFile(s.src)} volume={s.vol} />
          </Sequence>
        );
      })}
    </>
  );
};

/** Lleva los cortes de la historia al pulso de la música. */
const aTempo = (id: string, planos: Plano[]) => planos.map((p, k) => (k === 0 ? p : { ...p, at: pulso(id, p.at) }));


/* ---------- Piezas nuevas v5 ---------- */

/** Sello real de la web (components/brand/EsturedSeal.tsx, variant full, tone cream) con su animación «stamp» hecha por frame. */
const SelloWeb: React.FC<{ at: number; size: number; cx: number; cy: number }> = ({ at, size, cx, cy }) => {
  const f = useCurrentFrame();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const filterId = `seal-ink-${uid}`;
  const topId = `seal-top-${uid}`;
  const bottomId = `seal-bottom-${uid}`;
  const t = (f - at) / 26; // 0,85 s a 30 fps
  const K = [0, 0.42, 0.6, 0.8, 1];
  const eas = Easing.bezier(0.2, 0.8, 0.25, 1);
  const op = interpolate(t, K, [0, 1, 1, 1, 1], cl);
  const sc = interpolate(t, K, [1.9, 0.88, 1.05, 0.99, 1], { ...cl, easing: eas });
  const rot = interpolate(t, K, [-22, 2, -1, 0, 0], { ...cl, easing: eas });
  const vida = f > at + 26 ? Math.sin((f - at) / 17) * 2.2 : 0;
  return (
    <div style={{ position: "absolute", left: cx - size / 2, top: cy - size / 2, width: size, height: size, opacity: f < at ? 0 : op, transform: `scale(${sc}) rotate(${rot + vida}deg)` }}>
      <svg viewBox="0 0 200 200" width={size} height={size} style={{ color: C.paper }}>
        <defs>
          <filter id={filterId} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="warp" />
            <feDisplacementMap in="SourceGraphic" in2="warp" scale="3" result="wobbly" />
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" result="grain" />
            <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.9" result="holes" />
            <feComposite in="wobbly" in2="holes" operator="in" />
          </filter>
          <path id={topId} d="M 36 100 A 64 64 0 0 1 164 100" />
          <path id={bottomId} d="M 25 100 A 75 75 0 0 0 175 100" />
        </defs>
        <g filter={`url(#${filterId})`} fill="currentColor" transform="rotate(-10 100 100)">
          <circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" strokeWidth={5} />
          <circle cx="100" cy="100" r={87} fill="none" stroke="currentColor" strokeWidth={1.6} />
          <circle cx="100" cy="100" r="79" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <text fontFamily={DISPLAY} fontWeight="800" fontSize="15" letterSpacing="5" textAnchor="middle">
            <textPath href={`#${topId}`} startOffset="50%">
              ESTURED
            </textPath>
          </text>
          <text fontFamily={DISPLAY} fontWeight="800" fontSize="11" letterSpacing="2.2" textAnchor="middle">
            <textPath href={`#${bottomId}`} startOffset="50%">
              BUENOS AIRES
            </textPath>
          </text>
          <path d="M 25 100 l 2.6 5.4 5.9 .8 -4.3 4.1 1 5.8 -5.2 -2.8 -5.2 2.8 1 -5.8 -4.3 -4.1 5.9 -.8z" transform="translate(2 -9)" />
          <path d="M 25 100 l 2.6 5.4 5.9 .8 -4.3 4.1 1 5.8 -5.2 -2.8 -5.2 2.8 1 -5.8 -4.3 -4.1 5.9 -.8z" transform="translate(140 -9)" />
          <svg x="75" y="42" width="50" height="51.2" viewBox={MARK_VIEWBOX}>
            {MARK_PATHS.map((p) => (
              <path key={p.fill} d={p.d} fill="currentColor" fillRule="evenodd" />
            ))}
          </svg>
          <rect x="52" y="104" width="96" height="28" rx="3" fill="none" stroke="currentColor" strokeWidth="3.4" />
          <text x="100" y="125" fontFamily={DISPLAY} fontWeight="800" fontSize="19" textAnchor="middle" textLength="84" lengthAdjust="spacingAndGlyphs">
            VERIFICADA
          </text>
        </g>
      </svg>
    </div>
  );
};

/** Ondas que se expanden desde un punto (movimiento continuo). */
const Ondas: React.FC<{ at: number; x: number; y: number; r0: number; r1: number; every?: number; color?: string; until?: number; w?: number }> = ({ at, x, y, r0, r1, every = 36, color = C.gold, until, w = 6 }) => {
  const f = useCurrentFrame();
  return (
    <>
      {[0, 1, 2].map((k) => {
        const s = at + (k * every) / 3;
        if (f < s || (until !== undefined && f >= until)) return null;
        const p = ((f - s) % every) / every;
        const r = r0 + (r1 - r0) * Easing.out(Easing.cubic)(p);
        return <div key={k} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", border: `${w}px solid ${color}`, opacity: (1 - p) * 0.8 }} />;
      })}
    </>
  );
};

/** Mapa de Buenos Aires (1.1): arranca abierto y la cámara empuja hacia un grupo de pines; un pin pulsa. Unidades = captura a 2000 px de ancho. */
const MapaEmpuja: React.FC<{ to: number }> = ({ to }) => (
  <Camara
    src="hl/c11-mapa.png"
    srcW={2000}
    srcH={1393}
    view={{ cx: 540, cy: 1340, width: 1000, height: 696 }}
    paradas={[
      { at: 0, x: 1000, y: 697, w: 2000 },
      { at: 8, x: 1255, y: 640, w: 640 },
    ]}
    mov={to - 14}
  >
    <Ondas at={46} x={1345} y={600} r0={50} r1={150} every={30} color={ORANGE} w={6} />
    <Ondas at={46} x={1045} y={505} r0={50} r1={140} every={30} color={ORANGE} w={6} />
  </Camara>
);

/**
 * Imagen del plano 1.2 (muchas residencias en pocos días): búsqueda real de Google Maps con los datos de terceros difuminados
 * (c12-gmaps.png se genera desde c12-gmaps-raw.webp). Para cambiarla: poner el archivo en video/public/hl/ y reemplazar el nombre.
 */
export const IMG_12 = ["hl/c12-gmaps.png"];
const G = { w: 2000, h: 1409 }; // tamaño de la captura
const G_ASPECT = 1.05; // alto / ancho del recorte (la ventana no cambia de tamaño)
/** Recorrido de cámara: de la lista al mapa y de ahí a dos grupos de pines. Frames absolutos de la historia. */
const G_KEYS = [
  { f: 90, x: 20, y: 230, w: 960 }, // lista
  { f: 112, x: 20, y: 230, w: 960 },
  { f: 130, x: 990, y: 300, w: 980 }, // mapa entero
  { f: 152, x: 990, y: 300, w: 980 },
  { f: 168, x: 1000, y: 380, w: 560 }, // pines de Palermo
  { f: 196, x: 1000, y: 380, w: 560 },
  { f: 212, x: 1300, y: 650, w: 560 }, // pines del centro
  { f: 250, x: 1300, y: 650, w: 560 },
];
const G_PINES: { x: number; y: number; at: number }[] = [
  { x: 1048, y: 655, at: 134 },
  { x: 1214, y: 638, at: 138 },
  { x: 1375, y: 833, at: 142 },
  { x: 1590, y: 942, at: 146 },
  { x: 1385, y: 415, at: 150 },
  { x: 1137, y: 1012, at: 154 },
  { x: 1580, y: 1272, at: 158 },
  { x: 1896, y: 1042, at: 162 },
];
const gCam = (f: number) => {
  let k = 0;
  for (let i = 1; i < G_KEYS.length; i++) if (f >= G_KEYS[i].f) k = i;
  const a = G_KEYS[k];
  const b = G_KEYS[Math.min(k + 1, G_KEYS.length - 1)];
  const p = a === b ? 0 : ease(f, a.f, b.f, 0, 1, INOUT);
  const t = f - 90;
  const w = a.w + (b.w - a.w) * p;
  // deriva continua: la cámara nunca se queda quieta
  return { x: a.x + (b.x - a.x) * p + t * 0.45, y: a.y + (b.y - a.y) * p + t * 0.25, w: w * (1 - t * 0.0004) };
};
const MapasRecorre: React.FC = () => {
  const f = useCurrentFrame();
  const c = gCam(f);
  const prev = gCam(f - 1);
  const k = 980 / c.w;
  const vel = Math.hypot(c.x - prev.x, c.y - prev.y) * k + Math.abs(c.w - prev.w) * k;
  const blur = Math.min(7, Math.max(0, vel - 6) * 0.12);
  return (
    <Ventana3D src={IMG_12[0]} srcW={G.w} crop={{ x: c.x, y: c.y, w: c.w, h: c.w * G_ASPECT }} width={980} cx={540} cy={1230} rot={[5, -7, 1]} rot2={[3, 5, -1]} span={[90, 246]} blur={blur > 0.4 ? blur : undefined}>
      {G_PINES.map((p, i) => (
        <Ondas key={i} at={p.at} x={(p.x - c.x) * k} y={(p.y - c.y) * k - 12} r0={26} r1={90} every={30} color={ORANGE} w={5} />
      ))}
    </Ventana3D>
  );
};

/**
 * Ficha de residencia (1.4): una tarjeta grande por sección (recortes completos de la captura, public/hl/c14-N.png).
 * Cada una entra con un deslizamiento corto (8 cuadros, desenfoque leve) y deriva suave mientras queda quieta en encuadre.
 */
const FICHA_TARJETAS = [
  { src: "hl/c14-1.png", w: 1000, h: 239 }, // servicios (pills)
  { src: "hl/c14-2.png", w: 980, h: 721 }, // habitaciones y precio
  { src: "hl/c14-3.png", w: 980, h: 636 }, // condiciones de la reserva
  { src: "hl/c14-5.png", w: 980, h: 751 }, // comunidad
  { src: "hl/c14-6.png", w: 980, h: 569 }, // reglas de la casa
];
const FICHA_T0 = 436; // la primera tarjeta entra con el plano
const FICHA_PASO = 34; // 8 de corte + 26 quietos (0,87 s)
const FICHA_CORTE = 8;
export const FICHA_STARTS = FICHA_TARJETAS.map((_, k) => FICHA_T0 + k * FICHA_PASO);
const Ficha: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {FICHA_TARJETAS.map((t, k) => {
        const s0 = FICHA_STARTS[k];
        const s1 = FICHA_STARTS[k + 1];
        if (f < s0 - 1 || (s1 !== undefined && f >= s1 + FICHA_CORTE)) return null;
        const inn = k === 0 ? 1 : ease(f, s0, s0 + FICHA_CORTE, 0, 1, INOUT);
        const out = s1 === undefined ? 0 : ease(f, s1, s1 + FICHA_CORTE, 0, 1, INOUT);
        const dx = (1 - inn) * 360 - out * 360;
        const blur = (1 - inn) * 9 + out * 9;
        const d = Math.max(0, f - s0 - FICHA_CORTE);
        const sc = 1 + Math.min(d, 40) * 0.0012;
        const dy = -Math.min(d, 40) * 1.1;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: 540 - t.w / 2,
              top: 1230 - t.h / 2,
              width: t.w,
              height: t.h,
              borderRadius: 34,
              overflow: "hidden",
              background: C.paper,
              boxShadow: "0 60px 120px rgba(12,58,44,0.3), 0 12px 30px rgba(12,58,44,0.18)",
              opacity: 1 - out * 0.7,
              transform: `translate(${dx}px, ${dy}px) scale(${sc})`,
              filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined,
            }}
          >
            <Img src={staticFile(t.src)} style={{ width: t.w, height: t.h, display: "block" }} />
          </div>
        );
      })}
    </>
  );
};

/** Página de comunidad filtrada por «Doble» (2.1): la cámara baja a las habitaciones y se queda en una cama libre. Unidades = 2880 px. */
const Comunidad: React.FC<{ to: number }> = ({ to }) => (
  <Camara
    src="hl/c21-comunidad.png"
    srcW={2880}
    srcH={3020}
    view={{ cx: 540, cy: 1250, width: 1000, height: 1000 }}
    paradas={[
      { at: 0, x: 1440, y: 1000, w: 2700 },
      { at: 12, x: 1440, y: 1330, w: 2000 },
      { at: 36, x: 1100, y: 1310, w: 1450 },
      { at: to - 40, x: 730, y: 1340, w: 900 },
    ]}
    mov={9}
  >
    <Ondas at={to - 28} x={730} y={1420} r0={50} r1={150} every={30} color={C.gold} w={8} />
  </Camara>
);

/** Panel de la estudiante (3.2): la cámara baja a la línea de pasos y marca el paso actual. Unidades = 1170 px. */
const PanelPasos: React.FC<{ at: number }> = ({ at }) => (
  <Camara
    src="hl/c32-panel.png"
    srcW={1170}
    srcH={2400}
    view={{ cx: 540, cy: 1230, width: 800, height: 1100 }}
    paradas={[
      { at: 0, x: 585, y: 760, w: 1170 },
      { at: at + 8, x: 585, y: 1700, w: 1120 },
    ]}
    mov={14}
    rot={[4, -6]}
  >
    <Ondas at={at + 22} x={502} y={1618} r0={40} r1={110} every={30} color={ORANGE} w={5} />
  </Camara>
);

/** Vínculo familiar (3.3): «Vos» y «Tu familia» unidos por una línea, y debajo el panel «Tu llegada» con el checklist. */
const Vinculo: React.FC<{ at: number; une: number; panel: number }> = ({ at, une, panel }) => {
  const f = useCurrentFrame();
  const Y0 = 600;
  const Y1 = 750;
  const l = ease(f, une, une + 12, 0, 1, INOUT);
  const pulse = ease(f, une + 12, une + 36);
  const pill = (t: string, y: number, a: number, gold?: boolean) => (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, transform: "translateY(-50%)", display: "flex", justifyContent: "center" }}>
      <div style={{ ...pop(f, a), padding: "22px 60px", borderRadius: 999, fontFamily: DISPLAY, fontWeight: 800, fontSize: 80, letterSpacing: "-0.03em", whiteSpace: "nowrap", background: gold ? C.gold : C.paper, color: gold ? C.forestInk : C.ink }}>{t}</div>
    </div>
  );
  const p = pop(f, panel);
  const W = 600;
  const H = (W * 1120) / 780;
  return (
    <>
      <div style={{ position: "absolute", left: 537, top: Y0 + 44, width: 6, height: (Y1 - Y0 - 88) * l, borderRadius: 3, background: C.gold }} />
      <div style={{ position: "absolute", left: 540 - 40, top: (Y0 + Y1) / 2 - 40, width: 80, height: 80, borderRadius: 40, border: `5px solid ${C.gold}`, transform: `scale(${1 + pulse * 2})`, opacity: f > une + 12 ? 1 - pulse : 0 }} />
      {pill("Vos", Y0, at)}
      {pill("Tu familia", Y1, at + 5, true)}
      <div style={{ position: "absolute", left: 540 - W / 2, top: 850 + Math.sin(f / 12) * 14, width: W, height: H, borderRadius: 34, overflow: "hidden", boxShadow: "0 50px 100px rgba(0,0,0,.4)", opacity: p.opacity, filter: p.filter, transform: `${p.transform} rotate(${interpolate(f, [panel, panel + 140], [-4.5, 3.5], cl)}deg)` }}>
        <Img src={staticFile("hl/c33.png")} style={{ width: W, display: "block" }} />
      </div>
    </>
  );
};

/** Círculo de espera que gira y se resuelve en un tilde (2.3). */
const Espera: React.FC<{ at: number; fin: number; y: number; size: number }> = ({ at, fin, y, size }) => {
  const f = useCurrentFrame();
  const R = size / 2 - 14;
  const L = 2 * Math.PI * R;
  const out = ease(f, fin - 4, fin + 2, 1, 0);
  return (
    <>
      <div style={{ position: "absolute", left: 540 - size / 2, top: y - size / 2, width: size, height: size, ...pop(f, at), opacity: ease(f, at, at + 5) * out }}>
        <svg width={size} height={size} style={{ transform: `rotate(${f * 12}deg)` }}>
          <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke="rgba(255,253,248,.14)" strokeWidth={22} />
          <circle cx={size / 2} cy={size / 2} r={R} fill="none" stroke={C.gold} strokeWidth={22} strokeLinecap="round" strokeDasharray={`${L * 0.28} ${L}`} />
        </svg>
      </div>
      <div style={{ position: "absolute", left: 540 - size / 2, top: y - size / 2 }}>
        <Tilde at={fin} size={size} color={C.gold} fg={C.forestInk} ring />
      </div>
    </>
  );
};

/** Pago directo sin texto: del estudiante a la residencia, con un punto dorado que viaja (4.1). */
const Directo: React.FC<{ at: number; acepta: number; viaja: [number, number] }> = ({ at, acepta, viaja }) => {
  const f = useCurrentFrame();
  const Y0 = 620;
  const Y1 = 1280;
  const line = ease(f, at + 4, at + 18, 0, 1, INOUT);
  const t = ease(f, viaja[0], viaja[1], 0, 1, INOUT);
  const llega = ease(f, viaja[1], viaja[1] + 12);
  const circ = (y: number, a: number, icon: React.ReactNode, glow = 0) => (
    <div style={{ position: "absolute", left: 540 - 140, top: y - 140, width: 280, height: 280, borderRadius: "50%", background: C.paper, display: "grid", placeItems: "center", boxShadow: `0 0 ${glow * 120}px ${C.gold}, 0 30px 70px rgba(0,0,0,.35)`, ...pop(f, a) }}>
      {icon}
    </div>
  );
  const sv = { fill: "none", stroke: C.forest, strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <>
      <div style={{ position: "absolute", left: 537, top: Y0 + 140, width: 6, height: (Y1 - Y0 - 280) * line, borderRadius: 3, background: "rgba(255,253,248,.35)" }} />
      {f >= viaja[0] ? <div style={{ position: "absolute", left: 540 - 30, top: Y0 + 140 + (Y1 - Y0 - 280) * t - 30, width: 60, height: 60, borderRadius: 30, background: C.gold, boxShadow: `0 0 60px ${C.gold}`, opacity: 1 - llega }} /> : null}
      {circ(Y0, at, <svg width={150} height={150} viewBox="0 0 24 24"><circle cx={12} cy={8} r={3.6} {...sv} /><path d="M4.5 20c0-4 3.4-6.4 7.5-6.4s7.5 2.4 7.5 6.4" {...sv} /></svg>)}
      {circ(Y1, at + 5, <svg width={150} height={150} viewBox="0 0 24 24"><path d="M3.5 11 12 4l8.5 7M5.5 9.5V20h13V9.5M10 20v-5.5h4V20" {...sv} /></svg>, Math.sin(llega * Math.PI) * 0.8)}
      <Ondas at={acepta} x={540} y={Y1} r0={150} r1={330} every={30} until={acepta + 40} />
    </>
  );
};

/** Línea de tiempo real (captura) que se revela fila a fila (4.2). */
const Registro: React.FC<{ at: number; fin: number }> = ({ at, fin }) => {
  const f = useCurrentFrame();
  const W = 900;
  const H = (W * 700) / 780;
  const r = ease(f, at + 2, fin, 0, 1, INOUT);
  const p = pop(f, at);
  const ry = interpolate(f, [at, at + 100], [-12, 5], cl);
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2000 }}>
      <div style={{ position: "absolute", left: 540 - W / 2, top: 1130 - H / 2 + Math.sin(f / 14) * 8, width: W, height: H, opacity: p.opacity, filter: p.filter, transform: `rotateX(${interpolate(f, [at, at + 60], [12, 3], cl)}deg) rotateY(${ry}deg) ${p.transform}` }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 40, overflow: "hidden", boxShadow: "0 60px 120px rgba(0,0,0,.45)", clipPath: `inset(0 0 ${(1 - r) * 100}% 0)` }}>
          <Img src={staticFile("hl/c42.png")} style={{ width: W, display: "block" }} />
        </div>
        <div style={{ position: "absolute", left: 20, right: 20, top: r * H - 6, height: 12, borderRadius: 6, background: C.gold, boxShadow: `0 0 40px ${C.gold}`, opacity: r < 1 ? 1 : 0 }} />
      </div>
    </div>
  );
};

/** Botón real «Ya pagué» (captura) con el puntero que lo presiona (4.1). */
const YaPague: React.FC<{ at: number; click: number }> = ({ at, click }) => {
  const f = useCurrentFrame();
  const W = 900;
  const H = (W * 160) / 780;
  const p = pop(f, at);
  const press = f >= click - 2 && f < click + 10 ? Math.sin(((f - click + 2) / 12) * Math.PI) : 0;
  const z = ease(f, at, click, 1, 1.1, INOUT);
  return (
    <div style={{ position: "absolute", inset: 0, transformOrigin: "540px 1050px", transform: `scale(${z})` }}>
      <div style={{ position: "absolute", left: 540 - W / 2, top: 1050 - H / 2, width: W, height: H, borderRadius: 40, overflow: "hidden", boxShadow: "0 50px 110px rgba(0,0,0,.45)", opacity: p.opacity, filter: p.filter, transform: `${p.transform} scale(${1 - press * 0.05})` }}>
        <Img src={staticFile("hl/c41.png")} style={{ width: W, display: "block" }} />
      </div>
      <Puntero path={[{ f: at + 2, x: 880, y: 1500 }, { f: click - 3, x: 560, y: 1070 }]} clicks={[click]} size={88} />
    </div>
  );
};

/** Marco de celular con la página pública de verificación (5.2): nombre y número de comprobante tapados en la captura. */
const Telefono: React.FC<{ at: number; valido: number }> = ({ at, valido }) => {
  const f = useCurrentFrame();
  const p = pop(f, at);
  const SW = 640;
  const SH = (SW * 1230) / 780;
  const e = ease(f, at, at + 14);
  const burst = ease(f, valido, valido + 22);
  const k = SW / 780;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2200 }}>
      <div style={{ position: "absolute", left: 540 - SW / 2 - 40, top: 570 + (1 - e) * 500, width: SW + 80, height: SH + 80, borderRadius: 90, background: C.forestInk, border: "6px solid #3a5a4c", boxShadow: "0 60px 120px rgba(0,0,0,.5)", opacity: p.opacity, transform: `rotateX(${interpolate(f, [at, at + 70], [14, 3], cl)}deg) rotateY(${interpolate(f, [at, at + 70], [-12, -3], cl)}deg)` }}>
        <div style={{ position: "absolute", left: 40, top: 40, width: SW, height: SH, borderRadius: 54, overflow: "hidden", background: C.cream }}>
          <Img src={staticFile("hl/c52-verif.png")} style={{ width: SW, display: "block" }} />
          <div style={{ position: "absolute", left: 445 * k - 14, top: 336 * k - 8, width: 105 * k + 28, height: 40 * k + 16, borderRadius: 999, border: `5px solid ${C.gold}`, transform: `scale(${1 + burst * 0.9})`, opacity: f < valido ? 0 : 1 - burst }} />
        </div>
        <div style={{ position: "absolute", left: 40 + 445 * k + 105 * k - 40, top: 40 + 336 * k - 90, display: "flex", alignItems: "center", gap: 14, padding: "14px 34px 14px 18px", borderRadius: 999, background: C.mint, color: "#0f4d39", fontFamily: BODY, fontWeight: 700, fontSize: 56, boxShadow: "0 24px 60px rgba(0,0,0,.35)", ...pop(f, valido) }}>
          <Tilde at={valido + 2} size={60} />
          Válido
        </div>
      </div>
    </div>
  );
};

/** Fila «Fee EstuRed» del panel: queda en espera y se confirma al final (5.3). */
/** Reservada para la destacada «Costos». */
export const FilaFee: React.FC<{ at: number; conf: number }> = ({ at, conf }) => {
  const f = useCurrentFrame();
  const p = pop(f, at);
  const ok = ease(f, conf, conf + 8);
  return (
    <div style={{ position: "absolute", left: 90, width: 900, top: 1020 + Math.sin(f / 15) * 8, height: 190, borderRadius: 40, background: C.paper, boxShadow: `0 40px 100px rgba(0,0,0,.4), 0 0 ${ok * 90}px ${C.gold}`, display: "flex", alignItems: "center", gap: 36, paddingLeft: 48, boxSizing: "border-box", opacity: p.opacity, filter: p.filter, transform: p.transform }}>
      <div style={{ position: "relative", width: 100, height: 100, flex: "none" }}>
        <svg width={100} height={100} style={{ position: "absolute", inset: 0, transform: `rotate(${f * 4}deg)`, opacity: 1 - ok }}>
          <circle cx={50} cy={50} r={44} fill="none" stroke="#ded4c2" strokeWidth={7} strokeDasharray="14 12" />
        </svg>
        {f >= conf ? <div style={{ position: "absolute", inset: 0 }}><Tilde at={conf} size={100} ring /></div> : null}
      </div>
      <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 64, color: C.ink }}>Fee EstuRed</div>
      <div style={{ fontFamily: BODY, fontWeight: 500, fontSize: 46, color: C.muted, opacity: ok }}>Listo</div>
    </div>
  );
};

/** Panel de filtros de /search, rehecho: barrio, universidad y presupuesto. La cámara pasa por cada sección. */
const Filtros: React.FC<{ at: number; barrio: number; uni: number; plata: number }> = ({ at, barrio, uni, plata }) => {
  const f = useCurrentFrame();
  const p = pop(f, at);
  const bars = [8, 9, 46, 22, 19, 19, 12, 20, 15, 11, 4, 13, 16, 12, 11];
  const lo = ease(f, plata + 6, plata + 26, 0, 0.13, INOUT);
  const hi = ease(f, plata + 6, plata + 26, 1, 0.66, INOUT);
  const TW = 780;
  // Foco de cámara: sección activa (barrio 0, universidad 1, presupuesto 2).
  const foco = ease(f, uni - 4, uni + 8, 0, 1, INOUT) + ease(f, plata - 4, plata + 8, 0, 1, INOUT);
  const ys = [820, 1130, 1450];
  const fy = ys[0] + (ys[1] - ys[0]) * Math.min(1, foco) + (ys[2] - ys[1]) * Math.max(0, foco - 1);
  const titulo = (t: string) => <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 52, color: C.ink, marginBottom: 26 }}>{t}</div>;
  return (
    <div style={{ position: "absolute", inset: 0, transformOrigin: `540px ${fy}px`, transform: `translateY(${(1100 - fy) * 0.42}px) scale(1.1)` }}>
      <div style={{ position: "absolute", inset: 0, perspective: 2000 }}>
        <div style={{ position: "absolute", left: 50, width: 980, top: 700, padding: "60px 64px", boxSizing: "border-box", borderRadius: 40, background: C.paper, boxShadow: "0 60px 120px rgba(12,58,44,0.22)", opacity: p.opacity, filter: p.filter, transform: `rotateX(8deg) rotateY(${interpolate(f, [at, at + 80], [-10, -3])}deg) ${p.transform}`, display: "flex", flexDirection: "column", gap: 70 }}>
          <div>
            {titulo("Barrio")}
            <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
              <Chip label="Palermo" on={barrio + 2} size={44} />
              <Chip label="Recoleta" size={44} dim={barrio + 2} />
              <Chip label="Balvanera" size={44} dim={barrio + 2} />
            </div>
          </div>
          <div>
            {titulo("Universidad cercana")}
            <Chip label="UBA - Facultad de Derecho" on={uni + 2} size={44} />
          </div>
          <div>
            {titulo("Presupuesto mensual")}
            <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 220, paddingLeft: 20 }}>
              {bars.map((b, i) => {
                const x = (i + 0.5) / bars.length;
                return <div key={i} style={{ width: 44, height: b * 4.4, borderRadius: 6, background: x >= lo && x <= hi ? C.forest : "#cfe3d8" }} />;
              })}
            </div>
            <div style={{ position: "relative", height: 70, marginLeft: 20, width: TW }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 31, height: 8, borderRadius: 4, background: "#cfe3d8" }} />
              <div style={{ position: "absolute", left: lo * TW, width: (hi - lo) * TW, top: 31, height: 8, borderRadius: 4, background: C.forest }} />
              {[lo, hi].map((v, i) => (
                <div key={i} style={{ position: "absolute", left: v * TW - 34, top: 1, width: 68, height: 68, borderRadius: 34, background: C.paper, border: `8px solid ${C.forest}`, boxShadow: "0 8px 18px rgba(12,58,44,.25)" }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


/**
 * Cierre de marca (ui-to-brand-morph, variante icon-flip-bloom de video-shotcraft): el tilde se balancea,
 * se aplana hasta una línea, del otro lado sale el ícono de EstuRed con rebote y el nombre cae letra por letra.
 */
const Morph: React.FC<{ at: number; y: number; tildeAt?: number }> = ({ at, y, tildeAt }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f - at;
  const rot = interpolate(t, [0, 2, 4, 6, 8], [0, -12, 14, -18, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const flat = interpolate(t, [8, 13], [1, 0.04], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const bloom = 0.04 + 0.96 * spring({ frame: t - 13, fps, config: { damping: 11, stiffness: 130 } });
  const icon = t >= 13;
  const ICON = 210;
  const WM = 128;
  const left = interpolate(t, [22, 32], [0, -270], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: OUT });
  const letras = "EstuRed".split("");
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y - ICON / 2, height: ICON }}>
      <div style={{ position: "absolute", left: 540 - ICON / 2 + left, top: 0, width: ICON, height: ICON, transform: `rotate(${rot}deg) scaleX(${icon ? bloom : flat})`, transformOrigin: "50% 78%" }}>
        {icon ? (
          <svg width={ICON} height={ICON} viewBox="0 0 512 512">
            {BRAND_ICON_PATHS.map((p) => (
              <path key={p.fill} fill={p.fill} fillRule="evenodd" d={p.d} />
            ))}
          </svg>
        ) : (
          <Tilde at={tildeAt ?? at - 14} size={ICON} color={C.gold} fg={C.forestInk} />
        )}
      </div>
      <div style={{ position: "absolute", left: 540 - ICON / 2 + left + ICON + 36, top: ICON / 2 - WM * 0.62, display: "flex", fontFamily: DISPLAY, fontWeight: 800, fontSize: WM, letterSpacing: "-0.02em", lineHeight: 1 }}>
        {letras.map((ch, i) => {
          const e = ease(f, at + 24 + i * 2.6, at + 36 + i * 2.6);
          return (
            <span key={i} style={{ display: "inline-block", color: i >= 4 ? "rgba(255,253,248,.62)" : C.paper, opacity: e, transform: `scale(${1.9 - 0.9 * e})`, transformOrigin: "50% 100%", filter: e < 0.98 ? `blur(${(1 - e) * 14}px)` : undefined }}>
              {ch}
            </span>
          );
        })}
      </div>
    </div>
  );
};


/** Opción de habitación (formulario de solicitud). `sel` = frame en que queda elegida. */
const Opcion: React.FC<{ label: string; sel?: number; at: number; y: number }> = ({ label, sel, at, y }) => {
  const f = useCurrentFrame();
  const s = sel !== undefined ? ease(f, sel, sel + 6) : 0;
  const p = pop(f, at);
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        width: 920,
        top: y,
        padding: "56px 60px",
        borderRadius: 38,
        background: C.paper,
        border: `${4 + s * 3}px solid ${s > 0.5 ? C.forest : "#e8e0d2"}`,
        boxShadow: `0 ${30 + s * 30}px ${70 + s * 40}px rgba(12,58,44,${0.14 + s * 0.12})`,
        display: "flex",
        flexDirection: "column",
        gap: 26,
        opacity: p.opacity,
        filter: p.filter,
        transform: `${p.transform} scale(${1 + s * 0.04})`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <div style={{ width: 64, height: 64, borderRadius: 32, border: `5px solid ${s > 0.5 ? C.forest : "#8f836c"}`, display: "grid", placeItems: "center" }}>
          <div style={{ width: 34, height: 34, borderRadius: 17, background: C.forest, transform: `scale(${s})` }} />
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 84, color: C.ink }}>{label}</div>
      </div>
      <div style={{ alignSelf: "flex-start", marginLeft: 94, background: SKY.bg, color: SKY.fg, fontFamily: BODY, fontWeight: 600, fontSize: 44, padding: "12px 28px", borderRadius: 999 }}>
        Disponibilidad informada
      </div>
    </div>
  );
};

/**
 * Tarjeta «Tu solicitud de reserva» (ficha de la residencia), rehecha sin montos.
 * La cámara se acerca al botón mientras llega el puntero; al tocarlo pasa a «Solicitud enviada».
 */
const Solicitud: React.FC<{ at: number; click: number; listo: number }> = ({ at, click, listo }) => {
  const f = useCurrentFrame();
  const press = f >= click - 2 && f < click + 8 ? Math.sin(((f - click + 2) / 10) * Math.PI) : 0;
  const ok = ease(f, listo, listo + 8);
  const p = pop(f, at);
  const z = ease(f, at + 4, click, 1, 1.12, INOUT) + ease(f, click, listo + 30, 0, 0.05);
  const L = 100;
  const IW = 880;
  return (
    <div style={{ position: "absolute", inset: 0, transformOrigin: "540px 1360px", transform: `translateY(230px) scale(${z})` }}>
      <div style={{ position: "absolute", inset: 0, perspective: 2000 }}>
        <div style={{ position: "absolute", inset: 0, opacity: p.opacity, filter: p.filter, transform: `rotateX(${interpolate(f, [at, click], [12, 3], { extrapolateRight: "clamp" })}deg) rotateY(-6deg) ${p.transform}` }}>
          <div style={{ position: "absolute", left: 50, width: 980, top: 280, height: 1000, borderRadius: 40, background: C.paper, boxShadow: "0 60px 120px rgba(12,58,44,0.22)" }} />
          <div style={{ position: "absolute", left: L, width: IW, top: 330, height: 150, borderRadius: 28, background: C.forestInk, display: "flex", alignItems: "center", padding: "0 48px", fontFamily: BODY, fontWeight: 600, fontSize: 50, color: C.paper, boxSizing: "border-box" }}>
            Palermo, verificada en persona
          </div>
          <div style={{ position: "absolute", left: L, top: 530, fontFamily: DISPLAY, fontWeight: 800, fontSize: 78, letterSpacing: "-0.03em", color: C.ink }}>Tu solicitud de reserva</div>
          <div style={{ position: "absolute", left: L, width: IW, top: 670, height: 150, borderRadius: 28, background: C.cream2, display: "flex", alignItems: "center", gap: 30, padding: "0 44px", boxSizing: "border-box", fontFamily: BODY, fontWeight: 700, fontSize: 60, color: C.ink }}>
            <svg width={70} height={70} viewBox="0 0 24 24"><path d="M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5M7 11.5a1.5 1.5 0 1 0 0-.01" fill="none" stroke={C.forest} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></svg>
            Individual
          </div>
          <div style={{ position: "absolute", left: L, width: IW, top: 880, display: "flex", alignItems: "center", gap: 28, fontFamily: BODY, fontWeight: 500, fontSize: 44, color: C.ink }}>
            <div style={{ width: 64, height: 64, flex: "none", borderRadius: 12, background: C.forest, display: "grid", placeItems: "center" }}>
              <svg width={44} height={44} viewBox="0 0 24 24"><path d="M5 12.5 L10 17 L19 7.5" fill="none" stroke={C.paper} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
            Leí y acepto el reglamento de la residencia.
          </div>
          <div
            style={{
              position: "absolute",
              left: L,
              width: IW,
              top: 1040,
              height: 180,
              borderRadius: 999,
              background: ok > 0.5 ? C.forest : ORANGE,
              boxShadow: `0 30px 70px ${ok > 0.5 ? "rgba(31,125,92,.45)" : "rgba(192,82,29,.45)"}`,
              display: "grid",
              placeItems: "center",
              transform: `scale(${1 - press * 0.05})`,
            }}
          >
            <div style={{ gridArea: "1/1", fontFamily: BODY, fontWeight: 700, fontSize: 60, color: C.paper, opacity: 1 - ok, transform: `translateY(${-ok * 40}px)` }}>
              Enviar solicitud de reserva
            </div>
            <div style={{ gridArea: "1/1", display: "flex", alignItems: "center", gap: 24, fontFamily: BODY, fontWeight: 700, fontSize: 60, color: C.paper, opacity: ok, transform: `translateY(${(1 - ok) * 40}px)` }}>
              <Tilde at={listo + 2} size={74} color={C.paper} fg={C.forest} />
              Solicitud enviada
            </div>
          </div>
        </div>
      </div>
      <Puntero path={[{ f: at + 2, x: 880, y: 1560 }, { f: click - 3, x: 640, y: 1150 }]} clicks={[click]} size={74} />
    </div>
  );
};


/** Línea de estado del panel («Cómo viene la solicitud»). `done[k]` = frame en que la fila k queda lista (-1 = pendiente). */
const PASOS = ["Solicitud enviada", "Contacto con la residencia", "Pago a la residencia", "Fee EstuRed", "Reserva confirmada"];
const Linea: React.FC<{ at: number; done: number[]; focus?: number; zoom?: [number, number, number]; ring?: number }> = ({ at, done, focus, zoom, ring }) => {
  const f = useCurrentFrame();
  const p = pop(f, at);
  const ROW = 168;
  const top0 = 640;
  const z = zoom ? ease(f, zoom[0], zoom[1], 1, zoom[2], INOUT) : 1;
  const fy = focus !== undefined ? top0 + focus * ROW + 50 : 960;
  return (
    <div style={{ position: "absolute", inset: 0, transformOrigin: `540px ${fy}px`, transform: `scale(${z})` }}>
      <div style={{ position: "absolute", inset: 0, perspective: 2000 }}>
        <div style={{ position: "absolute", inset: 0, opacity: p.opacity, filter: p.filter, transform: `rotateX(${interpolate(f, [at, at + 60], [12, 5])}deg) rotateY(${interpolate(f, [at, at + 60], [-10, -3])}deg) ${p.transform}` }}>
          <div style={{ position: "absolute", left: 50, width: 980, top: 470, height: 1060, borderRadius: 40, background: C.paper, boxShadow: "0 60px 120px rgba(12,58,44,0.22)" }} />
          <div style={{ position: "absolute", left: 110, top: 520, fontFamily: DISPLAY, fontWeight: 800, fontSize: 64, letterSpacing: "-0.03em", color: C.ink }}>Cómo viene la solicitud</div>
          {PASOS.map((t, k) => {
            const d = done[k];
            const listo = d >= 0 && f >= d;
            const hl = focus === k ? ease(f, d, d + 10) : 0;
            return (
              <div key={k} style={{ position: "absolute", left: 90, width: 900, top: top0 + k * ROW, height: 120, borderRadius: 28, background: `rgba(226,241,234,${hl})`, display: "flex", alignItems: "center", gap: 34, paddingLeft: 24, boxSizing: "border-box" }}>
                {k < PASOS.length - 1 ? <div style={{ position: "absolute", left: 66, top: 106, width: 6, height: ROW - 92, borderRadius: 3, background: listo ? C.forest : "#e8e0d2" }} /> : null}
                <div style={{ position: "relative", width: 90, height: 90, flex: "none" }}>
                  <div style={{ position: "absolute", inset: 0, borderRadius: 45, border: "6px solid #ded4c2", boxSizing: "border-box" }} />
                  {d >= 0 ? <div style={{ position: "absolute", inset: 0 }}><Tilde at={d} size={90} ring={ring === k} /></div> : null}
                </div>
                <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 52, color: listo || d < 0 ? C.ink : C.ink, opacity: d >= 0 || k === 0 ? 1 : 0.5 }}>{t}</div>
                <div style={{ fontFamily: BODY, fontWeight: 500, fontSize: 40, color: C.muted, opacity: listo ? ease(f, d + 4, d + 12) : 0 }}>Listo</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/** Aviso que sube desde abajo (toast). */
const Aviso: React.FC<{ at: number; text: string }> = ({ at, text }) => {
  const f = useCurrentFrame();
  const e = ease(f, at, at + 12);
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 1340, transform: `translateY(${(1 - e) * 260}px)`, opacity: e, display: "flex", alignItems: "center", gap: 30, padding: "40px 48px", borderRadius: 34, background: "#124a39", boxShadow: "0 30px 70px rgba(0,0,0,.35)" }}>
      <Tilde at={at + 6} size={84} color={C.gold} fg={C.forestInk} />
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 50, color: C.paper }}>{text}</div>
        <div style={{ fontFamily: BODY, fontWeight: 500, fontSize: 40, color: "rgba(255,253,248,.7)" }}>Listo</div>
      </div>
    </div>
  );
};


/** Recorte de la captura en píxeles nítidos (para el QR). */
const Recorte: React.FC<{ src: string; crop: { x: number; y: number; w: number; h: number }; size: number }> = ({ src, crop, size }) => {
  const k = size / crop.w;
  return (
    <div style={{ position: "relative", width: size, height: crop.h * k, overflow: "hidden" }}>
      <Img src={staticFile(src)} style={{ position: "absolute", left: -crop.x * k, top: -crop.y * k, width: 2880 * k, imageRendering: "pixelated" }} />
    </div>
  );
};


/** Comprobante de reserva confirmada, rehecho sin montos ni nombres. */
const Comprobante: React.FC<{ at: number; valido: number; qr: number; top?: number }> = ({ at, valido, qr, top = 430 }) => {
  const f = useCurrentFrame();
  const p = pop(f, at);
  const filas = [
    ["Tipo de habitación", "Individual"],
    ["Duración inicial", "6 meses"],
  ];
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2000 }}>
      <div style={{ position: "absolute", left: 50, width: 980, top, height: 1160, borderRadius: 40, background: C.paper, boxShadow: "0 60px 120px rgba(12,58,44,0.22)", opacity: p.opacity, filter: p.filter, transform: `rotateX(${interpolate(f, [at, at + 50], [22, 8])}deg) rotateY(${interpolate(f, [at, at + 50], [-22, -8])}deg) rotateZ(${interpolate(f, [at, at + 50], [5, 2])}deg) ${p.transform}`, padding: "70px 64px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 34 }}>
        <BrandMark size={84} />
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 82, lineHeight: 1, letterSpacing: "-0.03em", color: C.ink }}>Comprobante de Reserva Confirmada</div>
        <div style={{ alignSelf: "flex-start", ...pop(f, valido), display: "flex", alignItems: "center", gap: 16, padding: "14px 34px 14px 18px", borderRadius: 999, background: C.mint, color: "#0f4d39", fontFamily: BODY, fontWeight: 700, fontSize: 52 }}>
          <Tilde at={valido + 2} size={56} />
          Válido
        </div>
        <div style={{ marginTop: 20, display: "flex", flexDirection: "column" }}>
          {filas.map(([a, b]) => (
            <div key={a} style={{ display: "flex", justifyContent: "space-between", padding: "30px 0", borderBottom: "3px solid #e8e0d2", fontFamily: BODY, fontSize: 46 }}>
              <span style={{ color: C.muted }}>{a}</span>
              <span style={{ color: C.ink, fontWeight: 600 }}>{b}</span>
            </div>
          ))}
        </div>
        <div style={{ alignSelf: "center", marginTop: 10, padding: 22, borderRadius: 30, background: C.paper, border: "3px solid #e8e0d2", ...pop(f, qr) }}>
          <Recorte src="hl/K10.png" crop={{ x: 1114, y: 1830, w: 204, h: 204 }} size={250} />
        </div>
      </div>
    </div>
  );
};



/* ---------- 1. El problema y la solución ---------- */

const Como1: React.FC = () => {
  const id = "como-1";
  const w = (s: string, i: number) => cue(id, s, i);
  const planos = aTempo(id, [
    {
      at: 0,
      bg: "claro",
      exit: "in",
      drift: 0.02,
      render: () => (
        <>
          <MapaEmpuja to={88} />
          <Frase lines={[["desde"], ["lejos"]]} at={[w("s11", 3), w("s11", 4)]} size={230} y={500} hl={[1]} track={1} />
        </>
      ),
    },
    {
      at: 90,
      bg: "oscuro",
      exit: "up",
      drift: 0.02,
      render: () => (
        <>
          <MapasRecorre />
          <Frase lines={[["muchas", "residencias"]]} at={[w("s12", 2), w("s12", 3)]} size={92} y={330} dark />
          <Frase lines={[["pocos", "días"]]} at={[w("s12", 5), w("s12", 6)]} size={150} y={470} dark hl={[0, 1]} />
        </>
      ),
    },
    {
      at: 236,
      bg: "oscuro",
      exit: "left",
      drift: 0.06,
      render: () => (
        <>
          <Ondas at={266} x={540} y={1060} r0={330} r1={560} every={42} />
          <Empujon at={264} cx={540} cy={1060}>
            <SelloWeb at={252} size={640} cx={540} cy={1060} />
          </Empujon>
          <Frase lines={[["ya", "visitamos"], ["cada", "una"]]} at={[w("s13", 3), w("s13", 4), w("s13", 5), w("s13", 6)]} size={120} y={470} dark hl={[1]} />
        </>
      ),
    },
    {
      at: 350,
      bg: "claro",
      exit: "up",
      drift: 0.02,
      render: () => <Filtros at={352} barrio={w("s14", 2)} uni={w("s14", 3)} plata={w("s14", 5)} />,
    },
    {
      at: 436,
      bg: "claro",
      drift: 0.01,
      render: () => (
        <>
          <Ficha />
          <Frase lines={[["en", "un"], ["solo", "lugar"]]} at={[w("s14", 9), w("s14", 10), w("s14", 11), w("s14", 12)]} size={150} y={400} hl={[3]} under={3} />
        </>
      ),
    },
  ] as Plano[]);
  return (
    <AbsoluteFill>
      <Historia planos={planos} base={BASE} />
      <Sonido id={id} planos={planos} fx={[["golpe", 263], ["campana", 272], ["clic", w("s14", 2) + 2], ["clic", w("s14", 3) + 2], ...FICHA_STARTS.slice(1).map((st): [Fx, number] => ["whoosh", st + 2])]} />
    </AbsoluteFill>
  );
};

/* ---------- 2. Elegir y solicitar ---------- */

const Como2: React.FC = () => {
  const id = "como-2";
  const w = (s: string, i: number) => cue(id, s, i);
  const hab = w("s22", 2);
  const planos = aTempo(id, [
    {
      at: 0,
      bg: "claro",
      exit: "up",
      drift: 0.02,
      render: () => (
        <>
          <Comunidad to={104} />
          <Frase lines={[["tus", "compañeros"]]} at={[w("s21", 8), w("s21", 9)]} size={120} y={340} hl={[1]} />
        </>
      ),
    },
    {
      at: 108,
      bg: "claro",
      exit: "in",
      render: (f) => (
        <div style={{ position: "absolute", inset: 0, perspective: 2000 }}>
          <div style={{ position: "absolute", inset: 0, transform: `rotateX(10deg) rotateY(${interpolate(f, [108, 150], [-14, -6], cl)}deg)` }}>
            <Opcion label="Individual" at={110} y={560} sel={hab + 6} />
            <Opcion label="Doble" at={114} y={950} />
          </div>
          <Puntero path={[{ f: 112, x: 860, y: 1500 }, { f: hab + 2, x: 220, y: 680 }]} clicks={[hab + 6]} />
        </div>
      ),
    },
    {
      at: 144,
      bg: "claro",
      exit: "up",
      drift: 0.04,
      render: () => (
        <>
          <Solicitud at={146} click={178} listo={186} />
          <Frase lines={[["Enviá", "tu", "solicitud"]]} at={[w("s22", 4), w("s22", 5), w("s22", 6)]} size={100} y={345} hl={[2]} />
        </>
      ),
    },
    {
      at: 194,
      bg: "oscuro",
      drift: 0.04,
      render: () => (
        <>
          <Ondas at={198} x={540} y={1000} r0={160} r1={460} every={30} until={252} />
          <Espera at={196} fin={252} y={1000} size={300} />
          <Ondas at={258} x={540} y={1425} r0={120} r1={440} every={40} w={4} />
          <Aviso at={254} text="Contacto con la residencia" />
          <Frase lines={[["y", "listo"]]} at={[w("s23", 6), w("s23", 7)]} size={240} y={560} dark hl={[1]} under={1} />
        </>
      ),
    },
  ] as Plano[]);
  return (
    <AbsoluteFill>
      <Historia planos={planos} base={BASE} />
      <Sonido id={id} planos={planos} fx={[["clic", hab + 6], ["clic", 178], ["campana", 254]]} />
    </AbsoluteFill>
  );
};

/* ---------- 3. Seguir el proceso ---------- */

const Como3: React.FC = () => {
  const id = "como-3";
  const w = (s: string, i: number) => cue(id, s, i);
  const planos = aTempo(id, [
    {
      at: 0,
      bg: "claro",
      exit: "up",
      drift: 0.04,
      render: () => (
        <>
          <Linea at={2} done={[0, 52, -1, -1, -1]} focus={1} ring={1} zoom={[6, 44, 1.1]} />
          <Frase lines={[["siempre"]]} at={[w("s31", 3)]} size={230} y={350} hl={[0]} under={0} />
        </>
      ),
    },
    {
      at: 82,
      bg: "claro",
      exit: "left",
      drift: 0.1,
      render: () => (
        <>
          <PanelPasos at={84} />
          <Frase lines={[["cada", "paso"]]} at={[w("s32", 1), w("s32", 2)]} size={170} y={400} hl={[1]} />
        </>
      ),
    },
    {
      at: 140,
      bg: "oscuro",
      drift: 0.03,
      render: () => (
        <>
          <Ondas at={150} x={540} y={1100} r0={200} r1={600} every={48} w={4} />
          <Vinculo at={146} une={w("s33", 8)} panel={160} />
          <Frase lines={[["te", "acompaña"]]} at={[w("s33", 9), w("s33", 10)]} size={150} y={340} dark hl={[1]} under={1} />
        </>
      ),
    },
  ] as Plano[]);
  return (
    <AbsoluteFill>
      <Historia planos={planos} base={BASE} />
      <Sonido id={id} planos={planos} fx={[["clic", 52], ["campana", w("s33", 8) + 12]]} />
    </AbsoluteFill>
  );
};

/* ---------- 4. Pagar ---------- */

const Como4: React.FC = () => {
  const id = "como-4";
  const w = (s: string, i: number) => cue(id, s, i);
  const planos = aTempo(id, [
    {
      at: 0,
      bg: "oscuro",
      exit: "up",
      drift: 0.05,
      render: () => <Directo at={4} acepta={w("s41", 3)} viaja={[w("s41", 5), w("s41", 6) + 18]} />,
    },
    {
      at: 84,
      bg: "oscuro",
      exit: "left",
      drift: 0.02,
      render: () => (
        <>
          <YaPague at={86} click={110} />
          <Frase lines={[["informás"], ["el", "pago"]]} at={[w("s41", 8), w("s41", 9), w("s41", 10)]} size={150} y={440} dark hl={[2]} />
          <div style={{ position: "absolute", left: 540 - 100, top: 1330 }}>
            <Tilde at={114} size={200} color={C.gold} fg={C.forestInk} ring />
          </div>
        </>
      ),
    },
    {
      at: 122,
      bg: "oscuro",
      drift: 0.03,
      render: () => (
        <>
          <Registro at={124} fin={176} />
          <Frase lines={[["registrado"]]} at={[w("s42", 3)]} size={170} y={400} dark hl={[0]} under={0} />
        </>
      ),
    },
  ] as Plano[]);
  return (
    <AbsoluteFill>
      <Historia planos={planos} base={BASE} />
      <Sonido id={id} planos={planos} fx={[["clic", 110], ["campana", w("s42", 3) + 8]]} />
    </AbsoluteFill>
  );
};

/* ---------- 5. Comprobante y cierre ---------- */

const Como5: React.FC = () => {
  const id = "como-5";
  const w = (s: string, i: number) => cue(id, s, i);
  const cierre = 234;
  const planos = aTempo(id, [
    {
      at: 0,
      bg: "claro",
      exit: "up",
      drift: 0.03,
      render: () => (
        <>
          <Comprobante at={2} valido={w("s51", 4) + 4} qr={68} top={520} />
          <Frase lines={[["QR"]]} at={[w("s51", 6)]} size={200} y={380} hl={[0]} />
        </>
      ),
    },
    {
      at: 90,
      bg: "claro",
      exit: "in",
      drift: 0.02,
      render: () => (
        <>
          <Telefono at={92} valido={124} />
          <Frase lines={[["que", "cualquiera"], ["puede", "verificar."]]} at={[w("s52", 0), w("s52", 1), w("s52", 2), w("s52", 3)]} size={104} y={395} hl={[3]} />
        </>
      ),
    },
    {
      at: 146,
      bg: "oscuro",
      drift: 0.03,
      render: (f) => (
        <>
          <Ondas at={152} x={540} y={760} r0={110} r1={330} every={36} until={cierre} />
          <Ondas at={282} x={540} y={760} r0={150} r1={470} every={48} w={4} />
          <Morph at={cierre} tildeAt={148} y={760} />
          <div style={{ opacity: ease(f, cierre - 8, cierre, 1, 0) }}>
            <Frase lines={[["seguridad"], ["y", "confianza"]]} at={[w("s54", 4), w("s54", 5), w("s54", 6)]} size={150} y={1130} dark hl={[2]} />
          </div>
          <Frase lines={[["Sumate", "antes"], ["de", "la", "apertura"]]} at={[w("s55", 0), w("s55", 1), w("s55", 2), w("s55", 3), w("s55", 4)]} size={124} y={1130} dark hl={[4]} under={4} />
        </>
      ),
    },
  ] as Plano[]);
  return (
    <AbsoluteFill>
      <Historia planos={planos} base={BASE} />
      <Sonido id={id} planos={planos} fx={[["campana", 126], ["whoosh2", cierre + 8], ["golpe", cierre + 13]]} />
    </AbsoluteFill>
  );
};

export const COMO: { id: string; component: React.FC }[] = [
  { id: "como-1", component: Como1 },
  { id: "como-2", component: Como2 },
  { id: "como-3", component: Como3 },
  { id: "como-4", component: Como4 },
  { id: "como-5", component: Como5 },
];
