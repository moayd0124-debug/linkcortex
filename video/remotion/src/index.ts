import { registerRoot, Composition } from "remotion";
import React from "react";
import { Film, FPS, TOTAL_FRAMES } from "./Film";

const Root: React.FC = () =>
  React.createElement(Composition, { id: "LinkCortexFilm", component: Film, durationInFrames: TOTAL_FRAMES, fps: FPS, width: 1920, height: 1080 });

registerRoot(Root);
