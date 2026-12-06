/** Entrada propia del anuncio A de Meta Ads: se renderiza sin tocar Root.tsx (árbol de git compartido). */
import { Composition, registerRoot } from "remotion";
import { ADS_A_DURACION, AdsA, type Gancho } from "./AdsA";

const Todas = () => (
  <>
    <Composition id="ADS-A" component={AdsA} durationInFrames={ADS_A_DURACION} fps={30} width={1080} height={1920} defaultProps={{ gancho: "estudiantes" as Gancho, guia: false }} />
    {(["estudiantes", "fotos", "viajar"] as Gancho[]).map((g) => (
      <Composition key={g} id={`ADS-A-guia-${g}`} component={AdsA} durationInFrames={ADS_A_DURACION} fps={30} width={1080} height={1920} defaultProps={{ gancho: g, guia: true }} />
    ))}
  </>
);
registerRoot(Todas);
