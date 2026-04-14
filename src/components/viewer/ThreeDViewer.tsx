'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import * as THREE from 'three';
import { useFloorPlanStore } from '@/store/floorPlanStore';
import { Button } from '@/components/ui/button';
import { Camera, Eye, EyeOff } from 'lucide-react';

const WALL_HEIGHT = 2.8;
const WALL_THICKNESS = 0.15;
const FLOOR_Y = 0.01;

export function ThreeDViewer() {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    roomGroup: THREE.Group;
    animationId: number;
    isMouseDown: boolean;
    lastMouse: { x: number; y: number };
    cameraAngle: { theta: number; phi: number; distance: number };
    target: THREE.Vector3;
  } | null>(null);
  const [wallsVisible, setWallsVisible] = useState(true);

  const { rooms } = useFloorPlanStore();

  const initScene = useCallback(() => {
    if (!mountRef.current) return;

    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    scene.fog = new THREE.FogExp2(0x1a1a2e, 0.015);

    // Camera
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    camera.position.set(15, 15, 15);
    camera.lookAt(0, 0, 0);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Lighting
    const ambient = new THREE.AmbientLight(0x404060, 1.5);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffffff, 2);
    dirLight.position.set(15, 20, 10);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 100;
    dirLight.shadow.camera.left = -30;
    dirLight.shadow.camera.right = 30;
    dirLight.shadow.camera.top = 30;
    dirLight.shadow.camera.bottom = -30;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0x53d8fb, 0.5);
    fillLight.position.set(-10, 10, -10);
    scene.add(fillLight);

    // Ground plane
    const groundGeo = new THREE.PlaneGeometry(100, 100);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1e1e30,
      roughness: 0.9,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    ground.receiveShadow = true;
    scene.add(ground);

    // Grid helper
    const grid = new THREE.GridHelper(100, 100, 0x2a2a4a, 0x1e1e3a);
    grid.position.y = 0;
    scene.add(grid);

    // Room group
    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    // Mouse orbit state
    const state = {
      scene,
      camera,
      renderer,
      roomGroup,
      animationId: 0,
      isMouseDown: false,
      lastMouse: { x: 0, y: 0 },
      cameraAngle: { theta: Math.PI / 4, phi: Math.PI / 4, distance: 25 },
      target: new THREE.Vector3(5, 0, 5),
    };

    // Update camera from angle
    const updateCamera = () => {
      const { theta, phi, distance } = state.cameraAngle;
      state.camera.position.x =
        state.target.x + distance * Math.sin(phi) * Math.cos(theta);
      state.camera.position.y = state.target.y + distance * Math.cos(phi);
      state.camera.position.z =
        state.target.z + distance * Math.sin(phi) * Math.sin(theta);
      state.camera.lookAt(state.target);
    };
    updateCamera();

    // Mouse/touch events for orbit
    const onMouseDown = (e: MouseEvent) => {
      state.isMouseDown = true;
      state.lastMouse = { x: e.clientX, y: e.clientY };
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!state.isMouseDown) return;
      const dx = e.clientX - state.lastMouse.x;
      const dy = e.clientY - state.lastMouse.y;
      state.cameraAngle.theta -= dx * 0.005;
      state.cameraAngle.phi = Math.max(
        0.1,
        Math.min(Math.PI / 2 - 0.05, state.cameraAngle.phi - dy * 0.005)
      );
      state.lastMouse = { x: e.clientX, y: e.clientY };
      updateCamera();
    };
    const onMouseUp = () => {
      state.isMouseDown = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      state.cameraAngle.distance = Math.max(
        5,
        Math.min(60, state.cameraAngle.distance + e.deltaY * 0.02)
      );
      updateCamera();
    };

    // Touch events for mobile orbit
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        state.isMouseDown = true;
        state.lastMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!state.isMouseDown || e.touches.length !== 1) return;
      e.preventDefault();
      const dx = e.touches[0].clientX - state.lastMouse.x;
      const dy = e.touches[0].clientY - state.lastMouse.y;
      state.cameraAngle.theta -= dx * 0.005;
      state.cameraAngle.phi = Math.max(
        0.1,
        Math.min(Math.PI / 2 - 0.05, state.cameraAngle.phi - dy * 0.005)
      );
      state.lastMouse = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      updateCamera();
    };
    const onTouchEnd = () => {
      state.isMouseDown = false;
    };

    const canvas = renderer.domElement;
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('mouseleave', onMouseUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd);

    // Animation loop
    const animate = () => {
      state.animationId = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // Handle resize
    const onResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    sceneRef.current = state;

    return () => {
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('mouseleave', onMouseUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      cancelAnimationFrame(state.animationId);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Initialize scene
  useEffect(() => {
    const cleanup = initScene();
    return () => cleanup?.();
  }, [initScene]);

  // Update rooms in 3D scene
  useEffect(() => {
    if (!sceneRef.current) return;
    const { roomGroup } = sceneRef.current;

    // Clear existing rooms
    while (roomGroup.children.length > 0) {
      const child = roomGroup.children[0];
      roomGroup.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry?.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material?.dispose();
        }
      }
    }

    // Add rooms
    rooms.forEach((room) => {
      const color = new THREE.Color(room.color);

      // Floor
      const floorGeo = new THREE.BoxGeometry(room.width, 0.05, room.height);
      const floorMat = new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.7,
        metalness: 0.1,
        transparent: true,
        opacity: 0.6,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.position.set(
        room.x + room.width / 2,
        FLOOR_Y,
        room.y + room.height / 2
      );
      floor.receiveShadow = true;
      roomGroup.add(floor);

      // Walls
      const wallMat = new THREE.MeshStandardMaterial({
        color: color.clone().multiplyScalar(0.7),
        roughness: 0.5,
        metalness: 0.1,
        transparent: true,
        opacity: wallsVisible ? 0.5 : 0.1,
        side: THREE.DoubleSide,
      });

      // North wall
      const nWallGeo = new THREE.BoxGeometry(room.width, WALL_HEIGHT, WALL_THICKNESS);
      const nWall = new THREE.Mesh(nWallGeo, wallMat);
      nWall.position.set(
        room.x + room.width / 2,
        WALL_HEIGHT / 2,
        room.y
      );
      nWall.castShadow = true;
      roomGroup.add(nWall);

      // South wall
      const sWall = new THREE.Mesh(nWallGeo, wallMat);
      sWall.position.set(
        room.x + room.width / 2,
        WALL_HEIGHT / 2,
        room.y + room.height
      );
      sWall.castShadow = true;
      roomGroup.add(sWall);

      // East wall
      const eWallGeo = new THREE.BoxGeometry(WALL_THICKNESS, WALL_HEIGHT, room.height);
      const eWall = new THREE.Mesh(eWallGeo, wallMat);
      eWall.position.set(
        room.x + room.width,
        WALL_HEIGHT / 2,
        room.y + room.height / 2
      );
      eWall.castShadow = true;
      roomGroup.add(eWall);

      // West wall
      const wWall = new THREE.Mesh(eWallGeo, wallMat);
      wWall.position.set(
        room.x,
        WALL_HEIGHT / 2,
        room.y + room.height / 2
      );
      wWall.castShadow = true;
      roomGroup.add(wWall);

      // Room label sprite
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 64;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = 'transparent';
      ctx.fillRect(0, 0, 256, 64);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(room.name, 128, 24);
      ctx.font = '16px sans-serif';
      ctx.fillStyle = '#aaaaaa';
      ctx.fillText(`${room.width}m x ${room.height}m`, 128, 48);

      const texture = new THREE.CanvasTexture(canvas);
      const spriteMat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(
        room.x + room.width / 2,
        WALL_HEIGHT + 0.5,
        room.y + room.height / 2
      );
      sprite.scale.set(3, 0.75, 1);
      roomGroup.add(sprite);
    });

    // Update target to center of all rooms
    if (rooms.length > 0) {
      const cx = rooms.reduce((s, r) => s + r.x + r.width / 2, 0) / rooms.length;
      const cz = rooms.reduce((s, r) => s + r.y + r.height / 2, 0) / rooms.length;
      sceneRef.current.target.set(cx, 0, cz);
    }
  }, [rooms, wallsVisible]);

  const setCameraPreset = (preset: string) => {
    if (!sceneRef.current) return;
    const s = sceneRef.current;
    switch (preset) {
      case 'top':
        s.cameraAngle = { theta: 0, phi: 0.05, distance: 30 };
        break;
      case 'front':
        s.cameraAngle = { theta: Math.PI / 2, phi: Math.PI / 4, distance: 25 };
        break;
      case 'perspective':
        s.cameraAngle = { theta: Math.PI / 4, phi: Math.PI / 4, distance: 25 };
        break;
    }
    const { theta, phi, distance } = s.cameraAngle;
    s.camera.position.x = s.target.x + distance * Math.sin(phi) * Math.cos(theta);
    s.camera.position.y = s.target.y + distance * Math.cos(phi);
    s.camera.position.z = s.target.z + distance * Math.sin(phi) * Math.sin(theta);
    s.camera.lookAt(s.target);
  };

  const toggleWalls = () => {
    setWallsVisible((prev) => !prev);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 border-b border-border/50 bg-background/80 overflow-x-auto">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-[10px] sm:text-[11px] gap-1 px-1.5 sm:px-2 flex-shrink-0"
          onClick={() => setCameraPreset('perspective')}
        >
          <Camera size={12} />
          <span className="hidden xs:inline sm:inline">Perspective</span>
          <span className="xs:hidden sm:hidden">3D</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-[10px] sm:text-[11px] gap-1 px-1.5 sm:px-2 flex-shrink-0"
          onClick={() => setCameraPreset('top')}
        >
          Top
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-[10px] sm:text-[11px] gap-1 px-1.5 sm:px-2 flex-shrink-0"
          onClick={() => setCameraPreset('front')}
        >
          Front
        </Button>
        <div className="h-4 w-px bg-border/50 mx-0.5 sm:mx-1 flex-shrink-0" />
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-[10px] sm:text-[11px] gap-1 px-1.5 sm:px-2 flex-shrink-0"
          onClick={toggleWalls}
        >
          {wallsVisible ? (
            <Eye size={12} />
          ) : (
            <EyeOff size={12} />
          )}
          <span className="hidden sm:inline">Walls</span>
        </Button>
        <div className="flex-1 min-w-4" />
        <span className="hidden md:inline text-[10px] text-muted-foreground flex-shrink-0">
          Drag to rotate, scroll to zoom
        </span>
        <span className="md:hidden text-[10px] text-muted-foreground flex-shrink-0">
          Touch to rotate
        </span>
      </div>
      <div ref={mountRef} className="flex-1 relative" />
    </div>
  );
}
