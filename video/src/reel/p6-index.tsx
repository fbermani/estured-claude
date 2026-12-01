/** Entrada propia del reel P6: se renderiza sin tocar Root.tsx (árbol de git compartido). */
import { Composition, registerRoot } from "remotion";
import { P6_DURACION, P6Consultas } from "./P6";

registerRoot(() => <Composition id="P6-consultas" component={P6Consultas} durationInFrames={P6_DURACION} fps={30} width={1080} height={1920} />);
