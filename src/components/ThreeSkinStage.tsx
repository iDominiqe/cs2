import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface ThreeSkinStageProps {
  imageUrl?: string;
  rarityColor: string;
  className?: string;
}

function toCorsSafeImageUrl(url: string): string {
  try {
    const u = new URL(url);
    if (
      u.hostname === 'community.akamai.steamstatic.com' ||
      u.hostname === 'cdn.steamstatic.com'
    ) {
      const origin =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
          ? 'https://cs2.idominiqe.com'
          : '';
      return `${origin}/api/img-proxy?url=${encodeURIComponent(url)}`;
    }
  } catch {}
  return url;
}

const FloatingSkinCard: React.FC<{
  texture: THREE.Texture | null;
  rarityColor: string;
  pointer: React.MutableRefObject<{ x: number; y: number }>;
}> = ({ texture, rarityColor, pointer }) => {
  const groupRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const aspect = useMemo(() => {
    if (!texture?.image) return 1.38;
    const img = texture.image as HTMLImageElement;
    if (!img.width || !img.height) return 1.38;
    return Math.max(0.85, Math.min(1.85, img.width / img.height));
  }, [texture]);

  const particleGeo = useMemo(() => {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 6.5;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 3.8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4.5 - 0.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      particleGeo.dispose();
    };
  }, [particleGeo]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      const targetRy = pointer.current.x * 0.55 + Math.sin(t * 0.7) * 0.14;
      const targetRx = -pointer.current.y * 0.35 + Math.cos(t * 0.55) * 0.06;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRy, 0.08);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRx, 0.08);
      groupRef.current.position.y = Math.sin(t * 1.5) * 0.09 + 0.08;
    }
    if (ring1Ref.current) ring1Ref.current.rotation.z += delta * 0.45;
    if (ring2Ref.current) ring2Ref.current.rotation.z -= delta * 0.3;
    if (particlesRef.current) particlesRef.current.rotation.y += delta * 0.05;
  });

  return (
    <>
      <ambientLight intensity={1.15} />
      <pointLight position={[2.8, 2.6, 3.2]} intensity={24} color={rarityColor} />
      <pointLight position={[-2.6, -1.4, 2.6]} intensity={14} color="#00f0ff" />

      <points ref={particlesRef} geometry={particleGeo}>
        <pointsMaterial size={0.04} color={rarityColor} transparent opacity={0.75} sizeAttenuation />
      </points>

      {/* Pedestal rings */}
      <group position={[0, -1.08, 0]} rotation={[-Math.PI / 2.25, 0, 0]}>
        <mesh ref={ring1Ref}>
          <torusGeometry args={[1.45, 0.02, 12, 64]} />
          <meshBasicMaterial color={rarityColor} transparent opacity={0.7} />
        </mesh>
        <mesh ref={ring2Ref}>
          <torusGeometry args={[1.82, 0.014, 12, 64]} />
          <meshBasicMaterial color="#00f0ff" transparent opacity={0.4} />
        </mesh>
      </group>

      {/* Holographic Weapon Plane */}
      <group ref={groupRef}>
        {texture ? (
          <mesh>
            <planeGeometry args={[2.15 * aspect, 2.15]} />
            <meshBasicMaterial
              map={texture}
              transparent
              alphaTest={0.04}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
        ) : (
          <mesh>
            <octahedronGeometry args={[0.9, 1]} />
            <meshStandardMaterial color={rarityColor} wireframe emissive={rarityColor} emissiveIntensity={0.6} />
          </mesh>
        )}
      </group>
    </>
  );
};

export const ThreeSkinStage: React.FC<ThreeSkinStageProps> = ({
  imageUrl,
  rarityColor,
  className = 'h-60 w-full',
}) => {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (!imageUrl) {
      setTexture(null);
      return;
    }
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    const safeUrl = toCorsSafeImageUrl(imageUrl);

    loader.load(
      safeUrl,
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        setTexture(tex);
      },
      undefined,
      () => {
        if (!cancelled) setTexture(null);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointer.current = {
          x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
          y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
        };
      }}
      onMouseLeave={() => {
        pointer.current = { x: 0, y: 0 };
      }}
      className={`relative overflow-hidden rounded-xl border border-cyan-500/25 bg-[#040710] ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 50% 55%, ${rarityColor}26, rgba(4,7,16,0.98) 70%)`,
      }}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0.15, 3.6], fov: 42 }}
        gl={{ alpha: true, antialias: true }}
      >
        <FloatingSkinCard texture={texture} rarityColor={rarityColor} pointer={pointer} />
      </Canvas>
      <div className="pointer-events-none absolute bottom-2 right-2 rounded border border-cyan-500/30 bg-slate-950/80 px-2 py-0.5 font-mono text-[10px] text-cyan-300">
        THREE.JS WebGL 3D
      </div>
    </div>
  );
};

export default ThreeSkinStage;
