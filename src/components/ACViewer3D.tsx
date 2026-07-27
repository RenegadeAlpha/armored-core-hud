import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei'
import { useMemo, useRef, useState } from 'react'
import type { Group } from 'three'

const PARTS = [
  { id: 'head', label: 'HD-011 MELANDER', slot: 'HEAD' },
  { id: 'core', label: 'BD-011 MELANDER', slot: 'CORE' },
  { id: 'arms', label: 'AR-011 MELANDER', slot: 'ARMS' },
  { id: 'legs', label: 'LG-011 MELANDER', slot: 'LEGS' },
  { id: 'gen', label: 'AG-E-013 FENRIR', slot: 'GENERATOR' },
  { id: 'fcs', label: 'FCS-G1/P01', slot: 'FCS' },
] as const

function ArmorMaterial({
  emissive = '#e85d2a',
  emissiveIntensity = 0.25,
}: {
  emissive?: string
  emissiveIntensity?: number
}) {
  return (
    <meshStandardMaterial
      color="#2a3338"
      metalness={0.85}
      roughness={0.35}
      emissive={emissive}
      emissiveIntensity={emissiveIntensity}
    />
  )
}

function ArmoredCoreModel({ boosting }: { boosting: boolean }) {
  const group = useRef<Group>(null)

  useFrame((_, delta) => {
    if (!group.current) return
    group.current.rotation.y += delta * 0.35
    const bob = Math.sin(performance.now() / 700) * 0.04
    group.current.position.y = bob + (boosting ? 0.15 : 0)
  })

  return (
    <group ref={group} position={[0, -0.2, 0]} scale={1.15}>
      <mesh position={[0, 1.55, 0.05]} castShadow>
        <boxGeometry args={[0.42, 0.32, 0.38]} />
        <ArmorMaterial emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 1.55, 0.26]}>
        <boxGeometry args={[0.28, 0.1, 0.08]} />
        <meshStandardMaterial color="#5ec4b8" emissive="#3d9a8f" emissiveIntensity={1.2} />
      </mesh>

      <mesh position={[0, 1.0, 0]} castShadow>
        <boxGeometry args={[0.85, 0.95, 0.55]} />
        <ArmorMaterial />
      </mesh>
      <mesh position={[0, 1.05, 0.3]}>
        <cylinderGeometry args={[0.12, 0.12, 0.08, 16]} />
        <meshStandardMaterial color="#e85d2a" emissive="#e85d2a" emissiveIntensity={1.4} />
      </mesh>

      <mesh position={[-0.7, 1.25, 0]} castShadow>
        <boxGeometry args={[0.45, 0.35, 0.4]} />
        <ArmorMaterial emissive="#3d9a8f" emissiveIntensity={0.15} />
      </mesh>
      <mesh position={[0.7, 1.25, 0]} castShadow>
        <boxGeometry args={[0.45, 0.35, 0.4]} />
        <ArmorMaterial emissive="#3d9a8f" emissiveIntensity={0.15} />
      </mesh>
      <mesh position={[-0.85, 0.7, 0.1]} rotation={[0.2, 0, 0.15]} castShadow>
        <boxGeometry args={[0.28, 0.85, 0.28]} />
        <ArmorMaterial />
      </mesh>
      <mesh position={[0.85, 0.7, 0.1]} rotation={[0.2, 0, -0.15]} castShadow>
        <boxGeometry args={[0.28, 0.85, 0.28]} />
        <ArmorMaterial />
      </mesh>

      <mesh position={[1.05, 0.45, 0.35]} rotation={[0.4, 0, 0]}>
        <boxGeometry args={[0.16, 0.16, 0.7]} />
        <meshStandardMaterial color="#8a9ba8" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position={[-1.05, 0.4, 0.25]} rotation={[0.1, 0, 0]}>
        <boxGeometry args={[0.22, 0.22, 0.55]} />
        <meshStandardMaterial color="#6b2410" emissive="#e85d2a" emissiveIntensity={0.35} />
      </mesh>

      <mesh position={[-0.35, 1.25, -0.4]} castShadow>
        <boxGeometry args={[0.35, 0.55, 0.3]} />
        <ArmorMaterial emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0.35, 1.25, -0.4]} castShadow>
        <boxGeometry args={[0.35, 0.55, 0.3]} />
        <ArmorMaterial emissiveIntensity={0.35} />
      </mesh>

      <mesh position={[-0.28, 0.15, 0]} castShadow>
        <boxGeometry args={[0.32, 0.7, 0.38]} />
        <ArmorMaterial />
      </mesh>
      <mesh position={[0.28, 0.15, 0]} castShadow>
        <boxGeometry args={[0.32, 0.7, 0.38]} />
        <ArmorMaterial />
      </mesh>
      <mesh position={[-0.3, -0.45, 0.05]} castShadow>
        <boxGeometry args={[0.36, 0.55, 0.42]} />
        <ArmorMaterial emissive="#3d9a8f" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[0.3, -0.45, 0.05]} castShadow>
        <boxGeometry args={[0.36, 0.55, 0.42]} />
        <ArmorMaterial emissive="#3d9a8f" emissiveIntensity={0.2} />
      </mesh>

      <mesh position={[0, 0.55, -0.35]}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial
          color="#5ec4b8"
          emissive="#5ec4b8"
          emissiveIntensity={boosting ? 3.5 : 1.2}
          transparent
          opacity={0.9}
        />
      </mesh>
    </group>
  )
}

