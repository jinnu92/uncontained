import type { LabEngine } from "./engine";

/** Step 2: dockerode against the isolated lab-engine daemon (DOCKER_HOST=tcp://lab-engine:2376, TLS). */
const notYet = () => Promise.reject(new Error("The real lab engine arrives in step 2. Run with LAB_MODE=mock."));
export const dockerEngine: LabEngine = { launch: notYet, exec: notYet, verify: notYet, stop: notYet };
