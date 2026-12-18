"use client"

import { useMemo, useRef, useState, type ReactNode } from "react"
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber"
import {
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  MeshDistortMaterial,
} from "@react-three/drei"
import * as THREE from "three"

const PALETTE = {
  sage: "#8aa38b",
  sageSoft: "#e3eadf",
  forest: "#3f5a45",
  clay: "#c0775a",
  claySoft: "#f3e1d6",
  ivory: "#fdfbf7",
}

/** Glossy breathing orb in the middle. Hover makes it ripple, click gives it a squish. */
function CalmOrb({ still }: { still: boolean }) {
  const mesh = useRef<THREE.Mesh>(null)
  const [hovered, setHovered] = useState(false)
  const squish = useRef(0)

  useFrame((state, delta) => {
    if (!mesh.current) return
    const t = state.clock.elapsedTime
    const breath = still ? 1 : 1 + Math.sin(t * 0.9) * 0.035
    squish.current = THREE.MathUtils.damp(squish.current, 0, 4, delta)
    const s = squish.current
    mesh.current.scale.set(breath * (1 + s * 0.18), breath * (1 - s * 0.22), breath * (1 + s * 0.18))
  })

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    squish.current = 1
  }

  return (
    <mesh
      ref={mesh}
      onClick={onClick}
      onPointerOver={() => {
        setHovered(true)
        document.body.style.cursor = "pointer"
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = ""
      }}
    >
      <sphereGeometry args={[1.15, 96, 96]} />
      <MeshDistortMaterial
        color={PALETTE.sage}
        roughness={0.18}
        metalness={0.05}
        distort={still ? 0.18 : hovered ? 0.42 : 0.26}
        speed={still ? 0 : hovered ? 2.6 : 1.4}
      />
    </mesh>
  )
}

/** A flattened, river-stone pebble. */
function Pebble({
  position,
  scale,
  color,
  speed,
  still,
}: {
  position: [number, number, number]
  scale: number
  color: string
  speed: number
  still: boolean
}) {
  return (
    <Float speed={still ? 0 : speed} rotationIntensity={0.8} floatIntensity={1.2}>
      <mesh position={position} scale={[scale, scale * 0.62, scale * 0.85]} rotation={[0.4, 0.3, 0.2]}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.02} />
      </mesh>
    </Float>
  )
}

/** A soft extruded leaf. */
function Leaf({
  position,
  rotation,
  scale,
  color,
  still,
}: {
  position: [number, number, number]
  rotation: [number, number, number]
  scale: number
  color: string
  still: boolean
}) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(0, -1)
    shape.bezierCurveTo(0.75, -0.55, 0.75, 0.55, 0, 1)
    shape.bezierCurveTo(-0.75, 0.55, -0.75, -0.55, 0, -1)
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 6,
      curveSegments: 32,
    })
    g.center()
    return g
  }, [])

  return (
    <Float speed={still ? 0 : 1.6} rotationIntensity={1.4} floatIntensity={1.6}>
      <mesh geometry={geometry} position={position} rotation={rotation} scale={scale}>
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
    </Float>
  )
}

/** Thin clay ring that slowly orbits the orb. */
function Halo({ still }: { still: boolean }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (ref.current && !still) ref.current.rotation.z += delta * 0.25
  })
  return (
    <mesh ref={ref} rotation={[Math.PI / 2.4, 0.2, 0]}>
      <torusGeometry args={[1.75, 0.025, 24, 160]} />
      <meshStandardMaterial color={PALETTE.clay} roughness={0.3} metalness={0.2} />
    </mesh>
  )
}

/** Tilts the whole scene gently toward the pointer. */
function Parallax({ children, still }: { children: ReactNode; still: boolean }) {
  const group = useRef<THREE.Group>(null)
  useFrame((state, delta) => {
    if (!group.current || still) return
    const { x, y } = state.pointer
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, x * 0.35, 3, delta)
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, -y * 0.2, 3, delta)
  })
  return <group ref={group}>{children}</group>
}

export default function GardenScene({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const still = reducedMotion
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.2, 5.4], fov: 40 }}
      gl={{ antialias: true, alpha: true }}
      frameloop={still ? "demand" : "always"}
      style={{ background: "transparent", touchAction: "pan-y" }}
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} color="#fff6e8" />
      <directionalLight position={[-4, -1, -2]} intensity={0.4} color={PALETTE.sage} />

      {/* Local studio lighting, no network HDRI */}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2} position={[0, 4, 2]} scale={[6, 2, 1]} color="#fff6e8" />
        <Lightformer form="circle" intensity={1.2} position={[-4, 1, 1]} scale={3} color={PALETTE.sageSoft} />
        <Lightformer form="circle" intensity={0.9} position={[4, -1, 2]} scale={2.5} color={PALETTE.claySoft} />
      </Environment>

      <Parallax still={still}>
        <Float speed={still ? 0 : 1.2} rotationIntensity={0.25} floatIntensity={0.6}>
          <CalmOrb still={still} />
          <Halo still={still} />
        </Float>

        <Pebble position={[-1.9, -0.9, 0.6]} scale={0.38} color={PALETTE.clay} speed={1.8} still={still} />
        <Pebble position={[1.95, 1.05, -0.3]} scale={0.28} color={PALETTE.ivory} speed={2.2} still={still} />
        <Pebble position={[1.6, -1.25, 0.9]} scale={0.22} color={PALETTE.sageSoft} speed={2.6} still={still} />
        <Pebble position={[-1.55, 1.35, -0.6]} scale={0.18} color={PALETTE.claySoft} speed={2} still={still} />

        <Leaf position={[1.35, 0.25, 1.3]} rotation={[0.3, -0.5, -0.8]} scale={0.32} color={PALETTE.forest} still={still} />
        <Leaf position={[-1.3, 0.35, 1.1]} rotation={[-0.2, 0.6, 0.9]} scale={0.24} color={PALETTE.sage} still={still} />
      </Parallax>

      <ContactShadows position={[0, -1.95, 0]} opacity={0.28} scale={8} blur={2.6} far={3} color={PALETTE.forest} />
    </Canvas>
  )
}
