/** The security boundaries shown in the dashboard's 3D scene, bottom to top. */
export type LayerId = "host" | "kernel" | "seccomp" | "cgroups" | "ns" | "net" | "priv";

export const LAYERS: { id: LayerId; name: string; color: string; text: string }[] = [
  {
    id: "host",
    name: "Host / node",
    color: "#64748b",
    text: "The server or VM the containers run on. Whoever controls it controls every container on it.",
  },
  {
    id: "kernel",
    name: "Shared Linux kernel",
    color: "#00f0ff",
    text: "Every container shares the host's single kernel. A kernel bug or a privileged container breaks every boundary above it.",
  },
  {
    id: "seccomp",
    name: "Seccomp + capabilities",
    color: "#8b5cf6",
    text: "Filters which system calls and root powers reach the kernel. Docker's default seccomp profile blocks dozens of risky syscalls; drop every capability you don't need.",
  },
  {
    id: "cgroups",
    name: "cgroups",
    color: "#fbbf24",
    text: "Cap CPU, memory and process count per container, so one runaway or malicious container can't starve the rest.",
  },
  {
    id: "ns",
    name: "Namespaces",
    color: "#22d3ee",
    text: "Give each container its own view of processes (pid), network (net), files (mnt), hostname (uts) and users (user).",
  },
  {
    id: "net",
    name: "Network layer",
    color: "#a78bfa",
    text: "Virtual networks connect containers. Without a network policy, every container can reach every other one.",
  },
  {
    id: "priv",
    name: "privileged: true",
    color: "#f43f5e",
    text: "Switches off the namespace, capability and seccomp boundaries. Root in this container is root on the host.",
  },
];
