/** Entrada propia del reel P5: se renderiza sin tocar Root.tsx (árbol de git compartido). */
import { Composition, registerRoot } from "remotion";
import { P5_DURACION, P5Verificacion } from "./P5";

registerRoot(() => <Composition id="P5-verificacion" component={P5Verificacion} durationInFrames={P5_DURACION} fps={30} width={1080} height={1920} />);
