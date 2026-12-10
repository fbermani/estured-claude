/**
 * Reel R2 «¿Cómo sabés que existe?» (familias). 1080×1920, 30 fps, 24,5 s. Guion: marketing/instagram/produccion/R2/guion.md.
 * 1) Noche: un anuncio genérico y «Reservás un lugar que nunca viste» → la foto se pixela: «¿Cómo sabés que existe?».
 * 2) Sello «Residencia verificada» y las tres verificaciones, una a una, cada una con su sellito.
 * 3) Recorrido de la ficha real (demo) en cuatro cortes: cómo es, qué incluye, reglas, dónde está.
 * 4) «Cómo viene la solicitud»: cada paso a la vista.  5) Cierre: «Elegí sabiendo».
 * Capturas de la demo (residencia ficticia, fotos de stock con licencia). Zona segura: y 250–1600, x ≤ 960.
 */
import type React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { Sonido } from "./r2/sonido";
import { BODY, C, DISPLAY } from "../hl/kit";
import { BrandMark } from "../ui";
import { BRAND_ICON_PATHS } from "../brandIcon";
import { Claro, ease, INOUT, Oscuro } from "../hl/motion";

export const R2_DURACION = 846;
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const CX = 510;

/* ---------------- Utilidades ---------------- */
const pop = (f: number, at: number) =>
  spring({ frame: f - at, fps: 30, config: { damping: 13, stiffness: 190 } });

/** Escena visible desde `a`; entra con fundido y un leve desplazamiento. */
const Escena: React.FC<{ a: number; b: number; children: React.ReactNode }> = ({ a, b, children }) => {
  const f = useCurrentFrame();
  if (f < a - 1 || f > b + 8) return null;
  const e = ease(f, a, a + 8, 0, 1, INOUT);
  return (
    <AbsoluteFill style={{ opacity: e, transform: `translateY(${(1 - e) * 36}px)` }}>{children}</AbsoluteFill>
  );
};