type Props = {
  open: boolean
  onClose: () => void
  boosting?: boolean
}

export function ACViewer3D({ open, onClose, boosting = false }: Props) {
  const [selected, setSelected] = useState<(typeof PARTS)[number]['id']>('core')
  const active = useMemo(() => PARTS.find((p) => p.id === selected) ?? PARTS[1], [selected])

  if (!open) return null

  return (
    <div className="viewer-overlay" role="dialog" aria-modal="true" aria-label="AC assembly viewer">
      <div className="viewer-shell">
        <header className="viewer-top">
          <div>
            <p className="briefing-kicker">ASSEMBLY BAY // AC-621</p>
            <h2>FRAME VIEWER</h2>
          </div>
          <button type="button" className="briefing-close" onClick={onClose}>
            EXIT BAY
          </button>
        </header>

        <div className="viewer-body">
          <div className="viewer-canvas-wrap">
            <Canvas camera={{ position: [2.8, 1.6, 3.2], fov: 42 }} shadows>
              <color attach="background" args={['#050708']} />
              <ambientLight intensity={0.35} />
              <directionalLight castShadow position={[4, 6, 3]} intensity={1.4} shadow-mapSize={[1024, 1024]} />
              <pointLight position={[-3, 2, -2]} intensity={0.6} color="#3d9a8f" />
              <pointLight position={[2, 1, 2]} intensity={0.5} color="#e85d2a" />
              <ArmoredCoreModel boosting={boosting} />
              <ContactShadows position={[0, -0.85, 0]} opacity={0.55} scale={8} blur={2.5} />
              <Environment preset="night" />
              <OrbitControls enablePan={false} minDistance={2.2} maxDistance={6} maxPolarAngle={Math.PI / 1.9} />
              <gridHelper args={[8, 16, '#3d9a8f', '#1a2428']} position={[0, -0.85, 0]} />
            </Canvas>
            <p className="viewer-hint">DRAG TO ORBIT · SCROLL TO ZOOM</p>
          </div>

          <aside className="viewer-parts">
            <h3>LOADOUT SCHEMATIC</h3>
            <ul>
              {PARTS.map((part) => (
                <li key={part.id}>
                  <button
                    type="button"
                    className={selected === part.id ? 'active' : ''}
                    onClick={() => setSelected(part.id)}
                  >
                    <em>{part.slot}</em>
                    <span>{part.label}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="viewer-part-detail">
              <p className="slot">{active.slot}</p>
              <p className="name">{active.label}</p>
              <p className="desc">
                Melander-line bipedal frame. Balanced ACS tolerance with mid-weight EN economy — suited for Grid
                sorties and Coral-dense theaters.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
