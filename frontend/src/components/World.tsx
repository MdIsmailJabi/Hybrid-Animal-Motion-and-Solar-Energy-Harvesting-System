import {useEffect,useMemo,useState} from 'react'
import {Canvas} from '@react-three/fiber'
import {OrbitControls, Sky, ContactShadows} from '@react-three/drei'
import * as THREE from 'three'
import Animal, { type AnimalType } from './Animal'
function Terrain(){
 const geo=useMemo(()=>{
  const n=120, span=100, g=new THREE.PlaneGeometry(span,span,n-1,n-1);g.rotateX(-Math.PI/2);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);
   const hill=2.5*Math.sin(x*.075)*Math.cos(z*.062);
   const ridge=5.0*Math.exp(-((x-24)**2)/210)*Math.cos(z*.035);
   const mountain=8.5*Math.exp(-(((x+28)**2)/260+((z-8)**2)/900));
   const field=.2*Math.sin(x*.19)*Math.sin(z*.16);
   p.setY(i,hill+ridge+mountain+field);
  }g.computeVertexNormals();return g;
 },[])
 return <group>
  <mesh geometry={geo} receiveShadow><meshStandardMaterial color="#63864a" roughness={1} vertexColors={false}/></mesh>
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.3,0]}><planeGeometry args={[180,180]}/><meshStandardMaterial color="#38563a"/></mesh>
  {/* farm plots */}
  {Array.from({length:7},(_,i)=><mesh key={i} rotation={[-Math.PI/2,0,0]} position={[-28+i*9,.04,12]}><planeGeometry args={[5,35]}/><meshStandardMaterial color={i%2?'#718b45':'#9a9a52'}/></mesh>)}
  {/* winding dirt track */}
  <mesh rotation={[-Math.PI/2,0,0]} position={[0,.06,-12]}><planeGeometry args={[3,85]}/><meshStandardMaterial color="#9b805c"/></mesh>
  {/* forest patches */}
  {Array.from({length:90},(_,i)=>{const x=-42+(i*17%83),z=-42+(i*29%80);return <group key={i} position={[x,0,z]}>
   <mesh position={[0,1,0]}><cylinderGeometry args={[.12,.2,2,6]}/><meshStandardMaterial color="#59452e"/></mesh>
   <mesh position={[0,2.25,0]}><coneGeometry args={[1.05,2.6,7]}/><meshStandardMaterial color={i%3?'#315b35':'#426b3a'}/></mesh>
  </group>})}
  {/* solar array */}
  {Array.from({length:8},(_,i)=><group key={i} position={[22,1.3,-22+i*2.3]} rotation={[-.28,0,0]}>
   <meshStandardMaterial  color="#173e66"  metalness={0.65}  roughness={0.3} />
   <mesh position={[0,-.55,0]}><cylinderGeometry args={[.07,.09,1.1,8]}/><meshStandardMaterial color="#777"/></mesh>
  </group>)}
 </group>
}
function Scene({state, animalType}:{state:any;animalType:AnimalType}){
 return <>
  <color attach="background" args={['#b9d1dc']}/><fog attach="fog" args={['#b9d1dc',65,155]}/>
  <Sky distance={450000} sunPosition={[80,65,20]} inclination={.48} azimuth={.25}/>
  <ambientLight intensity={.65}/><directionalLight position={[35,55,20]} intensity={2.1} castShadow shadow-mapSize={[2048,2048]}/>
  <Terrain/><Animal state={state} animalType={animalType}/>
  <ContactShadows position={[0,.02,0]} opacity={.35} scale={55} blur={2.5} far={12}/>
  <OrbitControls makeDefault maxPolarAngle={Math.PI/2.05} minDistance={8} maxDistance={100}/>
 </>
}
export default function World({state,animalType='cow'}:{state:any;animalType?:AnimalType}){
 return <Canvas shadows camera={{position:[28,22,34],fov:48}} dpr={[1,1.7]}>
  <Scene state={state} animalType={animalType}/>
 </Canvas>
}