/** Texto en una o varias líneas, palabra por palabra. */
const Dice: React.FC<{ f: number; lines: string[]; at: number; size: number; y: number; color?: string; stag?: number }> = ({
  f,
  lines,
  at,
  size,
  y,
  color = C.cream,
  stag = 4,
}) => {
  let k = 0;
  return (
    <div style={{ position: "absolute", left: 0, width: 1020, top: y, textAlign: "center" }}>
      {lines.map((ln, i) => (
        <div key={i} style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 1.12, color, letterSpacing: "-0.02em" }}>
          {ln.split(" ").map((w, j) => {
            const e = ease(f, at + k++ * stag, at + k * stag + 8);
            return (
              <span key={j} style={{ display: "inline-block", marginRight: size * 0.26, opacity: e, transform: `translateY(${(1 - e) * 26}px)` }}>
                {w}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/** Sello de EstuRed: logo de la marca en un círculo con aro verde y tilde de verificación. */
const Sello: React.FC<{ size: number; p: number }> = ({ size, p }) => {
  const t = Math.min(1, Math.max(0, p - 0.35) / 0.65);
  return (
    <div style={{ position: "relative", width: size, height: size, transform: `scale(${p})` }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          background: C.paper,
          border: `${size * 0.045}px solid ${C.forest}`,
          boxShadow: "0 10px 30px rgba(12,58,44,0.28)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 512 512">
          {BRAND_ICON_PATHS.map((q) => (
            <path key={q.fill} fill={q.fill} fillRule="evenodd" d={q.d} />
          ))}
        </svg>
      </div>
      <div
        style={{
          position: "absolute",
          right: -size * 0.04,
          bottom: -size * 0.04,
          width: size * 0.4,
          height: size * 0.4,
          borderRadius: "50%",
          background: C.forest,
          border: `${size * 0.03}px solid ${C.paper}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width={size * 0.24} height={size * 0.24} viewBox="0 0 100 100">
          <path d="M20 52 L42 74 L82 28" fill="none" stroke={C.paper} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={120} strokeDashoffset={120 * (1 - t)} />
        </svg>
      </div>
    </div>
  );
};

/** Celular realista: marco de titanio, bisel negro, isla dinámica, barra de estado, botones laterales. */
const BARRA = 84;
const Celular: React.FC<{ left: number; top: number; w: number; h: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ left, top, w, h, style, children }) => {
  const rim = 9;
  const bez = 15;
  const R = 92;
  return (
    <div style={{ position: "absolute", left: left - rim - bez, top: top - rim - bez, width: w + 2 * (rim + bez), height: h + 2 * (rim + bez), ...style }}>
      {/* botones laterales */}
      {[[250, 70], [350, 110], [480, 110]].map(([y, hh], i) => (
        <div key={i} style={{ position: "absolute", left: -6, top: y, width: 8, height: hh, borderRadius: 4, background: "linear-gradient(90deg,#5b6166,#a9afb4)" }} />
      ))}
      <div style={{ position: "absolute", right: -6, top: 330, width: 8, height: 170, borderRadius: 4, background: "linear-gradient(270deg,#5b6166,#a9afb4)" }} />
      {/* titanio */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: R + rim + bez - 40,
          background: "linear-gradient(145deg,#c3c8cc 0%,#6c7278 22%,#2f3438 50%,#8b9197 78%,#d3d7da 100%)",
          boxShadow: "0 50px 100px rgba(12,40,30,0.45), inset 0 0 0 2px rgba(255,255,255,0.25)",
        }}
      />
      {/* bisel */}
      <div style={{ position: "absolute", inset: rim, borderRadius: R + bez - 40, background: "#050807" }} />
      {/* pantalla */}
      <div style={{ position: "absolute", left: rim + bez, top: rim + bez, width: w, height: h, borderRadius: R - 40, overflow: "hidden", background: C.paper }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: BARRA, bottom: 0, overflow: "hidden" }}>{children}</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: BARRA, background: C.paper }}>
          <div style={{ position: "absolute", left: 58, top: 22, fontFamily: BODY, fontWeight: 700, fontSize: 30, color: C.ink }}>9:41</div>
          <div style={{ position: "absolute", right: 52, top: 26, display: "flex", gap: 10, alignItems: "center" }}>
            <svg width={34} height={22} viewBox="0 0 34 22">{[0, 1, 2, 3].map((i) => <rect key={i} x={i * 9} y={16 - i * 5} width={6} height={6 + i * 5} rx={1.5} fill={C.ink} />)}</svg>
            <svg width={30} height={22} viewBox="0 0 30 22"><path d="M2 8 Q15 -3 28 8 M7 13 Q15 6 23 13" stroke={C.ink} strokeWidth={3} fill="none" strokeLinecap="round" /><circle cx={15} cy={18} r={2.5} fill={C.ink} /></svg>
            <svg width={48} height={22} viewBox="0 0 48 22"><rect x={1} y={2} width={40} height={18} rx={5} fill="none" stroke={C.ink} strokeWidth={2} opacity={0.5} /><rect x={4} y={5} width={28} height={12} rx={3} fill={C.ink} /><rect x={43} y={8} width={3} height={6} rx={1.5} fill={C.ink} opacity={0.5} /></svg>
          </div>
        </div>
        <div style={{ position: "absolute", left: "50%", top: 20, width: 176, height: 50, marginLeft: -88, borderRadius: 25, background: "#000" }} />
        <div style={{ position: "absolute", left: "50%", bottom: 14, width: 230, height: 8, marginLeft: -115, borderRadius: 4, background: C.ink, opacity: 0.85 }} />
      </div>
    </div>
  );
};

/* ---------------- 1) Noche y anuncio ---------------- */
const Anuncio: React.FC<{ f: number }> = ({ f }) => {
  const blur = ease(f, 84, 110, 0, 30);
  const qp = pop(f, 94);
  const entra = ease(f, -10, 8);
  return (
    <>
      <Oscuro tint="#14423a" />
      <div
        style={{
          position: "absolute",
          top: 300,
          width: 1020,
          textAlign: "center",
          fontFamily: DISPLAY,
          fontWeight: 800,
          fontSize: 150,
          color: C.butter,
          letterSpacing: "-0.03em",
          opacity: 0.95,
        }}
      >
        23:12
      </div>
      <Celular left={CX - 252} top={500} w={504} h={900} style={{ transform: `translateY(${(1 - entra) * 120}px)`, opacity: entra }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 430, filter: `blur(${blur}px)`, background: "#cfe3ee" }}>
            <div style={{ position: "absolute", left: 40, top: 60, width: 150, height: 190, background: "#f6efe2", borderRadius: 10 }} />
            <div style={{ position: "absolute", left: 120, top: 250, width: 300, height: 110, background: "#8d6e5a", borderRadius: 20 }} />
            <div style={{ position: "absolute", left: 90, top: 310, width: 360, height: 60, background: "#6d5444", borderRadius: 18 }} />
            <div style={{ position: "absolute", right: 40, top: 80, width: 120, height: 120, borderRadius: "50%", background: "#f2d37a" }} />
          </div>
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 130,
              textAlign: "center",
              fontFamily: DISPLAY,
              fontWeight: 800,
              fontSize: 230,
              color: C.forestInk,
              transform: `scale(${qp})`,
              opacity: qp > 0.02 ? 1 : 0,
            }}
          >
            ?
          </div>
          <div style={{ position: "absolute", left: 34, top: 470, width: 300, height: 26, borderRadius: 13, background: "#d8d0c1" }} />
          <div style={{ position: "absolute", left: 34, top: 520, width: 220, height: 20, borderRadius: 10, background: "#e6dfd1" }} />
          <div
            style={{
              position: "absolute",
              left: 34,
              right: 34,
              top: 600,
              height: 92,
              borderRadius: 46,
              background: C.forest,
              color: C.paper,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: BODY,
              fontWeight: 700,
              fontSize: 40,
            }}
          >
            Reservar
          </div>
      </Celular>
      {f < 80 ? (
        <Dice f={f} lines={["¿Vas a reservar un lugar", "que nunca viste?"]} at={0} size={76} y={1450} stag={3} />
      ) : (
        <Dice f={f} lines={["¿Cómo sabés", "que existe?"]} at={84} size={84} y={1450} color={C.butter} stag={3} />
      )}
    </>
  );
};

/* ---------------- 2) Sello y verificaciones ---------------- */
const Verifica: React.FC<{ f: number }> = ({ f }) => {
  const rows: [string, number][] = [
    ["Identidad del responsable", 214],
    ["Dirección", 267],
    ["Fotos que coinciden", 305],
  ];
  return (
    <>
      <Oscuro tint="#14423a" />
      <div style={{ position: "absolute", left: 0, width: 1020, top: 210, textAlign: "center" }}>
        <Img
          src={staticFile("hl/p5/sello.png")}
          style={{ width: 480, opacity: ease(f, 132, 140), transform: `scale(${2.2 - 1.2 * ease(f, 132, 146)}) rotate(${-16 + 8 * ease(f, 132, 146)}deg)` }}
        />
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 88, color: C.cream, marginTop: -10, letterSpacing: "-0.02em", opacity: ease(f, 142, 154) }}>
          Residencia verificada
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 48, color: "#cfe0d6", marginTop: 14, opacity: ease(f, 185, 199) }}>
          La visitamos y controlamos tres cosas
        </div>
      </div>
      {rows.map(([t, at], i) => {
        const p = pop(f, at);
        const o = ease(f, at - 2, at + 6);
        return (
          <div
            key={t}
            style={{
              position: "absolute",
              left: 90,
              top: 1010 + i * 170,
              width: 840,
              height: 130,
              borderRadius: 28,
              background: C.paper,
              border: `2px solid ${C.line}`,
              display: "flex",
              alignItems: "center",
              gap: 34,
              padding: "0 36px",
              opacity: o,
              transform: `translateX(${(1 - o) * 60}px)`,
            }}
          >
            <Sello size={92} p={p} />
            <span style={{ fontFamily: BODY, fontWeight: 700, fontSize: 56, color: C.ink }}>{t}</span>
          </div>
        );
      })}
    </>
  );
};

/* ---------------- 3) Recorrido de la ficha ---------------- */
const FW = 760;
const FH = 1240;
const K = FW / 1170;
const CORTES: { a: number; b: number; img: string; h: number; scroll: [number, number]; zoom?: number; label: string }[] = [
  { a: 332, b: 467, img: "s-vivir", h: 2250, scroll: [0, 260], label: "Cómo es" },
  { a: 467, b: 521, img: "s-incluye", h: 3840, scroll: [0, 330], label: "Qué incluye" },
  { a: 521, b: 578, img: "s-paga", h: 2580, scroll: [0, 420], label: "Cómo se paga" },
  { a: 578, b: 640, img: "s-reglas", h: 1560, scroll: [0, 0], zoom: 0.05, label: "Las reglas" },
];

const Ficha: React.FC<{ f: number }> = ({ f }) => {
  const actual = CORTES.filter((c) => f >= c.a - 1).slice(-1)[0] ?? CORTES[0];
  return (
    <>
      <Claro a={C.butter} b={C.mint} />
      <div style={{ position: "absolute", left: 0, width: 1020, top: 250, textAlign: "center" }}>
        <span
          style={{
            display: "inline-block",
            background: C.forestInk,
            color: C.cream,
            fontFamily: DISPLAY,
            fontWeight: 800,
            fontSize: 54,
            padding: "14px 42px",
            borderRadius: 999,
          }}
        >
          {actual.label}
        </span>
      </div>
      <Celular left={CX - FW / 2} top={380} w={FW} h={FH}>
        {CORTES.map((c) => {
          if (f < c.a - 10 || f > c.b + 12) return null;
          const entra = ease(f, c.a, c.a + 9, 100, 0, INOUT);
          const y = interpolate(f, [c.a, c.b], c.scroll, cl) * -1;
          const z = 1 + (c.zoom ?? 0) * ease(f, c.a, c.b, 0, 1, INOUT);
          return (
            <div key={c.img} style={{ position: "absolute", left: 0, top: 0, width: FW, height: FH - BARRA, overflow: "hidden", transform: `translateY(${c.a === 332 ? 0 : entra}%)` }}>
              <Img
                src={staticFile(`hl/r2/${c.img}.png`)}
                style={{ position: "absolute", left: 0, top: 0, width: FW, height: c.h * K, transform: `translateY(${y}px) scale(${z})`, transformOrigin: "50% 0" }}
              />
            </div>
          );
        })}
      </Celular>
    </>
  );
};

/* ---------------- 4) Seguimiento ---------------- */
const Pasos: React.FC<{ f: number }> = ({ f }) => {
  const W = 900;
  const s = W / 1074;
  const ends = [275, 450, 590, 710, 835].map((v) => v * s);
  const at = [656, 668, 680, 692, 704];
  const visible = at.filter((t) => f >= t).length;
  const cover = visible === 0 ? 215 * s : ends[visible - 1];
  const e = ease(f, 644, 662);
  return (
    <>
      <Claro />
      <Dice f={f} lines={["Cada paso de tu solicitud", "queda registrado"]} at={644} size={72} y={330} color={C.forestInk} />
      <div
        style={{
          position: "absolute",
          left: CX - W / 2,
          top: 640,
          width: W,
          height: 930 * s,
          opacity: e,
          transform: `translateY(${(1 - e) * 60}px)`,
          filter: "drop-shadow(0 30px 40px rgba(12,58,44,0.25))",
        }}
      >
        <Img src={staticFile("hl/r2/timeline.png")} style={{ width: W, height: 930 * s, display: "block" }} />
        <div style={{ position: "absolute", left: 18, right: 18, top: cover, bottom: 22, background: C.paper }} />
      </div>
    </>
  );
};

/* ---------------- 5) Cierre ---------------- */
const Cierre: React.FC<{ f: number }> = ({ f }) => {
  const lp = pop(f, 734);
  return (
    <>
      <Oscuro tint={C.forest} />
      <div style={{ position: "absolute", left: 0, width: 1020, top: 520, display: "flex", justifyContent: "center", transform: `scale(${lp})`, opacity: lp > 0.02 ? 1 : 0 }}>
        <BrandMark size={190} dark />
      </div>
      <Dice f={f} lines={["Elegí sabiendo."]} at={738} size={112} y={900} />
      <Dice f={f} lines={["Creá tu cuenta", "y sumate ya."]} at={776} size={80} y={1090} color={C.butter} />
    </>
  );
};

export const R2Existe: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: C.ink }}>
      <Escena a={0} b={128}>
        <Anuncio f={f} />
      </Escena>
      <Escena a={128} b={330}>
        <Verifica f={f} />
      </Escena>
      <Escena a={330} b={640}>
        <Ficha f={f} />
      </Escena>
      <Escena a={640} b={730}>
        <Pasos f={f} />
      </Escena>
      <Escena a={730} b={R2_DURACION}>
        <Cierre f={f} />
      </Escena>
      <Sonido />
    </AbsoluteFill>
  );
};
