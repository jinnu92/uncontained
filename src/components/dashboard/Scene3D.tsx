"use client";
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls, RoundedBox, Edges } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { LAYERS, type LayerId } from "./layers";

type Props = { active: LayerId | null; onHover: (id: LayerId | null) => void; reduceMotion: boolean };

const C = Object.fromEntries(LAYERS.map((l) => [l.id, l.color])) as Record<LayerId, string>;
const CONTAINERS = [
  { x: -2.6, name: "web", priv: false },
  { x: 0, name: "api", priv: false },
  { x: 2.6, name: "monitor", priv: true },
];

/** Hover wiring: highlight this layer and stop the event reaching layers behind it. */
function hoverProps(id: LayerId, onHover: Props["onHover"]) {
  return {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHover(id);
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      onHover(null);
      document.body.style.cursor = "";
    },
  };
}

/** Opacity / glow for a layer given what's hovered. */
function look(id: LayerId, active: LayerId | null, base: number) {
  if (!active) return { opacity: base, glow: 0.35 };
  if (active === id) return { opacity: Math.min(1, base + 0.35), glow: 1.4 };
  return { opacity: base * 0.35, glow: 0.08 };
}

function Packets({ reduceMotion, opacity }: { reduceMotion: boolean; opacity: number }) {
  const curves = useMemo(() => {
    const top = 3.05;
    const p = (x: number, y = top, z = 0) => new THREE.Vector3(x, y, z);
    return [
      new THREE.CatmullRomCurve3([p(-2.6), p(-1.3, top + 0.9), p(0)]),
      new THREE.CatmullRomCurve3([p(0), p(1.3, top + 0.9), p(2.6)]),
      new THREE.CatmullRomCurve3([p(-2.6), p(0, top + 1.6, -0.6), p(2.6)]),
    ];
  }, []);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    curves.forEach((c, i) => {
      const m = refs.current[i];
      if (!m) return;
      const u = reduceMotion ? 0.5 : (t * 0.35 + i * 0.33) % 1;
      m.position.copy(c.getPointAt(u));
    });
  });
  return (
    <group>
      {curves.map((c, i) => (
        <group key={i}>
          <mesh>
            <tubeGeometry args={[c, 48, 0.018, 6, false]} />
            <meshBasicMaterial color={C.net} transparent opacity={opacity} />
          </mesh>
          <mesh ref={(m) => { refs.current[i] = m; }}>
            <sphereGeometry args={[0.085, 16, 16]} />
            <meshBasicMaterial color="#e0fbff" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Scene({ active, onHover, reduceMotion }: Props) {
  const ring = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ring.current && !reduceMotion) ring.current.rotation.z = t * 0.25;
    if (beam.current) beam.current.opacity = 0.45 + (reduceMotion ? 0.2 : Math.sin(t * 3) * 0.2);
  });

  const host = look("host", active, 0.95);
  const kernel = look("kernel", active, 0.55);
  const sec = look("seccomp", active, 0.5);
  const cg = look("cgroups", active, 0.75);
  const ns = look("ns", active, 0.13);
  const priv = look("priv", active, 0.9);

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 10, 6]} intensity={1.3} />
      <pointLight position={[0, 1, 0]} intensity={6} color="#00f0ff" distance={8} />

      {/* host slab */}
      <group {...hoverProps("host", onHover)}>
        <RoundedBox args={[10, 0.5, 6]} radius={0.12} position={[0, -0.25, 0]}>
          <meshStandardMaterial color="#1e293b" transparent opacity={host.opacity} metalness={0.3} roughness={0.6} />
          <Edges color={active === "host" ? "#cbd5e1" : "#334155"} />
        </RoundedBox>
      </group>

      {/* shared kernel */}
      <group {...hoverProps("kernel", onHover)}>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[9, 0.08, 5]} />
          <meshStandardMaterial color={C.kernel} emissive={C.kernel} emissiveIntensity={kernel.glow} transparent opacity={kernel.opacity} />
        </mesh>
      </group>

      {/* seccomp / capabilities filter */}
      <group {...hoverProps("seccomp", onHover)}>
        <mesh position={[0, 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8.4, 4.4, 24, 12]} />
          <meshBasicMaterial color={C.seccomp} wireframe transparent opacity={sec.opacity} />
        </mesh>
      </group>

      {/* cgroups ring */}
      <group {...hoverProps("cgroups", onHover)}>
        <mesh ref={ring} position={[0, 1.15, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.55, 1]}>
          <torusGeometry args={[4.1, 0.05, 12, 96]} />
          <meshStandardMaterial color={C.cgroups} emissive={C.cgroups} emissiveIntensity={cg.glow} transparent opacity={cg.opacity} />
        </mesh>
      </group>

      {/* containers + namespace shells */}
      {CONTAINERS.map((c) => (
        <group key={c.name} position={[c.x, 1.75, 0]}>
          <group {...hoverProps(c.priv ? "priv" : "ns", onHover)}>
            <RoundedBox args={[1.35, 1.55, 1.35]} radius={0.1}>
              <meshStandardMaterial
                color={c.priv ? "#7f1d1d" : "#0c4a6e"}
                emissive={c.priv ? C.priv : "#0891b2"}
                emissiveIntensity={c.priv ? priv.glow * 0.6 : 0.25}
                transparent
                opacity={c.priv ? priv.opacity : 0.95}
                metalness={0.2}
                roughness={0.4}
              />
              <Edges color={c.priv ? C.priv : "#67e8f9"} />
            </RoundedBox>
          </group>
          {/* namespace shell (the privileged one is broken open) */}
          <group {...hoverProps("ns", onHover)}>
            <mesh>
              <boxGeometry args={[1.9, 2.05, 1.9]} />
              <meshStandardMaterial
                color={C.ns}
                transparent
                opacity={c.priv ? ns.opacity * 0.25 : ns.opacity}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
              <Edges color={c.priv ? "#f43f5e" : C.ns} lineWidth={1} scale={1} />
            </mesh>
          </group>
          <Html center position={[0, 1.35, 0]} className="pointer-events-none select-none" zIndexRange={[10, 0]}>
            <span className={`whitespace-nowrap rounded border px-1.5 py-0.5 font-mono text-[10px] ${c.priv ? "border-danger/50 bg-danger/15 text-rose-200" : "border-cyan/30 bg-ink/80 text-cyan"}`}>
              {c.name}{c.priv ? " · privileged" : ""}
            </span>
          </Html>
        </group>
      ))}

      {/* privileged container pierces every layer down to the host */}
      <group {...hoverProps("priv", onHover)}>
        <mesh position={[2.6, 0.45, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 1.9, 16]} />
          <meshBasicMaterial ref={beam} color={C.priv} transparent opacity={0.6} />
        </mesh>
      </group>

      {/* network */}
      <group {...hoverProps("net", onHover)}>
        <Packets reduceMotion={reduceMotion} opacity={active === "net" ? 0.95 : active ? 0.15 : 0.45} />
      </group>

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        autoRotate={!reduceMotion && !active}
        autoRotateSpeed={0.55}
        minPolarAngle={0.5}
        maxPolarAngle={1.35}
        target={[0, 1.1, 0]}
      />
    </>
  );
}

export default function Scene3D(props: Props) {
  return (
    <Canvas
      camera={{ position: [6.4, 5.4, 8.2], fov: 40 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      onPointerMissed={() => props.onHover(null)}
      aria-label="3D model of a container host and its security boundaries"
    >
      <Scene {...props} />
    </Canvas>
  );
}
