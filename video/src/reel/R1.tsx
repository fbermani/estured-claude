/**
 * Reel R1 «Ruleta de roomies» con voz de Santo, música propia y efectos. 1080×1920, 30 fps, 20,2 s.
 * Guion: marketing/instagram/produccion/R1/guion.md (v2). Puesta: un solo mundo continuo con el frame global.
 * 1) Gancho y ruleta: un cuarto cuádruple (dos cuchetas) es la máquina; cada cama es un tambor con personajes.
 * 2) Freno en seco: golpe de cámara, apagón, cuatro siluetas «?».
 * 3) Revelación: el cuarto gira en 3D y del otro lado aparece la comunidad real (captura); la cámara recorre fila por fila.
 * 4) Cierre en naranja y bucle: el cuarto vuelve a subir girando, igual que el cuadro 0.
 * Zona segura: texto y elementos clave en x ≤ 960 e y 250–1600.
 */
import type React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame } from "remotion";
import { Sonido } from "./r1/sonido";
import { BODY, C, DISPLAY } from "../hl/kit";
import { BrandMark } from "../ui";
import { ease, INOUT, Oscuro } from "../hl/motion";
import { APAGON, CH, CW, Cuarto, FRENO, Guirnalda } from "./r1/cuarto";
import { CX, FondoNaranja, Palabras } from "./r1/texto";
import { Habitacion, HH, HW } from "./r1/habitacion";

export const R1_DURACION = 606;
const FPS = 30;
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ---------------- Tiempos (frames) ---------------- */
const GIRO = 199; // empieza el giro 3D (anticipación)
const GIRO_A = GIRO + 5; // arranca la vuelta
const GIRO_B = GIRO_A + 24; // llega al pico (194°)
const REVELA = 256; // primera cama que se revela; una cada 30 f (24 f quieta cada una como mínimo)
const EMPUJE = 420; // el bosque sale hacia arriba y vuelve el naranja
const CIERRE = 433;
const BUCLE = 591; // el cuarto vuelve a subir: el último cuadro empalma con el 0

/* ---------------- Tarjeta: ángulo, cara, luz ---------------- */
const flipEase = Easing.bezier(0.55, 0, 0.3, 1);
const angulo = (f: number) => {
  if (f < GIRO) return 0;
  if (f < GIRO_A) return -10 * ease(f, GIRO, GIRO_A);
  if (f < GIRO_B) return interpolate(f, [GIRO_A, GIRO_B], [-10, 194], { ...cl, easing: flipEase });
  return 194 - 14 * spring({ frame: f - GIRO_B, fps: FPS, config: { damping: 15, stiffness: 190 } });
};

const Luz: React.FC<{ a: number; r: number }> = ({ a, r }) => {
  const c = Math.abs(Math.cos((a * Math.PI) / 180));
  const shade = (1 - c) * 0.55;
  const band = Math.max(0, 1 - Math.abs(a - 90) / 34);
  const pos = interpolate(a, [56, 124], [-20, 120], cl);
  return (
    <>
      <div style={{ position: "absolute", inset: 0, borderRadius: r, background: "#04150f", opacity: shade }} />
      {band > 0.01 ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: r,
            opacity: band * 0.45,
            background: `linear-gradient(100deg, rgba(255,253,248,0) ${pos - 12}%, rgba(255,253,248,0.95) ${pos}%, rgba(255,253,248,0) ${pos + 12}%)`,
          }}
        />
      ) : null}
    </>
  );
};

