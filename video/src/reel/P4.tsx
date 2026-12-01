/**
 * Reel P4 «Filtros» (storyboard, sin voz ni música). 1080×1920, 30 fps, ~23 s.
 * Guion: marketing/instagram/produccion/P4/GUION_v1.md. Capturas: marketing/instagram/produccion/P4/storyboard/cap-p4.mjs
 * (copiadas a public/hl/p4 con prep-p4.py). Gramática de planos de src/hl/motion.tsx.
 * 1.4 y 2.2 en escritorio (decisión del dueño, 2026-11-29). Las capturas de celular quedaron sin uso en el código (hay ramas `esc` fijas).
 */
import type React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { BODY, C, DISPLAY } from "../hl/kit";
import { BrandMark } from "../ui";
import { Claro as ClaroBg, ease, Frase, INOUT, Oscuro as OscuroBg, type Plano, pop, Puntero, Tilde } from "../hl/motion";
import voz from "./voz-p4.json";

const BASE = "#082a20";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const IMG = (n: string) => staticFile(`hl/p4/${n}`);

/* ---------- Cámara por fotogramas clave ---------- */
type Cam = { at: number; s: number; ox: number; oy: number };
const camAt = (f: number, cam: Cam[]): Cam => {
  if (f <= cam[0].at) return cam[0];
  for (let i = 0; i < cam.length - 1; i++) {
    if (f < cam[i + 1].at) {
      const e = ease(f, cam[i].at, cam[i + 1].at, 0, 1, INOUT);
      return { at: f, s: Math.exp(Math.log(cam[i].s) + (Math.log(cam[i + 1].s) - Math.log(cam[i].s)) * e), ox: cam[i].ox + (cam[i + 1].ox - cam[i].ox) * e, oy: cam[i].oy + (cam[i + 1].oy - cam[i].oy) * e };
    }
  }
  return cam[cam.length - 1];
};

/** Aro dorado alrededor de una fila (coordenadas nativas de la captura). */
const Aro: React.FC<{ at: number; y0: number; y1: number; nw: number; k: number }> = ({ at, y0, y1, nw, k }) => {
  const f = useCurrentFrame();
  const e = ease(f, at, at + 8);
  const fade = 1 - ease(f, at + 26, at + 40);
  return <div style={{ position: "absolute", left: 6 * k, width: (nw - 12) * k, top: y0 * k, height: (y1 - y0) * k, borderRadius: 18 * k, border: `${Math.max(4, 3 * k)}px solid ${C.gold}`, opacity: e * fade, transform: `scale(${1.05 - 0.05 * e})`, boxShadow: `0 0 ${24 * e}px ${C.gold}` }} />;
};

type Reveal = { at: number; y0: number; y1: number };

