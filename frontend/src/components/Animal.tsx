import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export type AnimalType = 'cow' | 'sheep' | 'buffalo' | 'ox' | 'yak'

function terrainHeight(x: number, z: number) {
  const hill = 2.5 * Math.sin(x * .075) * Math.cos(z * .062)
  const ridge = 5.0 * Math.exp(-((x - 24) ** 2) / 210) * Math.cos(z * .035)
  const mountain = 8.5 * Math.exp(-(((x + 28) ** 2) / 260 + ((z - 8) ** 2) / 900))
  const field = .2 * Math.sin(x * .19) * Math.sin(z * .16)
  return hill + ridge + mountain + field
}

const specs: Record<AnimalType, { coat: string; face: string; leg: string; bulk: number; wool: boolean; horns: boolean; hump: boolean }> = {
  cow: { coat: '#8b6546', face: '#8b6546', leg: '#49372c', bulk: 1, wool: false, horns: false, hump: false },
  sheep: { coat: '#eee6d6', face: '#80706a', leg: '#493b38', bulk: .82, wool: true, horns: false, hump: false },
  buffalo: { coat: '#493b36', face: '#493b36', leg: '#362d2a', bulk: 1.13, wool: false, horns: true, hump: true },
  ox: { coat: '#a4784f', face: '#a4784f', leg: '#59402f', bulk: 1.13, wool: false, horns: true, hump: true },
  yak: { coat: '#49372f', face: '#49372f', leg: '#362921', bulk: 1.08, wool: true, horns: true, hump: true },
}

export default function Animal({ state, animalType = 'cow' }: { state: any; animalType?: AnimalType }) {
  const group = useRef<THREE.Group>(null)
  const legs = useRef<(THREE.Group | null)[]>([])
  const spec = specs[animalType] ?? specs.cow
  const coat = useMemo(() => new THREE.MeshStandardMaterial({ color: spec.coat, roughness: .88 }), [spec.coat])
  const face = useMemo(() => new THREE.MeshStandardMaterial({ color: spec.face, roughness: .9 }), [spec.face])
  const leg = useMemo(() => new THREE.MeshStandardMaterial({ color: spec.leg, roughness: .9 }), [spec.leg])
  const wool = useMemo(() => new THREE.MeshStandardMaterial({ color: spec.coat, roughness: 1 }), [spec.coat])
  const horn = useMemo(() => new THREE.MeshStandardMaterial({ color: animalType === 'buffalo' ? '#25211f' : '#d8c8a5', roughness: .75 }), [animalType])
  useFrame(({ clock }) => {
    if (!group.current) return
    const active = state?.animal?.activity ?? .7, t = state?.time_s ?? clock.elapsedTime
    const x = state?.animal?.position_x ?? 0, z = state?.animal?.position_z ?? 0
    group.current.position.set(x, terrainHeight(x, z) + .18, z)
    group.current.rotation.y = Math.atan2(-Math.cos(t * .025), Math.sin(t * .025))
    const phase = t * (state?.animal?.gait_frequency_hz ?? 1.4) * Math.PI * 2
    legs.current.forEach((item, i) => { if (item) item.rotation.x = active * Math.sin(phase + (i % 2) * Math.PI + (i > 1 ? Math.PI : 0)) * .42 })
    group.current.position.y = terrainHeight(x, z) + .18 + Math.abs(Math.sin(phase)) * active * .035
  })
  const legPositions: [number, number, number][] = [[-.48, 0, .42], [.48, 0, .42], [-.48, 0, -.42], [.48, 0, -.42]]
  return <group ref={group} scale={1.15 * spec.bulk}>
    <mesh position={[0, 1.15, 0]} material={coat} castShadow><capsuleGeometry args={[spec.wool ? .55 : .48, .95, 8, 16]}/></mesh>
    {spec.wool && [[-.4, 1.35, 0], [.4, 1.35, 0], [0, 1.55, .15], [0, .95, -.25], [-.38, 1.05, -.25], [.38, 1.05, -.25]].map((p, i) => <mesh key={i} position={p as [number, number, number]} material={wool} castShadow><sphereGeometry args={[.28, 12, 10]}/></mesh>)}
    {spec.hump && <mesh position={[0, 1.82, -.2]} scale={[1, .72, 1.12]} material={coat} castShadow><sphereGeometry args={[.47, 16, 12]}/></mesh>}
    <mesh position={[0, 1.35, .82]} rotation={[.15, 0, 0]} material={coat} castShadow><capsuleGeometry args={[.25, .48, 6, 12]}/></mesh>
    <mesh position={[0, 1.25, 1.13]} material={face} castShadow><sphereGeometry args={[.23, 16, 12]}/></mesh>
    <mesh position={[0, 1.06, 1.31]} castShadow><boxGeometry args={[.27, .13, .28]}/><meshStandardMaterial color={animalType === 'sheep' ? '#a67873' : '#c18a78'}/></mesh>
    {[[-.15, 1.37, 1.28], [.15, 1.37, 1.28]].map((p, i) => <mesh key={i} position={p as [number, number, number]}><sphereGeometry args={[.035, 8, 8]}/><meshBasicMaterial color="#171717"/></mesh>)}
    {spec.horns && [[-.28, 1.52, .76], [.28, 1.52, .76]].map((p, i) => <mesh key={i} position={p as [number, number, number]} rotation={[0, 0, (i ? 1 : -1) * -.7]} material={horn} castShadow><coneGeometry args={[.085, animalType === 'buffalo' ? .7 : .45, 10]}/></mesh>)}
    {legPositions.map((p, i) => <group key={i} ref={el => { legs.current[i] = el }} position={p}>
      <mesh position={[0, -.43, 0]} material={leg} castShadow><capsuleGeometry args={[.105, .65, 5, 8]}/></mesh>
      <mesh position={[0, -.79, .04]} castShadow><boxGeometry args={[.22, .13, .27]}/><meshStandardMaterial color="#211d1a"/></mesh>
    </group>)}
    <mesh position={[0, 1.35, -.82]} rotation={[.5, 0, 0]}><cylinderGeometry args={[.035, .018, .55, 8]}/><meshStandardMaterial color={spec.leg}/></mesh>
  </group>
}
