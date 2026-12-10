import type React from "react";
import { Composition, Folder, Still } from "remotion";
import { EstuRedVideo, TOTAL } from "./EstuRedVideo";
import { MotionVideo } from "./MotionVideo";
import { LaunchVideo, LAUNCH_DURATION } from "./launch/LaunchVideo";
import { Post1, POST1_DURATION } from "./ig/Post1";
import { Portada } from "./hl/Portada";
import { COMO } from "./hl/Como";
import { COSTOS } from "./hl/Costos";
import { duracion } from "./hl/tiempos";
import { P4_COMPOS, P4_DURACION } from "./reel/P4";
import { R1_DURACION, R1Pausa } from "./reel/R1";
import { R2_DURACION, R2Existe } from "./reel/R2";

export const RemotionRoot: React.FC = () => (
  <>
  <Folder name="HL">
    {COMO.map(({ id, component }) => (
      <Composition key={id} id={`HL-${id}`} component={component} durationInFrames={duracion(id)} fps={30} width={1080} height={1920} />
    ))}
    {COSTOS.map(({ id, component, dur }) => (
      <Composition key={id} id={`HL-${id}`} component={component} durationInFrames={dur} fps={30} width={1080} height={1920} />
    ))}
    <Still id="HL-portada-como" component={Portada} width={1080} height={1080} defaultProps={{ icon: "como" as const }} />
    <Still id="HL-portada-costos" component={Portada} width={1080} height={1080} defaultProps={{ icon: "costos" as const }} />
  </Folder>
  <Folder name="P4">
    {P4_COMPOS.map(({ id, component }) => (
      <Composition key={id} id={id} component={component} durationInFrames={P4_DURACION} fps={30} width={1080} height={1920} />
    ))}
  </Folder>
  <Folder name="R1">
    <Composition id="R1-pausa" component={R1Pausa} durationInFrames={R1_DURACION} fps={30} width={1080} height={1920} />
  </Folder>
      <Folder name="R2">
        <Composition id="R2-existe" component={R2Existe} durationInFrames={R2_DURACION} fps={30} width={1080} height={1920} />
      </Folder>
  <Folder name="EstuRed">
    <Composition
      id="EstuRed-IG-Post1"
      component={Post1}
      durationInFrames={POST1_DURATION}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="EstuRed-Launch-16x9"
      component={LaunchVideo}
      durationInFrames={LAUNCH_DURATION}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="EstuRed-Launch-9x16"
      component={LaunchVideo}
      durationInFrames={LAUNCH_DURATION}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="EstuRed-Motion-16x9"
      component={MotionVideo}
      durationInFrames={1800}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="EstuRed-Motion-9x16"
      component={MotionVideo}
      durationInFrames={1800}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="EstuRed-16x9"
      component={EstuRedVideo}
      durationInFrames={TOTAL}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="EstuRed-9x16"
      component={EstuRedVideo}
      durationInFrames={TOTAL}
      fps={30}
      width={1080}
      height={1920}
    />
  </Folder>
  </>
);