/** Captura en tarjeta (o celular con bisel) con cámara, cambio de estado por franjas y capas encima. */
const Cap: React.FC<{
  src: string; src2?: string; nw: number; nh: number; width: number; cx: number; cy: number; at: number;
  tilt?: [number, number]; cam?: Cam[]; reveal?: Reveal[]; bezel?: boolean; radius?: number;
  click?: { path: { f: number; x: number; y: number }[]; at: number[]; size?: number };
  until?: number;
  extra?: (k: number) => React.ReactNode;
}> = ({ src, src2, nw, nh, width, cx, cy, at, tilt = [8, -8], cam, reveal = [], bezel, radius = 36, click, until, extra }) => {
  const f = useCurrentFrame();
  const k = width / nw;
  const h = nh * k;
  const p = pop(f, at);
  const out = until === undefined ? 1 : 1 - ease(f, until, until + 8);
  const rx = interpolate(f, [at, at + 60], [tilt[0], tilt[0] * 0.25], cl);
  const ry = interpolate(f, [at, at + 60], [tilt[1], tilt[1] * 0.25], cl);
  const keys = cam ?? [{ at, s: 1, ox: 0.5, oy: 0.5 }];
  const c = camAt(f, keys);
  const pc = camAt(f - 1, keys);
  const dz = Math.abs(Math.log(c.s / pc.s)) * 90 + Math.abs(c.ox - pc.ox) * 60 + Math.abs(c.oy - pc.oy) * 60;
  const pad = bezel ? 34 : 0;
  const breath = 1 + Math.max(0, f - at) * 0.0004;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2200 }}>
      <div
        style={{
          position: "absolute", left: cx - width / 2 - pad, top: cy - h / 2 - pad + Math.sin(f / 15) * 6, width: width + 2 * pad, height: h + 2 * pad,
          borderRadius: bezel ? 86 : radius, background: bezel ? C.forestInk : C.paper, border: bezel ? "6px solid #3a5a4c" : undefined, boxSizing: "border-box",
          boxShadow: "0 60px 120px rgba(0,0,0,.32), 0 12px 30px rgba(0,0,0,.18)", opacity: Number(p.opacity ?? 1) * out, filter: p.filter,
          transform: `rotateX(${rx}deg) rotateY(${ry}deg) ${p.transform}`,
        }}
      >
        <div style={{ position: "absolute", left: pad, top: pad, width, height: h, borderRadius: bezel ? 54 : radius, overflow: "hidden", background: C.paper }}>
          <div style={{ position: "absolute", inset: 0, transformOrigin: `${c.ox * width}px ${c.oy * h}px`, transform: `scale(${c.s * breath})`, filter: dz > 0.5 ? `blur(${Math.min(14, dz)}px)` : undefined }}>
            <Img src={src} style={{ position: "absolute", left: 0, top: 0, width, height: h }} />
            {src2 ? reveal.map((r, i) => (
              <div key={i} style={{ position: "absolute", inset: 0, opacity: f >= r.at ? 1 : 0, clipPath: `inset(${r.y0 * k}px 0 ${(nh - r.y1) * k}px 0)` }}>
                <Img src={src2} style={{ position: "absolute", left: 0, top: 0, width, height: h }} />
              </div>
            )) : null}
            {reveal.map((r, i) => <Aro key={i} at={r.at} y0={r.y0} y1={r.y1} nw={nw} k={k} />)}
            {extra?.(k)}
            {click ? <Puntero path={click.path.map((q) => ({ f: q.f, x: q.x * k, y: q.y * k }))} clicks={click.at} size={click.size ?? 70} /> : null}
          </div>
        </div>
      </div>
    </div>
  );
};

/** Pantalla que se desplaza por una tira de capturas: celular (cel) o ventana de navegador (esc). */
const Pantalla: React.FC<{ kind: "cel" | "esc"; src: string; nw: number; len: number; at: number; cx: number; cy: number; w: number; h: number; stops: number[]; times: number[]; mov?: number; movs?: number[] }> = ({ kind, src, nw, len, at, cx, cy, w, h, stops, times, mov = 12, movs }) => {
  const f = useCurrentFrame();
  const k = w / nw;
  const yAt = (fr: number) => {
    let y = stops[0] * len;
    for (let i = 1; i < stops.length; i++) { const m = movs?.[i] ?? mov; y = interpolate(fr, [times[i] - m, times[i]], [y, stops[i] * len], { ...cl, easing: INOUT }); }
    return y;
  };
  const y = yAt(f);
  const v = Math.abs(yAt(f) - yAt(f - 1)) * k;
  const p = pop(f, at);
  const rx = interpolate(f, [at, at + 60], [kind === "cel" ? 10 : 8, 3], cl);
  const ry = interpolate(f, [at, at + 60], [kind === "cel" ? 12 : -8, kind === "cel" ? 3 : -2], cl);
  const bar = kind === "esc" ? 44 : 0;
  const pad = kind === "cel" ? 34 : 0;
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2200 }}>
      <div style={{ position: "absolute", left: cx - w / 2 - pad, top: cy - h / 2 - pad - bar / 2 + Math.sin(f / 15) * 6, width: w + 2 * pad, height: h + 2 * pad + bar, borderRadius: kind === "cel" ? 86 : 26, background: kind === "cel" ? C.forestInk : C.paper, border: kind === "cel" ? "6px solid #3a5a4c" : undefined, boxSizing: "border-box", overflow: "hidden", boxShadow: "0 60px 120px rgba(0,0,0,.35), 0 12px 30px rgba(0,0,0,.2)", opacity: p.opacity, filter: p.filter, transform: `rotateX(${rx}deg) rotateY(${ry}deg) ${p.transform}` }}>
        {kind === "esc" ? (
          <div style={{ height: bar, background: C.cream2, display: "flex", alignItems: "center", gap: 10, paddingLeft: 20 }}>
            {["#e8a598", "#ecd08d", "#a9d1b6"].map((c) => <span key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />)}
          </div>
        ) : null}
        <div style={{ position: "relative", margin: pad, width: w, height: h, overflow: "hidden", borderRadius: kind === "cel" ? 54 : 0 }}>
          <Img src={src} style={{ position: "absolute", left: 0, top: -y * k, width: nw * k, filter: v > 8 ? `blur(${Math.min(16, v * 0.12)}px)` : undefined }} />
        </div>
      </div>
    </div>
  );
};

