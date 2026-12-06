import React, { useEffect, useRef, useState } from 'react';
import {
  AmbientLight,
  BoxGeometry,
  BufferAttribute,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  GridHelper,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector2,
  WebGLRenderer,
} from 'three';
import { useTheme } from '../useTheme';

function disposeObjectTree(root) {
  root.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
    }
  });
}

function makeAxisLabel(text, position, isDark) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.78)' : 'rgba(255, 255, 255, 0.86)';
  ctx.beginPath();
  ctx.roundRect(8, 10, 240, 44, 10);
  ctx.fill();
  ctx.strokeStyle = isDark ? '#334155' : '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 32);

  const texture = new CanvasTexture(canvas);
  const material = new SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new Sprite(material);
  sprite.position.set(position[0], position[1], position[2]);
  sprite.scale.set(2.2, 0.55, 1);
  return sprite;
}

function attachOrbitListeners(canvas, stateRef) {
  const onPointerDown = (e) => {
    stateRef.current.dragging = true;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
  };
  const onPointerMove = (e) => {
    if (!stateRef.current.dragging) return;
    const dx = e.clientX - stateRef.current.lastX;
    const dy = e.clientY - stateRef.current.lastY;
    stateRef.current.lastX = e.clientX;
    stateRef.current.lastY = e.clientY;
    stateRef.current.theta -= dx * 0.008;
    stateRef.current.phi = Math.max(0.25, Math.min(1.42, stateRef.current.phi + dy * 0.007));
  };
  const onPointerUp = () => {
    stateRef.current.dragging = false;
  };
  const onWheel = (e) => {
    e.preventDefault();
    stateRef.current.radius = Math.max(5.5, Math.min(16, stateRef.current.radius + e.deltaY * 0.006));
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  return () => {
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('wheel', onWheel);
  };
}

function tempToColor(t, tMin, tMax) {
  const ratio = Math.max(0, Math.min(1, (t - tMin) / Math.max(0.5, tMax - tMin)));
  const c = new Color();
  if (ratio < 0.35) {
    c.lerpColors(new Color('#0284C7'), new Color('#0D9488'), ratio / 0.35);
  } else if (ratio < 0.7) {
    c.lerpColors(new Color('#0D9488'), new Color('#F59E0B'), (ratio - 0.35) / 0.35);
  } else {
    c.lerpColors(new Color('#F59E0B'), new Color('#E11D48'), (ratio - 0.7) / 0.3);
  }
  return c;
}

export default function District3DPlots({ telemetry }) {
  const { isDark } = useTheme();
  const surfaceHostRef = useRef(null);
  const cubeHostRef = useRef(null);
  const [surfaceHover, setSurfaceHover] = useState(null);
  const [cubeHover, setCubeHover] = useState(null);

  const surfaceTemps = telemetry?.surface3D?.temps || [15, 40];
  const sMin = Math.min(...surfaceTemps);
  const sMax = Math.max(...surfaceTemps);
  const cubeTemps = telemetry?.atmosphericCube3D?.map((p) => p.temp) || [15, 40];
  const cMin = Math.min(...cubeTemps);
  const cMax = Math.max(...cubeTemps);

  // 1. 3D Topographic Climate Surface (Surface3D)
  useEffect(() => {
    const host = surfaceHostRef.current;
    if (!host || !telemetry?.surface3D) return undefined;

    const { gridSize, heights, temps, lat, lon } = telemetry.surface3D;
    const width = host.clientWidth || 460;
    const height = host.clientHeight || 320;

    const scene = new Scene();
    scene.background = new Color(isDark ? '#0F172A' : '#F8FAFC');

    const camera = new PerspectiveCamera(42, width / height, 0.1, 100);
    const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    scene.add(new AmbientLight(0xffffff, isDark ? 0.7 : 0.85));
    const dirLight = new DirectionalLight(0xffffff, 1.1);
    dirLight.position.set(6, 10, 7);
    scene.add(dirLight);

    const grid = new GridHelper(8, 12, isDark ? 0x334155 : 0xcbd5e1, isDark ? 0x1e293b : 0xe2e8f0);
    grid.position.y = -0.02;
    scene.add(grid);

    const geom = new PlaneGeometry(6.4, 6.4, gridSize - 1, gridSize - 1);
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const hMin = Math.min(...heights);
    const hMax = Math.max(...heights);
    const tMin = Math.min(...temps);
    const tMax = Math.max(...temps);

    for (let i = 0; i < pos.count; i++) {
      const hNorm = (heights[i] - hMin) / Math.max(1, hMax - hMin);
      pos.setY(i, hNorm * 2.1 + 0.12);
      const col = tempToColor(temps[i], tMin, tMax);
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    geom.setAttribute('color', new BufferAttribute(colors, 3));
    geom.computeVertexNormals();

    const mat = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.45,
      metalness: 0.1,
      side: DoubleSide,
    });
    const mesh = new Mesh(geom, mat);
    scene.add(mesh);

    // 3D Axis Labels
    scene.add(makeAxisLabel('Longitude (°E)', [0, 0.1, 3.85], isDark));
    scene.add(makeAxisLabel('Latitude (°N)', [3.85, 0.1, 0], isDark));
    scene.add(makeAxisLabel('Elevation (m)', [-3.3, 2.35, -3.3], isDark));

    const orbit = { dragging: false, lastX: 0, lastY: 0, theta: 0.8, phi: 0.88, radius: 9.4 };
    const cleanupOrbit = attachOrbitListeners(renderer.domElement, { current: orbit });

    const raycaster = new Raycaster();
    const pointer = new Vector2();
    const onHoverMove = (e) => {
      if (orbit.dragging) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(mesh);
      if (hits.length > 0) {
        const pt = hits[0].point;
        const ix = Math.max(0, Math.min(gridSize - 1, Math.round(((pt.x + 3.2) / 6.4) * (gridSize - 1))));
        const iz = Math.max(0, Math.min(gridSize - 1, Math.round(((pt.z + 3.2) / 6.4) * (gridSize - 1))));
        const idx = iz * gridSize + ix;
        setSurfaceHover({
          elev: heights[idx],
          temp: temps[idx],
          lat: (lat + (iz / (gridSize - 1) - 0.5) * 0.4).toFixed(2),
          lon: (lon + (ix / (gridSize - 1) - 0.5) * 0.4).toFixed(2),
        });
      } else {
        setSurfaceHover(null);
      }
    };
    renderer.domElement.addEventListener('pointermove', onHoverMove);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!orbit.dragging) orbit.theta += 0.0018;
      camera.position.set(
        orbit.radius * Math.sin(orbit.phi) * Math.cos(orbit.theta),
        orbit.radius * Math.cos(orbit.phi),
        orbit.radius * Math.sin(orbit.phi) * Math.sin(orbit.theta)
      );
      camera.lookAt(0, 0.7, 0);
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w = host.clientWidth || 460;
      const h = host.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onHoverMove);
      cleanupOrbit();
      disposeObjectTree(scene);
      renderer.dispose();
      renderer.forceContextLoss?.();
      host.innerHTML = '';
    };
  }, [telemetry, isDark]);

  // 2. 3D Atmospheric & Monsoon Cube (Scatter3D / Bar3D)
  useEffect(() => {
    const host = cubeHostRef.current;
    if (!host || !telemetry?.atmosphericCube3D?.length) return undefined;

    const points = telemetry.atmosphericCube3D;
    const width = host.clientWidth || 460;
    const height = host.clientHeight || 320;

    const scene = new Scene();
    scene.background = new Color(isDark ? '#0F172A' : '#F8FAFC');

    const camera = new PerspectiveCamera(42, width / height, 0.1, 100);
    const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    scene.add(new AmbientLight(0xffffff, isDark ? 0.75 : 0.9));
    const dirLight = new DirectionalLight(0xffffff, 1.05);
    dirLight.position.set(7, 9, 5);
    scene.add(dirLight);

    const boxGeom = new BoxGeometry(5, 3.6, 5);
    const edges = new EdgesGeometry(boxGeom);
    const wire = new LineSegments(
      edges,
      new LineBasicMaterial({ color: isDark ? 0x334155 : 0xcbd5e1 })
    );
    wire.position.set(0, 1.8, 0);
    scene.add(wire);
    boxGeom.dispose();

    const dataGroup = new Group();
    const pickTargets = [];
    const tMin = Math.min(...points.map((p) => p.temp));
    const tMax = Math.max(...points.map((p) => p.temp));
    const pMax = Math.max(10, Math.max(...points.map((p) => p.precip)));

    const sharedStemGeom = new CylinderGeometry(0.08, 0.08, 1, 10);
    const sharedCapGeom = new SphereGeometry(0.17, 14, 14);

    points.forEach((pt) => {
      const x = ((pt.rh - 50) / 50) * 2.1;
      const z = (((pt.temp - tMin) / Math.max(1, tMax - tMin)) - 0.5) * 4.2;
      const barH = Math.max(0.25, (pt.precip / pMax) * 3.1);
      const col = tempToColor(pt.temp, tMin, tMax);

      const stemMat = new MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.15 });
      const stem = new Mesh(sharedStemGeom, stemMat);
      stem.scale.set(1, barH, 1);
      stem.position.set(x, barH / 2, z);
      dataGroup.add(stem);

      const capMat = new MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.18 });
      const cap = new Mesh(sharedCapGeom, capMat);
      cap.position.set(x, barH, z);
      cap.userData = pt;
      dataGroup.add(cap);
      pickTargets.push(cap);
    });
    scene.add(dataGroup);

    // 3D Axis Labels
    scene.add(makeAxisLabel('Humidity (%)', [0, 0.08, 3.15], isDark));
    scene.add(makeAxisLabel('Temp (°C)', [3.15, 0.08, 0], isDark));
    scene.add(makeAxisLabel('Precip (mm)', [-2.75, 3.3, -2.75], isDark));

    const orbit = { dragging: false, lastX: 0, lastY: 0, theta: 0.95, phi: 0.92, radius: 9.8 };
    const cleanupOrbit = attachOrbitListeners(renderer.domElement, { current: orbit });

    const raycaster = new Raycaster();
    const pointer = new Vector2();
    const onHoverMove = (e) => {
      if (orbit.dragging) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickTargets);
      setCubeHover(hits.length > 0 ? hits[0].object.userData : null);
    };
    renderer.domElement.addEventListener('pointermove', onHoverMove);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!orbit.dragging) orbit.theta += 0.002;
      camera.position.set(
        orbit.radius * Math.sin(orbit.phi) * Math.cos(orbit.theta),
        orbit.radius * Math.cos(orbit.phi) + 1.2,
        orbit.radius * Math.sin(orbit.phi) * Math.sin(orbit.theta)
      );
      camera.lookAt(0, 1.5, 0);
      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w = host.clientWidth || 460;
      const h = host.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onHoverMove);
      cleanupOrbit();
      disposeObjectTree(scene);
      renderer.dispose();
      renderer.forceContextLoss?.();
      host.innerHTML = '';
    };
  }, [telemetry, isDark]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
      <article className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-4 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
              3D Topographic Climate Surface
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
              Drag to orbit · Scroll to zoom · Latitude × Longitude × Elevation &amp; Temp
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-mono text-mono-sm">
            WebGL Surface3D
          </span>
        </div>

        <div className="relative w-full aspect-[16/11] min-h-[290px] rounded-md overflow-hidden border border-light-outline dark:border-dark-outline">
          <div ref={surfaceHostRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
          {surfaceHover && (
            <div className="glass-tooltip absolute bottom-2.5 left-2.5 px-3 py-1.5 rounded-md border border-light-outline dark:border-dark-outline font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface pointer-events-none">
              {surfaceHover.lat}°N, {surfaceHover.lon}°E · Elev {surfaceHover.elev}m · {surfaceHover.temp}°C
            </div>
          )}
        </div>

        {/* Color Scale Legend */}
        <div className="flex items-center justify-between gap-3 px-2 pt-1 font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span>Cool ({sMin.toFixed(1)}°C)</span>
          <div
            className="flex-1 h-2 rounded-full"
            style={{ background: 'linear-gradient(90deg, #0284C7, #0D9488, #F59E0B, #E11D48)' }}
          />
          <span>Peak ({sMax.toFixed(1)}°C)</span>
        </div>
      </article>

      <article className="bento-card rounded-lg bg-light-surface dark:bg-dark-surface border border-light-outline dark:border-dark-outline p-4 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface m-0">
              3D Atmospheric &amp; Monsoon Cube
            </h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant m-0">
              Humidity (%) × Temperature (°C) × Rainfall / Moisture Volume
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-light-blue-container dark:bg-dark-blue-container text-light-on-blue-container dark:text-dark-on-blue-container font-mono text-mono-sm">
            WebGL Cube3D
          </span>
        </div>

        <div className="relative w-full aspect-[16/11] min-h-[290px] rounded-md overflow-hidden border border-light-outline dark:border-dark-outline">
          <div ref={cubeHostRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
          {cubeHover && (
            <div className="glass-tooltip absolute bottom-2.5 left-2.5 px-3 py-1.5 rounded-md border border-light-outline dark:border-dark-outline font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface pointer-events-none">
              {cubeHover.month}: {cubeHover.temp}°C · {cubeHover.rh}% RH · {cubeHover.precip} mm · {cubeHover.wind} m/s
            </div>
          )}
        </div>

        {/* Color Scale Legend */}
        <div className="flex items-center justify-between gap-3 px-2 pt-1 font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span>Cool ({cMin.toFixed(1)}°C)</span>
          <div
            className="flex-1 h-2 rounded-full"
            style={{ background: 'linear-gradient(90deg, #0284C7, #0D9488, #F59E0B, #E11D48)' }}
          />
          <span>Hot ({cMax.toFixed(1)}°C)</span>
        </div>
      </article>
    </div>
  );
}
