import type { LabEngine } from "./engine";
import { dockerEngine } from "./docker";
import { mockEngine } from "./mock";

export const LAB_MODE = process.env.LAB_MODE === "real" ? "real" : "mock";
export const engine: LabEngine = LAB_MODE === "real" ? dockerEngine : mockEngine;
