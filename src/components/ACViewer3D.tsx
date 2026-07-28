import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei'
import { useMemo, useRef, useState } from 'react'
import type { Group, Mesh } from 'three'

const PARTS = [
  { id: 'head', label: 'HD-011 MELANDER', slot: 'HEAD' },
  { id: 'core', label: 'BD-011 MELANDER', slot: 'CORE' },
  { id: 'arms', label: 'AR-011 MELANDER', slot: 'ARMS' },
  { id: 'legs', label: 'LG-011 MELANDER', slot: 'LEGS' },
  { id: 'gen', label: 'AG-E-013 FENRIR', slot: 'GENERATOR' },
  { id: 'fcs', label: 'FCS-G1/P01', slot: 'FCS' },
] as const

function ArmorMaterial({
  color = '#2e3940',
  emissive = '#e85d2a',
  emissiveIntensity = 0.18,
  metalness = 0.88,
  roughness = 0.28,
}: {
  color?: string
  emissive?: string
  emissiveIntensity?: number
  metalness?: number
  roughness?: number
}) {
  return (
    <meshStandardMaterial
      color={color}
      metalness={metalness}
      roughness={roughness}
      emissive={emissive}
      emissiveIntensity={emissiveIntensity}
    />
  )
}

function AccentMaterial({ color = '#5ec4b8', intensity = 1.1 }: { color?: string; intensity?: number }) {
  return <meshStandardMaterial color={color} emissive={color} emissiveIntensity={intensity} metalness={0.4} roughness={0.25} />
}

/** Soft tapered limb segment — cylinder + end spheres read less blocky than boxes. */
function Limb({
  position,
  rotation,
  length,
  radiusTop,
  radiusBottom,
  color,
}: {
  position: [number, number, number]
  rotation?: [number, number, number]
  length: number
  radiusTop: number
  radiusBottom: number
  color?: string
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <cylinderGeometry args={[radiusTop, radiusBottom, length, 14]} />
        <ArmorMaterial color={color} />
      </mesh>
      <mesh position={[0, length / 2, 0]} castShadow>
        <sphereGeometry args={[radiusTop * 1.05, 16, 16]} />
        <ArmorMaterial color={color} emissiveIntensity={0.12} />
      </mesh>
      <mesh position={[0, -length / 2, 0]} castShadow>
        <sphereGeometry args={[radiusBottom * 1.05, 16, 16]} />
        <ArmorMaterial color={color} emissiveIntensity={0.12} />
      </mesh>
    </group>
  )
}

