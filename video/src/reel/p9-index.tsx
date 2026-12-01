/** Entrada propia del reel P9: se renderiza sin tocar Root.tsx (árbol de git compartido). */
import { Composition, registerRoot } from "remotion";
import { P9_DURACION, P9Comunidad } from "./P9";

registerRoot(() => <Composition id="P9-comunidad" component={P9Comunidad} durationInFrames={P9_DURACION} fps={30} width={1080} height={1920} />);
