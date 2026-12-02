/** Entrada propia de «Verificadas»: se renderiza sin tocar Root.tsx (árbol de git compartido). */
import { Composition, registerRoot } from "remotion";
import { dur, HISTORIAS, Verificadas, VERIFICADAS_TOTAL } from "./Verificadas";
import { AbsoluteFill, Sequence } from "remotion";
import type React from "react";

const Completa: React.FC = () => {
  let at = 0;
  return (
    <AbsoluteFill>
      {HISTORIAS.map((h) => {
        const from = at;
        at += dur(h.n);
        return <Sequence key={h.n} from={from} durationInFrames={dur(h.n)}><Verificadas n={h.n} /></Sequence>;
      })}
    </AbsoluteFill>
  );
};

registerRoot(() => (
  <>
    {HISTORIAS.map((h) => <Composition key={h.n} id={`HL-verificadas-${h.n}`} component={Verificadas} defaultProps={{ n: h.n }} durationInFrames={dur(h.n)} fps={30} width={1080} height={1920} />)}
    <Composition id="HL-verificadas-completa" component={Completa} durationInFrames={VERIFICADAS_TOTAL} fps={30} width={1080} height={1920} />
  </>
));