/* ---------- Voz: clips de Santo (voz-p4.json), una por línea, con 0,4 a 0,6 s de silencio entre frases ---------- */
const FPS = 30;
type Clip = { audio: string; seconds: number; words: { text: string; start: number; end: number }[] };
const CLIPS = (voz as unknown as { clips: Record<string, Clip> }).clips;
// Frame de inicio de cada clip. Silencios: 18, 12, 12, 18, 15, 18 y 18 frames (0,4 a 0,6 s).
const INICIO: Record<string, number> = { "p4-1": 30, "p4-2a": 125, "p4-2b": 172, "p4-2c": 240, "p4-3a": 330, "p4-3b": 401, "p4-5": 532, "p4-4": 701 };
const cu = (clip: string, i: number) => INICIO[clip] + Math.round(CLIPS[clip].words[i].start * FPS);
export const P4_DURACION = 786; // 48 pulsos de 110 BPM: la música termina en un pulso
const PULSO = (FPS * 60) / 110;
/** Lleva un corte al pulso de 110 BPM más cercano si queda a 4 frames o menos. */
const alPulso = (f: number) => { const b = Math.round(f / PULSO) * PULSO; return Math.abs(b - f) <= 4 ? Math.round(b) : f; };
const TT = 14; // transición: 0,47 s

