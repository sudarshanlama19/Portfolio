import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, EyeOff } from 'lucide-react';

interface InteractiveScene3DProps {
  className?: string;
}

export const InteractiveScene3D: React.FC<InteractiveScene3DProps> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const isPlayingRef = useRef<boolean>(true);
  const startLoopRef = useRef<(() => void) | null>(null);
  isPlayingRef.current = isPlaying;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      isPlayingRef.current = false;
      setIsPlaying(false);
    }

    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
    if (!gl) {
      setIsSupported(false);
      return;
    }
    if ('getExtension' in gl && typeof gl.getExtension === 'function') {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }

    const isMobile = window.innerWidth < 768;
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 26;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isMobile,
        powerPreference: 'high-performance',
      });
    } catch {
      setIsSupported(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    // Subtle geometric form with restrained opacity
    const polyGeometry = new THREE.IcosahedronGeometry(isMobile ? 4.4 : 5.6, 1);
    const wireframeMaterial = new THREE.MeshBasicMaterial({
      color: 0x8B5CF6,
      wireframe: true,
      transparent: true,
      opacity: isMobile ? 0.08 : 0.11,
    });
    const centralPoly = new THREE.Mesh(polyGeometry, wireframeMaterial);
    mainGroup.add(centralPoly);

    const ringGeometry = new THREE.TorusGeometry(isMobile ? 7.0 : 8.8, 0.03, 8, isMobile ? 36 : 48);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xF5F5F0,
      transparent: true,
      opacity: 0.06,
    });
    const orbitRing = new THREE.Mesh(ringGeometry, ringMaterial);
    orbitRing.rotation.x = Math.PI / 3;
    mainGroup.add(orbitRing);

    // Quiet drifting particle constellation
    const particleCount = isMobile ? 36 : 64;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleSpeeds: { x: number; y: number; z: number }[] = [];
    const spread = isMobile ? 26 : 40;

    for (let i = 0; i < particleCount; i++) {
      const idx = i * 3;
      particlePositions[idx] = (Math.random() - 0.5) * spread;
      particlePositions[idx + 1] = (Math.random() - 0.5) * spread;
      particlePositions[idx + 2] = (Math.random() - 0.5) * (spread * 0.65);

      particleSpeeds.push({
        x: (Math.random() - 0.5) * 0.003,
        y: (Math.random() - 0.5) * 0.003,
        z: (Math.random() - 0.5) * 0.003,
      });
    }

    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    const particleMaterial = new THREE.PointsMaterial({
      color: 0xA78BFA,
      size: isMobile ? 0.24 : 0.3,
      transparent: true,
      opacity: 0.35,
    });

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    const maxConnections = particleCount * 3;
    const linePositions = new Float32Array(maxConnections * 6);
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));

    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0x8B5CF6,
      transparent: true,
      opacity: isMobile ? 0.07 : 0.1,
    });

    const lineMesh = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lineMesh);

    let targetRotationX = 0;
    let targetRotationY = 0;
    let currentRotationX = 0;
    let currentRotationY = 0;
    let mouseWorldX = 0;
    let mouseWorldY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      const mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
      targetRotationY = mouseX * 0.28;
      targetRotationX = -mouseY * 0.22;
      mouseWorldX = mouseX * (spread * 0.32);
      mouseWorldY = mouseY * (spread * 0.32);
    };

    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    if (isFinePointer) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
    }
    window.addEventListener('resize', handleResize);

    // Render one initial frame so paused reduced-motion still shows subtle atmosphere
    renderer.render(scene, camera);

    let animationFrameId: number | null = null;
    const clock = new THREE.Clock();

    const stopLoop = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    const animate = () => {
      if (!isPlayingRef.current || document.hidden) {
        animationFrameId = null;
        return;
      }

      animationFrameId = requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();

      currentRotationX += (targetRotationX - currentRotationX) * 0.04;
      currentRotationY += (targetRotationY - currentRotationY) * 0.04;

      mainGroup.rotation.x = currentRotationX + elapsedTime * 0.045;
      mainGroup.rotation.y = currentRotationY + elapsedTime * 0.06;
      orbitRing.rotation.z += 0.002;

      const positions = particleGeometry.attributes.position.array as Float32Array;
      const b = spread / 2;

      for (let i = 0; i < particleCount; i++) {
        const idx = i * 3;
        positions[idx] += particleSpeeds[i].x;
        positions[idx + 1] += particleSpeeds[i].y;
        positions[idx + 2] += particleSpeeds[i].z;

        const dx = positions[idx] - mouseWorldX;
        const dy = positions[idx + 1] - mouseWorldY;
        const distToMouse = Math.sqrt(dx * dx + dy * dy);
        if (distToMouse < 5.5 && distToMouse > 0.1) {
          const force = (5.5 - distToMouse) * 0.007;
          positions[idx] += (dx / distToMouse) * force;
          positions[idx + 1] += (dy / distToMouse) * force;
        }

        if (positions[idx] > b) positions[idx] = -b;
        if (positions[idx] < -b) positions[idx] = b;
        if (positions[idx + 1] > b) positions[idx + 1] = -b;
        if (positions[idx + 1] < -b) positions[idx + 1] = b;
      }
      particleGeometry.attributes.position.needsUpdate = true;

      let lineIndex = 0;
      const connectionDist = isMobile ? 4.0 : 4.8;
      const lineArray = lineGeometry.attributes.position.array as Float32Array;

      for (let i = 0; i < particleCount && lineIndex < maxConnections * 6; i++) {
        const p1x = positions[i * 3];
        const p1y = positions[i * 3 + 1];
        const p1z = positions[i * 3 + 2];

        for (let j = i + 1; j < particleCount && lineIndex < maxConnections * 6; j++) {
          const p2x = positions[j * 3];
          const p2y = positions[j * 3 + 1];
          const p2z = positions[j * 3 + 2];
          const dist = Math.sqrt((p1x - p2x) ** 2 + (p1y - p2y) ** 2 + (p1z - p2z) ** 2);

          if (dist < connectionDist) {
            lineArray[lineIndex++] = p1x;
            lineArray[lineIndex++] = p1y;
            lineArray[lineIndex++] = p1z;
            lineArray[lineIndex++] = p2x;
            lineArray[lineIndex++] = p2y;
            lineArray[lineIndex++] = p2z;
          }
        }
      }

      lineGeometry.setDrawRange(0, lineIndex / 3);
      lineGeometry.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
    };

    const startLoop = () => {
      if (animationFrameId === null && isPlayingRef.current && !document.hidden) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };
    startLoopRef.current = startLoop;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else if (isPlayingRef.current) {
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (isPlayingRef.current) {
      startLoop();
    }

    return () => {
      startLoopRef.current = null;
      stopLoop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (isFinePointer) {
        window.removeEventListener('mousemove', handleMouseMove);
      }
      window.removeEventListener('resize', handleResize);
      polyGeometry.dispose();
      wireframeMaterial.dispose();
      ringGeometry.dispose();
      ringMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
      renderer.dispose();
      if (container && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (isPlaying) {
      startLoopRef.current?.();
    }
  }, [isPlaying]);

  if (!isSupported) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      >
        <div
          className="absolute -top-[20%] left-1/2 -translate-x-1/2 w-[70vw] h-[50vw] max-w-[900px] max-h-[600px] rounded-full opacity-[0.14]"
          style={{
            background: 'radial-gradient(ellipse at center, #172554 0%, transparent 70%)',
          }}
        />
      </div>

      <div
        ref={containerRef}
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-85 ${className}`}
      />

      {/* Quiet bottom-right ambient motion toggle */}
      <div className="fixed bottom-5 left-5 z-30 select-none">
        <button
          onClick={() => setIsPlaying((p) => !p)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0F182D]/90 hover:bg-[#172554] text-[#A8B3C8] hover:text-[#F5F5F0] border border-[#F5F5F0]/15 text-[11px] font-medium backdrop-blur-sm transition-colors cursor-pointer"
          title={isPlaying ? 'Pause background motion' : 'Play background motion'}
          aria-label="Toggle 3D background motion"
        >
          {isPlaying ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{isPlaying ? 'Motion on' : 'Motion off'}</span>
        </button>
      </div>
    </>
  );
};
