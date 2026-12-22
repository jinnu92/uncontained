import type { ModuleDetail } from "../content";

export type LaunchResult = { sessionId: string; prompt: string; boot: string[]; mode: "mock" | "real" };
export type ExecResult = { output: string; clear?: boolean };
export type VerifyResult = { ok: boolean; message: string };

/**
 * A lab engine runs one learner's lab for one module.
 *
 * Rules every engine must follow (the real engine arrives in step 2):
 *  - Never use the host Docker socket. The real engine talks only to the isolated lab-engine daemon over TLS.
 *  - Lab containers start with NetworkMode "none" unless the module asks for an isolated lab network,
 *    with memory, CPU and pid limits, and are removed when the session stops or expires.
 *  - Modules with lab.isolation "sandboxed" (privileged containers, escape scenarios) must run under a
 *    sandboxing runtime (gVisor or Sysbox) or a dedicated VM. Docker-in-Docker is itself privileged, so an
 *    escape there reaches the VM underneath; plain DinD must refuse these modules.
 */
export interface LabEngine {
  launch(mod: ModuleDetail): Promise<LaunchResult>;
  exec(mod: ModuleDetail, sessionId: string, command: string): Promise<ExecResult>;
  verify(mod: ModuleDetail, sessionId: string | null, flag: string | null): Promise<VerifyResult>;
  stop(sessionId: string): Promise<void>;
}
