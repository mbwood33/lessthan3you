import React, { useRef, useMemo, useState, Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Text3D, Environment, Center, useGLTF } from '@react-three/drei'
import * as THREE from 'three'

const FONT_URL = 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/fonts/helvetiker_bold.typeface.json'

function HeartParticles() {
  const meshRef = useRef()
  const count = 12

  const particles = useMemo(() => {
    const temp = []
    for (let i = 0; i < count; i++) {
      temp.push({
        t: Math.random() * 100,
        factor: 0.3 + Math.random() * 0.7,
        speed: 0.8 + Math.random() * 1.5,
        x: (Math.random() - 0.5) * 4,
        y: (Math.random() - 0.5) * 4,
        z: (Math.random() - 0.5) * 4,
        rotY: Math.random() * Math.PI,
      })
    }
    return temp
  }, [])

  const dummy = useMemo(() => new THREE.Object3D(), [])
  const shape = useMemo(() => {
    const s = new THREE.Shape()
    const x = 0, y = 0
    s.moveTo(x + 5, y + 5)
    s.bezierCurveTo(x + 5, y + 5, x + 4, y, x, y)
    s.bezierCurveTo(x - 6, y, x - 6, y + 7, x - 6, y + 7)
    s.bezierCurveTo(x - 6, y + 11, x - 2, y + 15.4, x + 5, y + 19)
    s.bezierCurveTo(x + 12, y + 15.4, x + 16, y + 11, x + 16, y + 7)
    s.bezierCurveTo(x + 16, y + 7, x + 16, y, x + 10, y)
    s.bezierCurveTo(x + 7, y, x + 5, y + 5, x + 5, y + 5)
    return s
  }, [])

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    particles.forEach((particle, i) => {
      let { factor, speed, x, y, z } = particle
      particle.t += speed * delta
      const t = particle.t

      const dist = (t % 3) * factor
      const scale = Math.max(0, 1 - (dist / 3)) * 0.02 // Shrink as they travel

      dummy.position.set(x * dist, y * dist - 0.5, z * dist)
      dummy.rotation.set(t * 0.5, particle.rotY + t * 2, Math.PI)
      dummy.scale.set(scale, scale, scale)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <extrudeGeometry args={[shape, { depth: 1, bevelEnabled: false, curveSegments: 1 }]} />
      <meshBasicMaterial color="#ff3366" />
    </instancedMesh>
  )
}

function Letter({ char, offset }) {
  const ref = useRef()
  const matRef = useRef()
  const [targetRot, setTargetRot] = useState(0)

  useFrame((state, delta) => {
    if (!ref.current) return;

    // Float gently
    const floatY = Math.sin(state.clock.elapsedTime * 2 + offset) * 0.3
    ref.current.position.y = 6 + floatY

    // Rotate quickly sometimes
    if (Math.random() < 0.005) {
      setTargetRot(r => r + Math.PI * 2)
    }
    ref.current.rotation.y = THREE.MathUtils.lerp(ref.current.rotation.y, targetRot, 0.1)

    // Flash aggressively
    if (matRef.current) {
      if (Math.random() < 0.08) {
        matRef.current.emissiveIntensity = 2 + Math.random() * 3
        matRef.current.color.set('#ffffff')
      } else {
        matRef.current.emissiveIntensity = THREE.MathUtils.lerp(matRef.current.emissiveIntensity, 0, 0.1)
        matRef.current.color.set('#ff1155')
      }
    }
  })

  return (
    <group position={[offset, 6, 0]} ref={ref}>
      <Center>
        <Text3D
          font={FONT_URL}
          size={1.2}
          height={0.3}
          curveSegments={4}
          bevelEnabled
          bevelThickness={0.05}
          bevelSize={0.02}
          bevelSegments={2}
        >
          {char}
          <meshStandardMaterial
            ref={matRef}
            color="#ff1155"
            emissive="#ff1155"
            emissiveIntensity={0}
            roughness={0.2}
            metalness={0.8}
            toneMapped={false}
          />
        </Text3D>
      </Center>
      <HeartParticles />
    </group>
  )
}

function Letters() {
  const chars = [
    { char: 'I', offset: -7 },
    { char: '<', offset: -4.5 },
    { char: '3', offset: -3 },
    { char: 'U', offset: -0.5 },
    { char: 'M', offset: 2 },
    { char: 'A', offset: 3.5 },
    { char: 'S', offset: 5 },
    { char: 'O', offset: 6.5 },
    { char: 'N', offset: 8 },
  ]

  return (
    <>
      {chars.map((item, i) => (
        <Letter key={i} char={item.char} offset={item.offset} />
      ))}
    </>
  )
}

function Heart() {
  const ref = useRef()
  const matRef = useRef()
  const { nodes } = useGLTF('/heart1.glb')

  const geometry = useMemo(() => {
    const meshNode = Object.values(nodes).find(n => n.isMesh)
    return meshNode ? meshNode.geometry : null
  }, [nodes])

  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 1.5 // Spins horizontally (around Y axis)
    }
    if (matRef.current) {
      // Shifting rainbow colors
      const hue = (state.clock.elapsedTime * 0.2) % 1
      matRef.current.color.setHSL(hue, 1, 0.5)
    }
  })

  if (!geometry) return null

  return (
    <group position={[0, 0, 0]}>
      <group ref={ref}>
        <Center>
          <group rotation={[0, 0, 0]}>
            <mesh scale={3.75} geometry={geometry}>
              <meshPhysicalMaterial
                ref={matRef}
                flatShading
                roughness={0.1}
                metalness={0.7}
                clearcoat={1.0}
                clearcoatRoughness={0.1}
              />
            </mesh>
          </group>
        </Center>
      </group>
    </group>
  )
}
useGLTF.preload('/heart1.glb')

function Scene() {
  return (
    <>
      <Heart />
      <Letters />
    </>
  )
}

export default function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#050510' }}>
      <Canvas
        camera={{ position: [0, 0, 15], fov: 60 }}
        dpr={0.25}
        gl={{ antialias: false }}
        style={{ imageRendering: 'pixelated' }}
      >
        <color attach="background" args={['#050510']} />

        <ambientLight intensity={0.4} />
        <pointLight position={[10, 10, 10]} intensity={2.5} color="#ffffff" />
        <pointLight position={[-10, -10, -5]} intensity={1.5} color="#00ffff" />

        <Environment preset="city" />

        <Suspense fallback={null}>
          <Scene />
        </Suspense>

        <OrbitControls enableZoom={true} enablePan={true} />
      </Canvas>
    </div>
  )
}
