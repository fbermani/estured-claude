/** Entrada propia del reel P10: se renderiza sin tocar Root.tsx (árbol de git compartido). */
import { Composition, registerRoot } from "remotion";
import { P10_DURACION, P10ListaEspera } from "./P10";

registerRoot(() => <Composition id="P10-lista-espera" component={P10ListaEspera} durationInFrames={P10_DURACION} fps={30} width={1080} height={1920} />);