function ArmoredCoreModel({ boosting }: { boosting: boolean }) {
  const group = useRef<Group>(null)
  const thruster = useRef<Mesh>(null)

  useFrame((_, delta) => {
    if (!group.current) return
    group.current.rotation.y += delta * 0.32
    const t = performance.now() / 1000
    const bob = Math.sin(t * 1.4) * 0.035
    group.current.position.y = bob + (boosting ? 0.12 : 0)
    if (thruster.current) {
      const mat = thruster.current.material as { emissiveIntensity?: number }
      if (mat.emissiveIntensity !== undefined) {
        mat.emissiveIntensity = boosting ? 3.2 + Math.sin(t * 12) * 0.6 : 1.15 + Math.sin(t * 4) * 0.15
      }
    }
  })

  return (
    <group ref={group} position={[0, -0.15, 0]} scale={1.12}>
      {/* Head — rounded helmet + visor */}
      <group position={[0, 1.58, 0.04]}>
        <mesh castShadow scale={[1, 0.92, 1.05]}>
          <sphereGeometry args={[0.22, 24, 20]} />
          <ArmorMaterial color="#343f46" emissiveIntensity={0.28} />
        </mesh>
        <mesh position={[0, -0.02, 0.16]} rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[0.07, 0.14, 6, 12]} />
          <AccentMaterial />
        </mesh>
        <mesh position={[0, 0.12, -0.02]} castShadow>
          <capsuleGeometry args={[0.06, 0.08, 4, 10]} />
          <ArmorMaterial color="#252c31" />
        </mesh>
      </group>

      {/* Neck */}
      <mesh position={[0, 1.38, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.11, 0.14, 12]} />
        <ArmorMaterial color="#252c31" />
      </mesh>

      {/* Core — layered tapered torso */}
      <group position={[0, 1.0, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.28, 0.42, 8, 16]} />
          <ArmorMaterial />
        </mesh>
        <mesh position={[0, 0.05, 0.18]} castShadow scale={[1.15, 0.85, 0.55]}>
          <sphereGeometry args={[0.32, 20, 16]} />
          <ArmorMaterial color="#3a464e" emissiveIntensity={0.22} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.08, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.14, 0.06, 20]} />
          <meshStandardMaterial color="#e85d2a" emissive="#e85d2a" emissiveIntensity={1.5} metalness={0.5} roughness={0.2} />
        </mesh>
        {/* Side skirts */}
        <mesh position={[-0.34, -0.2, 0]} rotation={[0, 0, 0.35]} castShadow scale={[0.35, 0.7, 0.55]}>
          <sphereGeometry args={[0.28, 16, 12]} />
          <ArmorMaterial color="#313b42" />
        </mesh>
        <mesh position={[0.34, -0.2, 0]} rotation={[0, 0, -0.35]} castShadow scale={[0.35, 0.7, 0.55]}>
          <sphereGeometry args={[0.28, 16, 12]} />
          <ArmorMaterial color="#313b42" />
        </mesh>
      </group>

      {/* Shoulders */}
      <mesh position={[-0.52, 1.28, 0]} castShadow>
        <sphereGeometry args={[0.2, 18, 14]} />
        <ArmorMaterial color="#3d9a8f" emissive="#3d9a8f" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[0.52, 1.28, 0]} castShadow>
        <sphereGeometry args={[0.2, 18, 14]} />
        <ArmorMaterial color="#3d9a8f" emissive="#3d9a8f" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[-0.58, 1.34, 0.02]} castShadow scale={[1.2, 0.7, 1]}>
        <sphereGeometry args={[0.16, 14, 12]} />
        <ArmorMaterial color="#2a3338" />
      </mesh>
      <mesh position={[0.58, 1.34, 0.02]} castShadow scale={[1.2, 0.7, 1]}>
        <sphereGeometry args={[0.16, 14, 12]} />
        <ArmorMaterial color="#2a3338" />
      </mesh>

      {/* Arms */}
      <Limb
        position={[-0.72, 0.95, 0.05]}
        rotation={[0.25, 0, 0.28]}
        length={0.42}
        radiusTop={0.1}
        radiusBottom={0.08}
      />
      <Limb
        position={[0.72, 0.95, 0.05]}
        rotation={[0.25, 0, -0.28]}
        length={0.42}
        radiusTop={0.1}
        radiusBottom={0.08}
      />
      <Limb
        position={[-0.88, 0.55, 0.18]}
        rotation={[0.55, 0, 0.12]}
        length={0.38}
        radiusTop={0.075}
        radiusBottom={0.06}
        color="#343f46"
      />
      <Limb
        position={[0.88, 0.55, 0.18]}
        rotation={[0.55, 0, -0.12]}
        length={0.38}
        radiusTop={0.075}
        radiusBottom={0.06}
        color="#343f46"
      />

      {/* Hands / weapon mounts */}
      <mesh position={[-0.98, 0.32, 0.32]} castShadow>
        <sphereGeometry args={[0.07, 12, 12]} />
        <ArmorMaterial />
      </mesh>
      <mesh position={[0.98, 0.32, 0.32]} castShadow>
        <sphereGeometry args={[0.07, 12, 12]} />
        <ArmorMaterial />
      </mesh>

      {/* Weapons — cylindrical barrels */}
      <group position={[1.08, 0.38, 0.42]} rotation={[0.55, 0.05, 0]}>
        <mesh>
          <cylinderGeometry args={[0.045, 0.055, 0.72, 12]} />
          <meshStandardMaterial color="#8a9ba8" metalness={0.95} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.28, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.12, 12]} />
          <ArmorMaterial color="#252c31" />
        </mesh>
      </group>
      <group position={[-1.05, 0.36, 0.28]} rotation={[0.2, -0.05, 0]}>
        <mesh>
          <cylinderGeometry args={[0.07, 0.09, 0.5, 12]} />
          <meshStandardMaterial color="#6b2410" emissive="#e85d2a" emissiveIntensity={0.4} metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.18, 0]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <ArmorMaterial color="#4a1c10" emissiveIntensity={0.3} />
        </mesh>
      </group>

      {/* Back units — rounded pods */}
      <mesh position={[-0.28, 1.22, -0.32]} castShadow>
        <capsuleGeometry args={[0.11, 0.22, 6, 12]} />
        <ArmorMaterial emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0.28, 1.22, -0.32]} castShadow>
        <capsuleGeometry args={[0.11, 0.22, 6, 12]} />
        <ArmorMaterial emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 1.15, -0.38]} castShadow>
        <sphereGeometry args={[0.12, 14, 12]} />
        <ArmorMaterial color="#252c31" />
      </mesh>

      {/* Pelvis */}
      <mesh position={[0, 0.55, 0]} castShadow scale={[1.1, 0.55, 0.85]}>
        <sphereGeometry args={[0.22, 16, 12]} />
        <ArmorMaterial color="#313b42" />
      </mesh>

      {/* Legs — thighs + shins + feet */}
      <Limb position={[-0.2, 0.22, 0.02]} rotation={[0.08, 0, 0.06]} length={0.48} radiusTop={0.12} radiusBottom={0.09} />
      <Limb position={[0.2, 0.22, 0.02]} rotation={[0.08, 0, -0.06]} length={0.48} radiusTop={0.12} radiusBottom={0.09} />
      <Limb
        position={[-0.22, -0.28, 0.06]}
        rotation={[-0.05, 0, 0.04]}
        length={0.42}
        radiusTop={0.085}
        radiusBottom={0.07}
        color="#343f46"
      />
      <Limb
        position={[0.22, -0.28, 0.06]}
        rotation={[-0.05, 0, -0.04]}
        length={0.42}
        radiusTop={0.085}
        radiusBottom={0.07}
        color="#343f46"
      />

      {/* Feet */}
      <mesh position={[-0.24, -0.58, 0.1]} castShadow scale={[1, 0.45, 1.55]}>
        <sphereGeometry args={[0.12, 14, 12]} />
        <ArmorMaterial color="#3d9a8f" emissive="#3d9a8f" emissiveIntensity={0.18} />
      </mesh>
      <mesh position={[0.24, -0.58, 0.1]} castShadow scale={[1, 0.45, 1.55]}>
        <sphereGeometry args={[0.12, 14, 12]} />
        <ArmorMaterial color="#3d9a8f" emissive="#3d9a8f" emissiveIntensity={0.18} />
      </mesh>

      {/* Thruster */}
      <mesh ref={thruster} position={[0, 0.62, -0.28]}>
        <sphereGeometry args={[0.1, 18, 18]} />
        <meshStandardMaterial color="#5ec4b8" emissive="#5ec4b8" emissiveIntensity={1.2} transparent opacity={0.92} />
      </mesh>
      <mesh position={[0, 0.62, -0.38]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.08, 0.18, 12]} />
        <meshStandardMaterial
          color="#5ec4b8"
          emissive="#3d9a8f"
          emissiveIntensity={boosting ? 2.2 : 0.7}
          transparent
          opacity={0.55}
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
            <Canvas camera={{ position: [2.8, 1.55, 3.15], fov: 40 }} shadows>
              <color attach="background" args={['#050708']} />
              <ambientLight intensity={0.4} />
              <directionalLight castShadow position={[4, 6, 3]} intensity={1.45} shadow-mapSize={[1024, 1024]} />
              <pointLight position={[-3, 2, -2]} intensity={0.65} color="#3d9a8f" />
              <pointLight position={[2, 1.2, 2]} intensity={0.55} color="#e85d2a" />
              <ArmoredCoreModel boosting={boosting} />
              <ContactShadows position={[0, -0.72, 0]} opacity={0.5} scale={8} blur={2.8} />
              <Environment preset="night" />
              <OrbitControls enablePan={false} minDistance={2.2} maxDistance={6} maxPolarAngle={Math.PI / 1.9} />
              <gridHelper args={[8, 16, '#3d9a8f', '#1a2428']} position={[0, -0.72, 0]} />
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