/* ---------------- Titular del gancho ---------------- */
const Gancho: React.FC<{ vf: number; out?: number }> = ({ vf, out }) => {
  const x = out === undefined ? 0 : ease(vf, out, out + 8, 0, 1, INOUT);
  const e = ease(vf, -12, -3);
  const pulso = 1 + 0.035 * Math.max(0, Math.sin((vf * Math.PI) / 15));
  if (x >= 1) return null;
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: CX - 200,
          width: 400,
          top: 262,
          display: "flex",
          justifyContent: "center",
          opacity: e * (1 - x),
          transform: `translateY(${-x * 40 + (1 - e) * 30}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "12px 34px 14px 26px",
            borderRadius: 999,
            background: C.butter,
            color: C.ink,
            fontFamily: DISPLAY,
            fontWeight: 800,
            fontSize: 64,
            letterSpacing: "-0.03em",
            transform: `scale(${pulso})`,
            boxShadow: "6px 8px 0 rgba(12,58,44,.28)",
          }}
        >
          <span style={{ width: 62, height: 62, borderRadius: 62, background: C.ink, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 9 }}>
            <span style={{ width: 11, height: 28, borderRadius: 3, background: C.butter }} />
            <span style={{ width: 11, height: 28, borderRadius: 3, background: C.butter }} />
          </span>
          Pausá:
        </div>
      </div>
      <Palabras f={vf} lines={[["¿qué", "roomies"], ["te", "tocan?"]]} at={[-11, -10, -9, -8]} size={104} y={462} out={out} />
    </>
  );
};

/* ---------------- Composición ---------------- */
export const R1Pausa: React.FC = () => {
  const f = useCurrentFrame();

  // Cámara del cuarto: golpe al frenar y empuje lento de tensión.
  const tg = f - FRENO;
  const golpe = tg >= 0 ? Math.exp(-tg / 4) : 0;
  const shakeY = tg >= 0 ? Math.sin(tg * 2.6) * 18 * Math.exp(-tg / 3.2) : 0;
  const shakeX = tg >= 0 ? Math.sin(tg * 3.4 + 1) * 8 * Math.exp(-tg / 3) : 0;
  const tension = ease(f, FRENO + 6, GIRO, 0, 1, INOUT);
  const luz = f < FRENO ? 1 : f < APAGON ? (f % 2 === 0 ? 0.25 : 0.9) : 0;

  // Tarjeta 3D
  const a = angulo(f);
  const an = ((a % 360) + 360) % 360;
  const dorso = an > 90 && an < 270;
  const lift = Math.max(0, Math.sin((Math.min(180, Math.max(0, a)) * Math.PI) / 180));
  const cy = interpolate(f, [GIRO_A, GIRO_B], [1080, 1040], { ...cl, easing: INOUT });
  const hundo = 1 - 0.06 * (ease(f, GIRO, GIRO_A + 6) - ease(f, GIRO_B - 4, GIRO_B + 10));
  const escala = dorso ? hundo : (1 + 0.035 * golpe) * (1 + 0.035 * tension) * hundo;
  const fw = dorso ? HW : CW;
  const fh = dorso ? HH : CH;
  const cosA = Math.abs(Math.cos((a * Math.PI) / 180));

  // Fondo: apagón y círculo forest al pasar de canto
  const apagon = f >= FRENO ? ease(f, FRENO + 1, FRENO + 8) * 0.4 : 0;
  const iris = ease(f, GIRO_A + 9, GIRO_A + 30, 0, 1700);

  // Empuje al cierre y bucle
  const empuje = ease(f, EMPUJE, EMPUJE + 16, 0, 1, INOUT);
  const bucle = ease(f, BUCLE, R1_DURACION, 0, 1, Easing.bezier(0.2, 0.7, 0.3, 1));
  const cierreFuera = ease(f, BUCLE - 4, BUCLE + 5, 0, 1, INOUT);

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Sonido />
      <FondoNaranja f={f} />

      {/* Mundo de la ruleta y la revelación: sale hacia arriba en el empuje */}
      {f < EMPUJE + 17 ? (
        <AbsoluteFill style={{ transform: `translateY(${-empuje * 1960}px)` }}>
          <AbsoluteFill style={{ background: "#04150f", opacity: apagon }} />
          {iris > 0 ? (
            <AbsoluteFill style={{ clipPath: `circle(${iris}px at ${CX}px ${cy}px)` }}>
              <Oscuro glow={{ x: 540, y: 1560 }} />
            </AbsoluteFill>
          ) : null}

          {/* sombra plana de la tarjeta, fuera del contexto 3D */}
          <div
            style={{
              position: "absolute",
              left: CX + shakeX - (fw * escala * Math.max(0.03, cosA)) / 2 + 10,
              top: cy + shakeY - (fh * escala) / 2 + 18 + lift * 46,
              width: fw * escala * Math.max(0.03, cosA),
              height: fh * escala,
              borderRadius: 44,
              background: "#0c3a2c",
              opacity: 0.3 - lift * 0.12,
            }}
          />

          <AbsoluteFill style={{ perspective: 2400, perspectiveOrigin: `${CX}px ${cy}px` }}>
            <div
              style={{
                position: "absolute",
                left: CX + shakeX,
                top: cy + shakeY,
                width: 0,
                height: 0,
                transformStyle: "preserve-3d",
                transform: `scale(${escala}) translateZ(${lift * 150}px) rotateY(${a}deg)`,
              }}
            >
              {!dorso ? (
                <div style={{ position: "absolute", left: -CW / 2, top: -CH / 2, width: CW, height: CH }}>
                  <Cuarto f={f} vf={f} luz={luz} sil={f >= APAGON} etiquetas />
                  {a !== 0 ? <Luz a={an} r={46} /> : null}
                </div>
              ) : (
                <div style={{ position: "absolute", left: -HW / 2, top: -HH / 2, width: HW, height: HH, transform: "rotateY(180deg)" }}>
                  <Habitacion f={f} base={REVELA} />
                  <Luz a={180 - a} r={46} />
                </div>
              )}
            </div>
          </AbsoluteFill>

          {/* Textos */}
          {f < FRENO + 10 ? <Gancho vf={f} out={FRENO} /> : null}
          {f >= FRENO && f < GIRO + 12 ? (
            <Palabras f={f} lines={[["¿Te", "mudás"], ["a", "ciegas?"]]} at={[FRENO + 6, FRENO + 9, FRENO + 12, FRENO + 16]} size={124} y={410} under={[3]} out={GIRO} />
          ) : null}
          {f >= GIRO_B ? (
            <>
              <Palabras f={f} lines={[["Mirá", "quiénes", "podrían"], ["ser", "tus", "compañeros"]]} at={[229, 232, 235, 238, 241, 245]} size={72} y={318} hl={[5]} />
              <Palabras
                f={f}
                lines={[["En", "las", "residencias", "que", "activan", "la", "comunidad"]]}
                at={[REVELA, REVELA + 1, REVELA + 2, REVELA + 3, REVELA + 4, REVELA + 5, REVELA + 6]}
                size={40}
                y={434}
                font={BODY}
                weight={600}
                color={C.paper}
              />
            </>
          ) : null}
        </AbsoluteFill>
      ) : null}

      {/* Cierre en naranja */}
      {f >= CIERRE - 2 && cierreFuera < 1 ? (
        <AbsoluteFill style={{ transform: `translateY(${-cierreFuera * 260}px)`, opacity: 1 - cierreFuera }}>
          <svg width={1080} height={420} style={{ position: "absolute", left: 0, top: 120 }}>
            <Guirnalda f={f} on={ease(f, CIERRE + 6, CIERRE + 20)} w={1080} y={70} sag={80} />
          </svg>
          <Palabras f={f} lines={[["La", "convivencia"], ["también", "se", "elige"]]} at={[CIERRE, CIERRE + 2, CIERRE + 5, CIERRE + 7, CIERRE + 9]} size={112} y={650} under={[4]} />
          <div
            style={{
              position: "absolute",
              left: CX - 300,
              width: 600,
              top: 1010,
              display: "flex",
              justifyContent: "center",
              opacity: ease(f, CIERRE + 14, CIERRE + 20),
              transform: `scale(${0.7 + 0.3 * ease(f, CIERRE + 14, CIERRE + 28) + Math.sin(Math.min(1, Math.max(0, (f - CIERRE - 14) / 16)) * Math.PI) * 0.05})`,
            }}
          >
            <div style={{ padding: "22px 40px 22px 30px", borderRadius: 40, background: C.paper, boxShadow: "8px 10px 0 rgba(12,58,44,.3)" }}>
              <BrandMark size={104} />
            </div>
          </div>
          <Palabras f={f} lines={[["Creá", "tu", "cuenta"], ["y", "sumate", "ya"]]} at={[516, 519, 522, 532, 536, 541]} size={90} y={1300} under={[5]} />
        </AbsoluteFill>
      ) : null}

      {/* Bucle: el cuarto vuelve a subir con la ruleta en marcha, igual que el cuadro 0 */}
      {f >= BUCLE ? (
        <AbsoluteFill>
          <div style={{ position: "absolute", left: CX - CW / 2 + 10, top: 1080 - CH / 2 + 18 + (1 - bucle) * 1300, width: CW, height: CH, borderRadius: 44, background: "#0c3a2c", opacity: 0.3 }} />
          <div style={{ position: "absolute", left: CX - CW / 2, top: 1080 - CH / 2 + (1 - bucle) * 1300 }}>
            <Cuarto f={f - R1_DURACION} vf={f - R1_DURACION} luz={1} sil={false} etiquetas />
          </div>
          <Gancho vf={f - R1_DURACION} />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
