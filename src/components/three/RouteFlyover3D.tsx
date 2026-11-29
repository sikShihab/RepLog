import { ChevronDown, ChevronUp, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { AppText } from "@/components/ui/AppText";
import { RouteActivity } from "@/types";

interface RouteFlyover3DProps {
  route: RouteActivity;
  height?: number;
}

type TrailMetric = "speed" | "hr";

export const RouteFlyover3D = ({ route, height = 390 }: RouteFlyover3DProps) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [metric, setMetric] = useState<TrailMetric>("speed");
  const metricRef = useRef(metric);
  metricRef.current = metric;

  const [flyoverMode, setFlyoverMode] = useState(true);
  const flyoverRef = useRef(flyoverMode);
  flyoverRef.current = flyoverMode;

  const [playing, setPlaying] = useState(true);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  const [dockCollapsed, setDockCollapsed] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || route.points.length < 2) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement("canvas").getContext("webgl2");
      if (!probe) return true;
      const ext = probe.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension("WEBGL_lose_context")?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(280, mount.clientWidth);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06080c);
    scene.fog = new THREE.FogExp2(0x06080c, 0.032);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 140);
    camera.position.set(0, 8.5, 13.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.innerHTML = "";
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xa5b4fc, 0x0b0e14, 0.9);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff4dd, 1.9);
    sun.position.set(10, 18, 12);
    scene.add(sun);

    // Normalize route lat/lng/ele into world space [-6..6]
    const lats = route.points.map((p) => p.lat);
    const lngs = route.points.map((p) => p.lng);
    const eles = route.points.map((p) => p.ele);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const minEle = Math.min(...eles);
    const maxEle = Math.max(...eles);
    const span = Math.max(0.002, maxLat - minLat, maxLng - minLng);
    const eleSpan = Math.max(8, maxEle - minEle);

    const routeVectors = route.points.map((pt) => {
      const x = ((pt.lng - (minLng + maxLng) / 2) / span) * 10;
      const z = -((pt.lat - (minLat + maxLat) / 2) / span) * 10;
      const y = 0.65 + ((pt.ele - minEle) / eleSpan) * 2.2;
      return new THREE.Vector3(x, y, z);
    });

    const terrainHeightAt = (x: number, z: number) => {
      // Blend nearby route elevation + organic alpine ridge undulations
      let weightSum = 0.05;
      let eleSum = 0.05 * 0.4;
      for (let i = 0; i < routeVectors.length; i += 2) {
        const rv = routeVectors[i];
        const distSq = (x - rv.x) * (x - rv.x) + (z - rv.z) * (z - rv.z);
        const w = 1 / (1 + distSq * 0.45);
        weightSum += w;
        eleSum += w * (rv.y - 0.35);
      }
      const ridge =
        Math.sin(x * 0.55) * Math.cos(z * 0.48) * 0.48 +
        Math.sin((x + z) * 0.9) * 0.18;
      return Math.max(0.05, eleSum / weightSum + ridge);
    };

    // Extended procedural topographic terrain mesh + wireframe contour grid
    const terrainGeo = new THREE.PlaneGeometry(34, 34, 68, 68);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    const terrainColors = new Float32Array(posAttr.count * 3);
    const lowCol = new THREE.Color(0x0b0e16);
    const midCol = new THREE.Color(0x192030);
    const peakCol = new THREE.Color(0x363d58);
    const scratchCol = new THREE.Color();

    for (let i = 0; i < posAttr.count; i += 1) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const h = terrainHeightAt(x, z);
      posAttr.setY(i, h);
      const t = Math.min(1, h / 2.8);
      if (t < 0.5) scratchCol.copy(lowCol).lerp(midCol, t * 2);
      else scratchCol.copy(midCol).lerp(peakCol, (t - 0.5) * 2);
      terrainColors[i * 3] = scratchCol.r;
      terrainColors[i * 3 + 1] = scratchCol.g;
      terrainColors[i * 3 + 2] = scratchCol.b;
    }
    terrainGeo.setAttribute("color", new THREE.BufferAttribute(terrainColors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.1
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    scene.add(terrainMesh);

    const contourMat = new THREE.MeshBasicMaterial({
      color: 0xc5b4fb,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    const contourMesh = new THREE.Mesh(terrainGeo, contourMat);
    contourMesh.position.y = 0.015;
    scene.add(contourMesh);

    // Build 3D GPS Route Ribbon Tube
    const curve = new THREE.CatmullRomCurve3(routeVectors);
    const tubularSegments = 140;
    const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, 0.11, 10, false);

    const updateTubeColors = (mode: TrailMetric) => {
      const tPos = tubeGeo.attributes.position;
      const count = tPos.count;
      const colors = new Float32Array(count * 3);
      const ringVerts = 11; // radialSegments + 1
      const cLow = new THREE.Color(0x38bdf8);
      const cMid = new THREE.Color(0xd8f255);
      const cPeak = new THREE.Color(0xf97316);
      const tmp = new THREE.Color();

      const minVal =
        mode === "speed"
          ? Math.min(...route.points.map((p) => p.speedKmh))
          : Math.min(...route.points.map((p) => p.hr));
      const maxVal =
        mode === "speed"
          ? Math.max(...route.points.map((p) => p.speedKmh))
          : Math.max(...route.points.map((p) => p.hr));
      const valSpan = Math.max(1, maxVal - minVal);

      for (let i = 0; i < count; i += 1) {
        const segIdx = Math.min(tubularSegments, Math.floor(i / ringVerts));
        const u = segIdx / tubularSegments;
        const ptIdx = Math.min(route.points.length - 1, Math.round(u * (route.points.length - 1)));
        const pt = route.points[ptIdx];
        const raw = mode === "speed" ? pt.speedKmh : pt.hr;
        const norm = Math.max(0, Math.min(1, (raw - minVal) / valSpan));

        if (norm < 0.5) tmp.copy(cLow).lerp(cMid, norm * 2);
        else tmp.copy(cMid).lerp(cPeak, (norm - 0.5) * 2);

        colors[i * 3] = tmp.r;
        colors[i * 3 + 1] = tmp.g;
        colors[i * 3 + 2] = tmp.b;
      }
      tubeGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    };

    updateTubeColors(metric);
    const tubeMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.25,
      metalness: 0.35,
      emissive: 0x2a3310,
      emissiveIntensity: 0.4
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(tubeMesh);

    // Animated Athlete Beacon + Ghost Pacer Beacon (composite groups)
    const runnerGroup = new THREE.Group();
    const runnerOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 18, 18),
      new THREE.MeshStandardMaterial({
        color: 0xd8f255,
        emissive: 0xd8f255,
        emissiveIntensity: 1.2,
        roughness: 0.2
      })
    );
    const runnerHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.035, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xd8f255, transparent: true, opacity: 0.75 })
    );
    runnerHalo.rotation.x = Math.PI / 2;
    runnerGroup.add(runnerOrb, runnerHalo);
    scene.add(runnerGroup);

    const ghostGroup = new THREE.Group();
    const ghostOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xc5b4fb,
        emissive: 0x9b82f5,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.75
      })
    );
    ghostGroup.add(ghostOrb);
    scene.add(ghostGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minDistance = 4;
    controls.maxDistance = 24;

    let userDragging = false;
    controls.addEventListener("start", () => {
      userDragging = true;
      setFlyoverMode(false);
    });
    controls.addEventListener("end", () => {
      userDragging = false;
    });

    const onResize = () => {
      if (!mount) return;
      const nextW = Math.max(280, mount.clientWidth);
      camera.aspect = nextW / height;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, height);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let progressU = 0;
    let lastRenderedMetric = metric;
    const _runnerPos = new THREE.Vector3();
    const _ghostPos = new THREE.Vector3();
    const _lookAhead = new THREE.Vector3();
    const _camGoal = new THREE.Vector3();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl?.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(0.1, clock.getDelta());

      if (lastRenderedMetric !== metricRef.current) {
        lastRenderedMetric = metricRef.current;
        updateTubeColors(lastRenderedMetric);
      }

      if (playingRef.current) {
        progressU = (progressU + delta * 0.085) % 1;
      }

      curve.getPointAt(progressU, _runnerPos);
      curve.getPointAt((progressU + 0.94) % 1, _ghostPos);
      curve.getPointAt(Math.min(1, progressU + 0.04), _lookAhead);

      runnerGroup.position.copy(_runnerPos).add(new THREE.Vector3(0, 0.25, 0));
      ghostGroup.position.copy(_ghostPos).add(new THREE.Vector3(0, 0.22, 0));

      if (flyoverRef.current && !userDragging && !isSoftwareGl) {
        _camGoal.set(_runnerPos.x + 3.4, _runnerPos.y + 3.2, _runnerPos.z + 4.4);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 3.2, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 3.2, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 3.2, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _lookAhead.x, 4, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _lookAhead.y, 4, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _lookAhead.z, 4, delta);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      contourMat.dispose();
      tubeGeo.dispose();
      tubeMat.dispose();
      runnerOrb.geometry.dispose();
      (runnerOrb.material as THREE.Material).dispose();
      runnerHalo.geometry.dispose();
      (runnerHalo.material as THREE.Material).dispose();
      ghostOrb.geometry.dispose();
      (ghostOrb.material as THREE.Material).dispose();
      renderer.dispose();
    };
  }, [route, height]);

  return (
    <div
      style={{
        position: "relative",
        borderRadius: 24,
        overflow: "hidden",
        border: "1px solid var(--border-strong)",
        backgroundColor: "#06080C",
        height
      }}
    >
      <div ref={mountRef} style={{ width: "100%", height: "100%" }} />

      {/* Minimal Top Spec Readout */}
      <div
        style={{
          position: "absolute",
          top: 14,
          left: 14,
          right: 14,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 10,
          pointerEvents: "none"
        }}
      >
        <div
          style={{
            pointerEvents: "auto",
            backgroundColor: "rgba(13, 14, 18, 0.9)",
            border: "1px solid var(--border-strong)",
            borderRadius: 16,
            padding: "10px 14px"
          }}
        >
          <AppText variant="label" weight="bold">
            {route.title}
          </AppText>
          <AppText variant="caption" color="var(--accent)" className="mono-num">
            {route.distanceKm.toFixed(2)} km · +{route.elevationGainM}m elev · {route.avgHeartRate} bpm
          </AppText>
        </div>
      </div>

      {/* Collapsible Bottom Control Dock */}
      <div
        style={{
          position: "absolute",
          bottom: 12,
          left: "50%",
          transform: "translateX(-50%)",
          width: "min(620px, calc(100% - 24px))",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 6
        }}
      >
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          style={{
            padding: "4px 12px",
            borderRadius: 999,
            backgroundColor: "rgba(13, 14, 18, 0.92)",
            border: "1px solid var(--border-strong)",
            color: "var(--text-muted)",
            fontSize: 11,
            fontWeight: 700,
            display: "inline-flex",
            alignItems: "center",
            gap: 4
          }}
        >
          {dockCollapsed ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          <span>{dockCollapsed ? "Show Route Controls" : "Hide"}</span>
        </button>

        {!dockCollapsed ? (
          <div
            style={{
              width: "100%",
              backgroundColor: "rgba(13, 14, 18, 0.94)",
              border: "1px solid var(--border-strong)",
              borderRadius: 18,
              padding: "10px 14px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                style={{
                  minHeight: 32,
                  padding: "4px 12px",
                  borderRadius: 999,
                  backgroundColor: "var(--accent)",
                  color: "var(--ink-dark)",
                  fontSize: 11,
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5
                }}
              >
                {playing ? <Pause size={12} /> : <Play size={12} />}
                <span>{playing ? "Pause" : "Fly"}</span>
              </button>

              <button
                type="button"
                onClick={() => setFlyoverMode((f) => !f)}
                style={{
                  minHeight: 32,
                  padding: "4px 11px",
                  borderRadius: 999,
                  backgroundColor: flyoverMode ? "var(--lavender)" : "rgba(255,255,255,0.06)",
                  color: flyoverMode ? "var(--ink-dark)" : "var(--text-muted)",
                  fontSize: 11,
                  fontWeight: 700
                }}
              >
                {flyoverMode ? "Chase Flyover" : "Free Orbit"}
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button
                type="button"
                onClick={() => setMetric("speed")}
                style={{
                  minHeight: 32,
                  padding: "4px 11px",
                  borderRadius: 999,
                  backgroundColor: metric === "speed" ? "#FFFFFF" : "rgba(255,255,255,0.06)",
                  color: metric === "speed" ? "var(--ink-dark)" : "var(--text-muted)",
                  fontSize: 11,
                  fontWeight: 700
                }}
              >
                Speed Trail
              </button>
              <button
                type="button"
                onClick={() => setMetric("hr")}
                style={{
                  minHeight: 32,
                  padding: "4px 11px",
                  borderRadius: 999,
                  backgroundColor: metric === "hr" ? "#FFFFFF" : "rgba(255,255,255,0.06)",
                  color: metric === "hr" ? "var(--ink-dark)" : "var(--text-muted)",
                  fontSize: 11,
                  fontWeight: 700
                }}
              >
                Heart Rate Trail
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