/** Planos con transición suave de 14 frames (deslizamiento corto con fundido y un poco de desenfoque). */
const HistoriaLenta: React.FC<{ planos: Plano[]; base: string }> = ({ planos, base }) => {
  const f = useCurrentFrame();
  const { durationInFrames: D } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: base }}>
      {planos.map((p, k) => {
        const next = planos[k + 1];
        const fin = next ? next.at + TT : D;
        if (f < p.at || f >= fin) return null;
        const ein = k === 0 ? 1 : ease(f, p.at, p.at + TT, 0, 1, INOUT);
        const eout = next ? ease(f, next.at, next.at + TT, 0, 1, INOUT) : 0;
        const tx = (1 - ein) * 150 - eout * 150;
        const bl = Math.sin(Math.PI * ein) * 8 * (k === 0 ? 0 : 1) + Math.sin(Math.PI * eout) * 8;
        const z = interpolate(f, [p.at, fin], [1, 1 + (p.drift ?? 0.03)], cl);
        return (
          <AbsoluteFill key={k} style={{ transform: `translateX(${tx}px)`, opacity: Math.min(1, ein * 1.4) * (1 - eout * 0.9), filter: bl > 0.4 ? `blur(${bl}px)` : undefined }}>
            {p.bg === "oscuro" ? <OscuroBg /> : <ClaroBg />}
            <AbsoluteFill style={{ transform: `scale(${z})` }}>{p.render(f)}</AbsoluteFill>
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

/** Recorte de la captura en píxeles nítidos (para el QR). Copiado de «Cómo funciona» (src/hl/Como.tsx). */
const Recorte: React.FC<{ src: string; crop: { x: number; y: number; w: number; h: number }; size: number }> = ({ src, crop, size }) => {
  const k = size / crop.w;
  return (
    <div style={{ position: "relative", width: size, height: crop.h * k, overflow: "hidden" }}>
      <Img src={staticFile(src)} style={{ position: "absolute", left: -crop.x * k, top: -crop.y * k, width: 2880 * k, imageRendering: "pixelated" }} />
    </div>
  );
};

/** Comprobante de reserva confirmada con QR, sin montos ni nombres: el mismo de «Cómo funciona» 5.1 (src/hl/Como.tsx). */
const Comprobante: React.FC<{ at: number; valido: number; qr: number; top?: number }> = ({ at, valido, qr, top = 520 }) => {
  const f = useCurrentFrame();
  const p = pop(f, at);
  const filas = [["Tipo de habitación", "Individual"], ["Duración inicial", "6 meses"]];
  return (
    <div style={{ position: "absolute", inset: 0, perspective: 2000 }}>
      <div style={{ position: "absolute", left: 50, width: 980, top, height: 1160, borderRadius: 40, background: C.paper, boxShadow: "0 60px 120px rgba(0,0,0,0.3)", opacity: p.opacity, filter: p.filter, transform: `rotateX(${interpolate(f, [at, at + 50], [14, 4], cl)}deg) rotateY(${interpolate(f, [at, at + 50], [-14, -4], cl)}deg) rotateZ(${interpolate(f, [at, at + 50], [3, 1], cl)}deg) ${p.transform}`, padding: "70px 64px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 34 }}>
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

/** Texto «Elegís · Reservás · Listo»: una palabra por golpe, en tres líneas (en una sola línea no entra a 1080 px). */
const Golpes: React.FC<{ at: number[]; y: number; size: number }> = ({ at, y, size }) => {
  const f = useCurrentFrame();
  const ws = ["Elegís", "Reservás", "Listo"];
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, transform: "translateY(-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: size * 0.04, fontFamily: DISPLAY, fontWeight: 800, fontSize: size, lineHeight: 0.98, letterSpacing: "-0.035em" }}>
      {ws.map((w, i) => (
        <span key={w} style={{ ...pop(f, at[i]), display: "inline-block", color: i === 2 ? C.gold : C.paper }}>{w}</span>
      ))}
    </div>
  );
};

const construir = (): Plano[] => {
  const c = cu;
  return [
    /* 1.1 «¿Cerca de tu facu?» */
    { at: 0, bg: "oscuro", drift: 0.02, render: () => (<>
      <Frase lines={[["¿Cerca", "de"], ["tu", "facu?"]]} at={[44, 56, 66, 76]} size={200} y={470} dark hl={[3]} />
      <Cap src={IMG("m-unis.png")} nw={1840} nh={1280} width={1000} cx={540} cy={1280} at={6} tilt={[10, -10]} cam={[{ at: 6, s: 1, ox: 0.6, oy: 0.45 }, { at: 125, s: 1.4, ox: 0.603, oy: 0.448 }]} />
    </>) },
    /* 1.2 «Universidad cercana»: la fila pasa de vacía a tildada */
    { at: 117, bg: "claro", drift: 0.02, render: () => (<>
      <Frase lines={[["Universidad"], ["cercana"]]} at={[128, 138]} size={150} y={360} hl={[1]} />
      <Cap src={IMG("f-uni-fila0.png")} src2={IMG("f-uni-fila.png")} nw={516} nh={70} width={960} cx={540} cy={1060} at={121} tilt={[5, 7]} cam={[{ at: 121, s: 1, ox: 0.2, oy: 0.5 }, { at: 178, s: 1.1, ox: 0.2, oy: 0.5 }]} reveal={[{ at: c("p4-2a", 2) + 4, y0: 0, y1: 70 }]} />
    </>) },
    /* 1.3 «Barrio y presupuesto» */
    { at: 164, bg: "claro", drift: 0.02, render: () => (<>
      <Frase lines={[["Barrio", "y"], ["presupuesto"]]} at={[c("p4-2b", 1) - 4, c("p4-2b", 2) - 2, c("p4-2b", 3) - 4]} size={120} y={290} hl={[2]} />
      <Cap src={IMG("f-barrio0.png")} src2={IMG("f-barrio.png")} nw={572} nh={596} width={560} cx={540} cy={800} at={168} tilt={[6, 7]}
        reveal={[{ at: c("p4-2b", 1) + 3, y0: 90, y1: 158 }]}
        click={{ path: [{ f: 170, x: 450, y: 420 }, { f: c("p4-2b", 1), x: 70, y: 126 }], at: [c("p4-2b", 1) + 3] }} />
      <Cap src={IMG("f-presup0.png")} nw={572} nh={330} width={820} cx={540} cy={1330} at={c("p4-2b", 3) - 8} tilt={[5, -6]}
        extra={() => <PresupMov at={c("p4-2b", 4)} />}
        click={{ path: [{ f: c("p4-2b", 3) - 6, x: 540, y: 300 }, { f: c("p4-2b", 4) - 6, x: 524, y: 188 }, { f: c("p4-2b", 4) + 18, x: 264, y: 188 }], at: [] }} />
    </>) },
    /* 1.4 «Habitación y servicios» */
    { at: 232, bg: "oscuro", drift: 0.02, render: () => (<>
      <Frase lines={[["Habitación"], ["y", "servicios"]]} at={[c("p4-2c", 4) - 10, c("p4-2c", 5) - 4, c("p4-2c", 7) - 8]} size={120} y={290} dark hl={[2]} />
      <Cap src={IMG("f-hab0.png")} src2={IMG("f-hab.png")} nw={572} nh={455} width={560} cx={540} cy={790} at={236} tilt={[6, 8]} reveal={[{ at: c("p4-2c", 4) + 2, y0: 90, y1: 158 }]} click={{ path: [{ f: 238, x: 480, y: 300 }, { f: c("p4-2c", 4) - 2, x: 70, y: 126 }], at: [c("p4-2c", 4) + 2] }} />
      <Cap src={IMG("f-serv0.png")} src2={IMG("f-serv.png")} nw={572} nh={695} width={560} cx={540} cy={1370} at={c("p4-2c", 6)} tilt={[6, -8]}
        reveal={[{ at: c("p4-2c", 7) + 2, y0: 172, y1: 242 }, { at: c("p4-2c", 9) - 2, y0: 446, y1: 514 }]}
        click={{ path: [{ f: c("p4-2c", 6) + 2, x: 480, y: 420 }, { f: c("p4-2c", 7) - 2, x: 70, y: 208 }, { f: c("p4-2c", 9) - 8, x: 70, y: 482 }], at: [c("p4-2c", 7) + 2, c("p4-2c", 9) - 2] }} />
    </>) },
    /* 2.1 «En el mapa»: el mapa se aleja despacio */
    { at: 322, bg: "oscuro", drift: 0.02, render: () => (<>
      <Frase lines={[["En", "el", "mapa"]]} at={[c("p4-3a", 0) - 4, c("p4-3a", 1) - 2, c("p4-3a", 2) - 2]} size={176} y={400} dark hl={[2]} />
      <Cap src={IMG("m-demo.png")} nw={1840} nh={1280} width={1000} cx={540} cy={1180} at={325} tilt={[9, -9]} cam={[{ at: 325, s: 1.8, ox: 0.58, oy: 0.5 }, { at: 398, s: 1, ox: 0.55, oy: 0.5 }]} />
    </>) },
    /* 2.2 «antes de viajar»: la ficha se recorre en pasos de 1,5 s */
    { at: 393, bg: "oscuro", drift: 0.02, render: () => (<>
      <Frase lines={[["antes", "de"], ["viajar"]]} at={[c("p4-3b", 8) - 6, c("p4-3b", 9) - 4, c("p4-3b", 10) - 4]} size={160} y={300} dark hl={[2]} />
      <Pantalla kind="esc" src={IMG("ficha-d-tira.jpg")} nw={1800} len={2300} at={396} cx={540} cy={1090} w={960} h={1000} stops={[0, 1, 2, 3, 3.25]} times={[396, 424, 456, 488, 540]} mov={16} movs={[0, 16, 16, 16, 52]} />
    </>) },
    /* 2.3 «Elegís · Reservás · Listo»: tres golpes */
    { at: 524, bg: "oscuro", drift: 0.02, render: () => (<>
      <Golpes at={[c("p4-5", 0) - 2, c("p4-5", 1) - 2, c("p4-5", 3) - 2]} y={330} size={104} />
      <Cap src={IMG("r-elegida.png")} nw={468} nh={800} width={620} cx={540} cy={1060} at={c("p4-5", 0) - 4} tilt={[6, -7]} until={c("p4-5", 1) - 4} cam={[{ at: c("p4-5", 0) - 4, s: 1, ox: 0.5, oy: 0.5 }, { at: c("p4-5", 1), s: 1.07, ox: 0.5, oy: 0.5 }]} />
      <Cap src={IMG("r-boton.png")} nw={756} nh={422} width={920} cx={540} cy={1050} at={c("p4-5", 1) - 2} tilt={[5, 6]} until={c("p4-5", 3) - 4} cam={[{ at: c("p4-5", 1) - 2, s: 1, ox: 0.5, oy: 0.6 }, { at: c("p4-5", 3), s: 1.1, ox: 0.5, oy: 0.65 }]} />
      <Cap src={IMG("r-chip.png")} nw={465} nh={120} width={700} cx={540} cy={860} at={c("p4-5", 3) - 2} tilt={[4, -4]} radius={36} until={636} cam={[{ at: c("p4-5", 3) - 2, s: 1, ox: 0.5, oy: 0.5 }, { at: 640, s: 1.06, ox: 0.5, oy: 0.5 }]} />
      <Cap src={IMG("r-confirmada.png")} nw={1149} nh={168} width={1020} cx={540} cy={1080} at={c("p4-5", 3) + 6} tilt={[4, 4]} radius={36} until={636} cam={[{ at: c("p4-5", 3) + 6, s: 1, ox: 0.5, oy: 0.5 }, { at: 640, s: 1.05, ox: 0.5, oy: 0.5 }]} />
      <Comprobante at={636} valido={650} qr={664} top={520} />
    </>) },
    /* 3.1 cierre */
    { at: 693, bg: "oscuro", drift: 0.02, render: (f) => (<>
      <div style={{ position: "absolute", left: 0, right: 0, top: 560 + Math.sin(f / 9) * 14, display: "flex", justifyContent: "center", ...pop(f, 697) }}>
        <BrandMark size={170} dark />
      </div>
      <Frase lines={[["Creá", "tu", "cuenta"], ["y", "sumate", "ya"]]} at={[c("p4-4", 0) - 3, c("p4-4", 1), c("p4-4", 2) - 2, c("p4-4", 3), c("p4-4", 4) - 2, c("p4-4", 5) - 2]} size={140} y={1050} dark hl={[4, 5]} under={5} />
    </>) },
  ];
};

/** Cambia el tirador del presupuesto de USD 470+ a USD 300 (fundido entre las dos capturas). */
const PresupMov: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const e = ease(f, at, at + 10, 0, 1, INOUT);
  return <Img src={IMG("f-presup.png")} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", opacity: e }} />;
};

/* ---------- Sonido: voz, música continua (110 BPM) y efectos CC0 de «Costos» ---------- */
const FX = {
  whoosh: { src: "hl/sfx/fs-507466.mp3", vol: 0.32, lag: 9 },
  whoosh2: { src: "hl/sfx/fs-389590.mp3", vol: 0.9, lag: 3 },
  clic: { src: "hl/sfx/fs-629020.mp3", vol: 0.45, lag: 7 },
  campana: { src: "hl/sfx/fs-878601.mp3", vol: 0.7, lag: 4 },
} as const;
const Sonido: React.FC<{ planos: Plano[] }> = ({ planos }) => {
  const clics = [cu("p4-2a", 2) + 4, cu("p4-2b", 1) + 3, cu("p4-2c", 4) + 2, cu("p4-2c", 7) + 2, cu("p4-2c", 9) - 2, cu("p4-5", 0), cu("p4-5", 1), cu("p4-5", 3)];
  const fx: [keyof typeof FX, number][] = [...planos.slice(1).map((p, k): [keyof typeof FX, number] => [k % 2 ? "whoosh2" : "whoosh", p.at + 5]), ...clics.map((x): [keyof typeof FX, number] => ["clic", x]), ["campana", cu("p4-5", 3) + 2], ["campana", 699], ["campana", 652]];
  return (
    <>
      <Audio src={staticFile("hl/musica/p4-filtros.wav")} volume={0.13} />
      {Object.entries(INICIO).map(([id, at]) => (
        <Sequence key={id} from={at}>
          <Audio src={staticFile(CLIPS[id].audio)} volume={1} />
        </Sequence>
      ))}
      {fx.map(([n, f], k) => (
        <Sequence key={k} from={Math.max(0, Math.round(f - FX[n].lag))} durationInFrames={50}>
          <Audio src={staticFile(FX[n].src)} volume={FX[n].vol} />
        </Sequence>
      ))}
    </>
  );
};

const PLANOS = construir().map((p, k) => (k === 0 ? p : { ...p, at: alPulso(p.at) }));
export const P4Filtros: React.FC = () => (<>
  <HistoriaLenta planos={PLANOS} base={BASE} />
  <Sonido planos={PLANOS} />
</>);
export const P4_COMPOS = [{ id: "P4-filtros", component: P4Filtros }];
