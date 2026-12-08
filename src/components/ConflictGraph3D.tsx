import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { ConflictGraph, Exam } from '../types/exam';
import { getDeptColor, getSlotColor } from '../utils/exportUtils';

export type Graph3DLayout = 'force3d' | 'sphere' | 'slot-layers';

interface ConflictGraph3DProps {
  graph: ConflictGraph;
  colorAssignment: Record<string, number>;
  totalSlots: number;
  colorMode: 'slot' | 'department';
  layoutMode: Graph3DLayout;
  deptFilter: string;
  minSharedWeight: number;
  selectedExamId: string | null;
  onSelectExam: (id: string | null) => void;
  autoRotate: boolean;
}

export const ConflictGraph3D: React.FC<ConflictGraph3DProps> = ({
  graph,
  colorAssignment,
  totalSlots,
  colorMode,
  layoutMode,
  deptFilter,
  minSharedWeight,
  selectedExamId,
  onSelectExam,
  autoRotate,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{
    exam: Exam;
    slot: number;
    deg: number;
    x: number;
    y: number;
  } | null>(null);

  const visibleEdges = useMemo(
    () => graph.edges.filter((e) => e.sharedStudentCount >= minSharedWeight),
    [graph.edges, minSharedWeight]
  );

  // Compute deterministic 3D coordinates for every vertex
  const positions3D = useMemo(() => {
    const verts = graph.vertices;
    const n = verts.length;
    const pos = new Map<string, THREE.Vector3>();
    if (n === 0) return pos;

    if (layoutMode === 'sphere') {
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      const radius = Math.max(14, Math.min(24, 11 + n * 0.22));
      verts.forEach((v, i) => {
        const y = 1 - (i / Math.max(1, n - 1)) * 2;
        const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        pos.set(
          v.id,
          new THREE.Vector3(
            Math.cos(theta) * rAtY * radius,
            y * radius * 0.85,
            Math.sin(theta) * rAtY * radius
          )
        );
      });
      return pos;
    }

    if (layoutMode === 'slot-layers') {
      const groups = new Map<number, Exam[]>();
      verts.forEach((v) => {
        const s = colorAssignment[v.id] ?? 0;
        const arr = groups.get(s) || [];
        arr.push(v);
        groups.set(s, arr);
      });
      const layerSpacing = totalSlots > 1 ? 30 / Math.max(1, totalSlots - 1) : 0;
      const startY = -((totalSlots - 1) * layerSpacing) / 2;

      for (const [slotIdx, members] of groups.entries()) {
        const y = startY + slotIdx * layerSpacing;
        const ringR = Math.max(5.5, Math.min(16, 4.5 + members.length * 1.4));
        members.forEach((v, idx) => {
          const angle = (2 * Math.PI * idx) / Math.max(1, members.length) + slotIdx * 0.35;
          pos.set(
            v.id,
            new THREE.Vector3(
              members.length === 1 ? 0 : Math.cos(angle) * ringR,
              y,
              members.length === 1 ? 0 : Math.sin(angle) * ringR
            )
          );
        });
      }
      return pos;
    }

    // 3D Force-Directed simulation
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    verts.forEach((v, i) => {
      const y = 1 - (i / Math.max(1, n - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      pos.set(
        v.id,
        new THREE.Vector3(Math.cos(theta) * rAtY * 14, y * 14, Math.sin(theta) * rAtY * 14)
      );
    });

    const disp = new Map<string, THREE.Vector3>();
    const k = 10.5;
    for (let iter = 0; iter < 55; iter++) {
      const temp = Math.max(0.25, 2.8 * (1 - iter / 55));
      for (const v of verts) disp.set(v.id, new THREE.Vector3());

      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const u = verts[i].id;
          const v = verts[j].id;
          const delta = pos.get(u)!.clone().sub(pos.get(v)!);
          const dist = Math.max(0.5, delta.length());
          const force = (k * k) / dist;
          delta.normalize().multiplyScalar(force * 0.08);
          disp.get(u)!.add(delta);
          disp.get(v)!.sub(delta);
        }
      }

      for (const edge of visibleEdges) {
        const p1 = pos.get(edge.source);
        const p2 = pos.get(edge.target);
        if (!p1 || !p2) continue;
        const delta = p1.clone().sub(p2);
        const dist = Math.max(0.5, delta.length());
        const force = (dist * dist) / (k * 2.2);
        delta.normalize().multiplyScalar(force * 0.05);
        disp.get(edge.source)!.sub(delta);
        disp.get(edge.target)!.add(delta);
      }

      for (const v of verts) {
        const p = pos.get(v.id)!;
        const d = disp.get(v.id)!;
        d.add(p.clone().multiplyScalar(-0.08));
        if (d.length() > temp) d.setLength(temp);
        p.add(d);
      }
    }

    return pos;
  }, [graph.vertices, visibleEdges, layoutMode, colorAssignment, totalSlots]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 760;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 400);
    camera.position.set(0, 12, 42);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.9;
    controls.minDistance = 14;
    controls.maxDistance = 90;

    // Lighting
    scene.add(new THREE.AmbientLight(0xfff5e4, 0.8));
    const dirLight = new THREE.DirectionalLight(0xffe9c2, 1.2);
    dirLight.position.set(25, 40, 30);
    scene.add(dirLight);
    const rimLight = new THREE.PointLight(0xd4af37, 1.5, 120);
    rimLight.position.set(-22, -16, -20);
    scene.add(rimLight);

    // Subtle 3D gold floor grid for depth
    const grid = new THREE.GridHelper(64, 24, 0xd4af37, 0x4a1220);
    grid.position.y = -19;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.28;
    scene.add(grid);

    // 3D Champagne-Gold Starlight Glitter Particles orbiting in background
    const starCount = 220;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 24 + (i % 19) * 1.4;
      const theta = i * 2.39996;
      const phi = Math.acos(1 - (2 * ((i * 7) % starCount)) / starCount);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = (r * Math.cos(phi)) * 0.75;
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xf5d98b,
      size: 0.36,
      transparent: true,
      opacity: 0.75,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Slot orbital rings when in slot-layers mode
    if (layoutMode === 'slot-layers' && totalSlots > 0) {
      const layerSpacing = totalSlots > 1 ? 30 / Math.max(1, totalSlots - 1) : 0;
      const startY = -((totalSlots - 1) * layerSpacing) / 2;
      for (let s = 0; s < totalSlots; s++) {
        const ringGeo = new THREE.TorusGeometry(13.5, 0.06, 8, 64);
        const ringMat = new THREE.MeshBasicMaterial({
          color: getSlotColor(s),
          transparent: true,
          opacity: 0.28,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = startY + s * layerSpacing;
        scene.add(ring);
      }
    }

    // Draw Edges (split normal vs highlighted for crisp contrast)
    const normalPositions: number[] = [];
    const highlightPositions: number[] = [];

    for (const edge of visibleEdges) {
      const p1 = positions3D.get(edge.source);
      const p2 = positions3D.get(edge.target);
      if (!p1 || !p2) continue;
      const isHighlighted =
        selectedExamId === edge.source || selectedExamId === edge.target;
      const targetArr = isHighlighted ? highlightPositions : normalPositions;
      targetArr.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    }

    if (normalPositions.length > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(normalPositions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xc29b61,
        transparent: true,
        opacity: selectedExamId ? 0.1 : 0.3,
      });
      scene.add(new THREE.LineSegments(geo, mat));
    }

    if (highlightPositions.length > 0) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(highlightPositions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xf0ca6c,
        transparent: true,
        opacity: 0.95,
      });
      scene.add(new THREE.LineSegments(geo, mat));
    }

    // Draw Exam Nodes
    const nodeMeshes: THREE.Mesh[] = [];
    const sphereGeo = new THREE.SphereGeometry(1, 24, 24);
    let haloMesh: THREE.Mesh | null = null;

    for (const exam of graph.vertices) {
      const p = positions3D.get(exam.id);
      if (!p) continue;
      const slot = colorAssignment[exam.id] ?? 0;
      const colorHex =
        colorMode === 'slot' ? getSlotColor(slot) : getDeptColor(exam.department);

      const isSelected = selectedExamId === exam.id;
      const isNeighbor =
        selectedExamId !== null && graph.adjacency[selectedExamId]?.[exam.id] !== undefined;
      const deptHidden = deptFilter !== 'ALL' && exam.department !== deptFilter;
      const dimmed = deptHidden || (selectedExamId !== null && !isSelected && !isNeighbor);

      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: isSelected ? 0.65 : dimmed ? 0.05 : 0.22,
        roughness: 0.25,
        metalness: 0.2,
        transparent: dimmed,
        opacity: dimmed ? 0.2 : 1,
      });

      const scale = Math.max(0.75, Math.min(1.55, 0.65 + exam.enrolledCount / 110));
      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.position.copy(p);
      mesh.scale.setScalar(scale);
      mesh.userData = {
        exam,
        slot,
        deg: graph.degrees[exam.id] ?? 0,
      };
      scene.add(mesh);
      nodeMeshes.push(mesh);

      if (isSelected) {
        const haloGeo = new THREE.RingGeometry(scale * 1.35, scale * 1.65, 32);
        const haloMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
        });
        haloMesh = new THREE.Mesh(haloGeo, haloMat);
        haloMesh.position.copy(p);
        scene.add(haloMesh);
      }
    }

    // Raycasting for hover & click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let isDragging = false;
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      isDragging = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) {
        isDragging = true;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodeMeshes, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData as { exam: Exam; slot: number; deg: number };
        renderer.domElement.style.cursor = 'pointer';
        setHoveredInfo({
          exam: data.exam,
          slot: data.slot,
          deg: data.deg,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredInfo(null);
      }
    };

    const onClick = (e: MouseEvent) => {
      if (isDragging) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodeMeshes, false);
      if (hits.length > 0) {
        const data = hits[0].object.userData as { exam: Exam };
        onSelectExam(selectedExamId === data.exam.id ? null : data.exam.id);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 760;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      starField.rotation.y += 0.0012;
      if (haloMesh) {
        haloMesh.lookAt(camera.position);
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      controls.dispose();
      starGeo.dispose();
      starMat.dispose();
      sphereGeo.dispose();
      renderer.dispose();
    };
  }, [
    graph,
    visibleEdges,
    positions3D,
    colorAssignment,
    totalSlots,
    colorMode,
    layoutMode,
    deptFilter,
    selectedExamId,
    onSelectExam,
    autoRotate,
  ]);

  return (
    <div className="relative w-full h-[490px] rounded-2xl overflow-hidden border border-[#D4AF37]/30 bg-gradient-to-b from-[#1A080E] via-[#2A0D16] to-[#14050A]">
      <div ref={containerRef} className="w-full h-full" />

      {/* Overlay Controls Hint */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-2 text-[11px] font-medium text-[#F5E7CE]">
        <span className="rounded-full bg-[#240910]/75 backdrop-blur-md px-3 py-1 border border-[#D4AF37]/35">
          Drag to Orbit • Scroll to Zoom • Click Node to Inspect
        </span>
      </div>

      {/* Raycasted 3D Hover Tooltip */}
      {hoveredInfo && (
        <div
          className="pointer-events-none absolute z-10 rounded-xl bg-[#200910]/95 text-[#FAF3E8] border border-[#D4AF37]/45 px-3 py-2 text-xs shadow-xl backdrop-blur-md"
          style={{
            left: Math.min(hoveredInfo.x + 14, 540),
            top: Math.max(hoveredInfo.y - 12, 12),
          }}
        >
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-[#F0CA6C]">{hoveredInfo.exam.code}</span>
            <span
              className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
              style={{ backgroundColor: getSlotColor(hoveredInfo.slot) }}
            >
              Slot {hoveredInfo.slot + 1}
            </span>
          </div>
          <p className="font-semibold mt-0.5">{hoveredInfo.exam.name}</p>
          <p className="text-[11px] text-[#D8C3AA]">
            {hoveredInfo.exam.enrolledCount} students • {hoveredInfo.deg} conflict edges
          </p>
        </div>
      )}
    </div>
  );
};
