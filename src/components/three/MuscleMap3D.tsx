import { ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import {
  BodyGender,
  buildHumanMuscleRig,
  MuscleGroupId,
  MuscleMeshEntry
} from "@/components/three/humanBodyGeometry";
import { AppText } from "@/components/ui/AppText";
import { workoutPlans } from "@/constants/plans";
import { ActiveWorkoutDraft, WorkoutRecord } from "@/types";

export type { BodyGender, MuscleGroupId };

export type MuscleRecoveryState = "working" | "sore" | "fresh";

export interface MuscleStatusInfo {
  id: MuscleGroupId;
  label: string;
  state: MuscleRecoveryState;
  lastTrainedHoursAgo: number | null;
  recentSets: number;
  note: string;
}

const GENDER_STORAGE_KEY = "setlog_muscle_map_gender";

const loadStoredGender = (): BodyGender => {
  try {
    const val = window.localStorage.getItem(GENDER_STORAGE_KEY);
    return val === "female" ? "female" : "male";
  } catch {
    return "male";
  }
};

const MUSCLE_LABELS: Record<MuscleGroupId, string> = {
  chest: "Chest & Pectorals",
  shoulders: "Deltoids",
  biceps: "Biceps",
  triceps: "Triceps",
  back: "Lats & Upper Back",
  abs: "Core & Obliques",
  glutes: "Glutes",
  quads: "Quadriceps",
  hamstrings: "Hamstrings",
  calves: "Calves"
};

const mapMuscleTextToGroups = (primaryMuscle: string, exerciseName: string): MuscleGroupId[] => {
  const key = `${primaryMuscle} ${exerciseName}`.toLowerCase();
  const hits: MuscleGroupId[] = [];
  if (key.includes("chest") || key.includes("bench") || key.includes("push-up")) hits.push("chest");
  if (key.includes("shoulder") || key.includes("delt") || key.includes("press") || key.includes("lateral")) {
    hits.push("shoulders");
  }
  if (key.includes("bicep") || key.includes("curl")) hits.push("biceps");
  if (key.includes("tricep") || key.includes("pushdown")) hits.push("triceps");
  if (key.includes("lat") || key.includes("back") || key.includes("row") || key.includes("pulldown")) {
    hits.push("back");
  }
  if (key.includes("glute") || key.includes("hip thrust") || key.includes("split squat")) {
    hits.push("glutes");
  }
  if (key.includes("quad") || key.includes("squat") || key.includes("leg press")) {
    hits.push("quads");
  }
  if (key.includes("hamstring") || key.includes("deadlift") || key.includes("leg curl")) {
    hits.push("hamstrings");
  }
  if (key.includes("calf") || key.includes("calves")) hits.push("calves");
  if (key.includes("squat") || key.includes("deadlift") || key.includes("push-up")) {
    hits.push("abs");
  }
  return Array.from(new Set(hits));
};

export const computeMuscleStates = (
  workoutHistory: WorkoutRecord[],
  activeWorkout: ActiveWorkoutDraft | null
): Record<MuscleGroupId, MuscleStatusInfo> => {
  const allTemplates = workoutPlans.flatMap((p) => p.exercises);
  const workingSet = new Set<MuscleGroupId>();

  if (activeWorkout) {
    const activeEx = activeWorkout.exercises[activeWorkout.currentExerciseIndex];
    if (activeEx) {
      const tpl = allTemplates.find((t) => t.id === activeEx.exerciseId);
      mapMuscleTextToGroups(tpl?.primaryMuscle ?? "", activeEx.exerciseName).forEach((m) =>
        workingSet.add(m)
      );
    }
    activeWorkout.exercises.forEach((ex) => {
      const hasSets = ex.sets.some((s) => s.reps > 0);
      if (hasSets) {
        const tpl = allTemplates.find((t) => t.id === ex.exerciseId);
        mapMuscleTextToGroups(tpl?.primaryMuscle ?? "", ex.exerciseName).forEach((m) =>
          workingSet.add(m)
        );
      }
    });
  }

  const now = Date.now();
  const sorenessHours: Partial<Record<MuscleGroupId, number>> = {};
  const setsCounter: Record<MuscleGroupId, number> = {
    chest: 0,
    shoulders: 0,
    biceps: 0,
    triceps: 0,
    back: 0,
    abs: 0,
    glutes: 0,
    quads: 0,
    hamstrings: 0,
    calves: 0
  };

  workoutHistory.forEach((workout) => {
    const hoursAgo = Math.max(0.5, (now - new Date(workout.date).getTime()) / 3_600_000);
    workout.exercises.forEach((ex) => {
      const completed = ex.sets.filter((s) => s.reps > 0).length;
      if (completed === 0) return;
      const tpl = allTemplates.find((t) => t.id === ex.exerciseId);
      const groups = mapMuscleTextToGroups(tpl?.primaryMuscle ?? "", ex.exerciseName);
      groups.forEach((g) => {
        if (hoursAgo <= 168) {
          setsCounter[g] += completed;
        }
        const prev = sorenessHours[g];
        if (prev === undefined || hoursAgo < prev) {
          sorenessHours[g] = hoursAgo;
        }
      });
    });
  });

  const result = {} as Record<MuscleGroupId, MuscleStatusInfo>;
  (Object.keys(MUSCLE_LABELS) as MuscleGroupId[]).forEach((id) => {
    const hours = sorenessHours[id] ?? null;
    let state: MuscleRecoveryState = "fresh";
    let note = "Fully recovered and primed for heavy progression.";

    if (workingSet.has(id)) {
      state = "working";
      note = "Actively firing in your live workout session right now.";
    } else if (hours !== null && hours <= 44) {
      state = "sore";
      note = `Trained ${Math.round(hours)}h ago — keep protein high and prioritize active recovery.`;
    } else if (setsCounter[id] > 0) {
      note = `${setsCounter[id]} weekly sets logged — ready for your next target session.`;
    }

    result[id] = {
      id,
      label: MUSCLE_LABELS[id],
      state,
      lastTrainedHoursAgo: hours ? Math.round(hours) : null,
      recentSets: setsCounter[id],
      note
    };
  });

  return result;
};

const STATE_COLORS: Record<MuscleRecoveryState, { hex: number; emissive: number; css: string; badge: string }> = {
  working: { hex: 0xd8f255, emissive: 0xd8f255, css: "#D8F255", badge: "Working" },
  sore: { hex: 0xf97316, emissive: 0xea580c, css: "#F97316", badge: "Recovering" },
  fresh: { hex: 0x8b7be8, emissive: 0x4c3fa3, css: "#C5B4FB", badge: "Fresh" }
};

interface MuscleMap3DProps {
  workoutHistory: WorkoutRecord[];
  activeWorkout: ActiveWorkoutDraft | null;
  height?: number;
}

export const MuscleMap3D = ({
  workoutHistory,
  activeWorkout,
  height = 450
}: MuscleMap3DProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const muscleStates = useMemo(
    () => computeMuscleStates(workoutHistory, activeWorkout),
    [workoutHistory, activeWorkout]
  );
  const statesRef = useRef(muscleStates);
  statesRef.current = muscleStates;

  const [gender, setGender] = useState<BodyGender>(loadStoredGender);
  const genderRef = useRef<BodyGender>(gender);
  genderRef.current = gender;

  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroupId>(() => {
    const firstWorking = (Object.keys(muscleStates) as MuscleGroupId[]).find(
      (k) => muscleStates[k].state === "working"
    );
    return firstWorking ?? "chest";
  });
  const selectedRef = useRef(selectedMuscle);
  selectedRef.current = selectedMuscle;

  const [cameraPreset, setCameraPreset] = useState<"front" | "back" | "side">("front");
  const presetTargetRef = useRef<{ az: number; auto: boolean }>({ az: 0.25, auto: true });
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);
  autoRotateRef.current = autoRotate;
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const muscleMeshesRef = useRef<MuscleMeshEntry[]>([]);
  const athleteAnchorRef = useRef<THREE.Group | null>(null);
  const figureDisposablesRef = useRef<Array<{ dispose: () => void }>>([]);
  const builtGenderRef = useRef<BodyGender | null>(null);
  const isSoftwareGlRef = useRef(false);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const handleSelectGender = (next: BodyGender) => {
    setGender(next);
    try {
      window.localStorage.setItem(GENDER_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (cameraPreset === "front") {
      presetTargetRef.current = { az: 0.25, auto: autoRotate };
    } else if (cameraPreset === "back") {
      presetTargetRef.current = { az: Math.PI + 0.2, auto: autoRotate };
    } else {
      presetTargetRef.current = { az: Math.PI * 0.5, auto: autoRotate };
    }
  }, [cameraPreset, autoRotate]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement("canvas").getContext("webgl2");
      if (!probe) return true;
      const ext = probe.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension("WEBGL_lose_context")?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();
    isSoftwareGlRef.current = isSoftwareGl;

    const width = Math.max(280, mount.clientWidth);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07080b);
    scene.fog = new THREE.FogExp2(0x07080b, 0.065);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0.65, 1.32, 3.05);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.innerHTML = "";
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener("webglcontextlost", onLost);
    renderer.domElement.addEventListener("webglcontextrestored", onRestored);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 3-point warm/cool athletic studio lighting
    const hemiLight = new THREE.HemisphereLight(0xa6bcff, 0x161820, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
    keyLight.position.set(3.0, 4.6, 3.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.camera.left = -2.0;
    keyLight.shadow.camera.right = 2.0;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x9fb8ff, 0.72);
    fillLight.position.set(-2.8, 2.2, 2.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xc5b4fb, 1.55);
    rimLight.position.set(-2.9, 3.1, -3.2);
    scene.add(rimLight);

    // Ground turntable stage at y=0
    const stageGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(0.95, 1.01, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd8f255,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.008;
    stageGroup.add(ringMesh);

    const floorGeo = new THREE.CircleGeometry(0.99, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x11131a,
      roughness: 0.38,
      metalness: 0.55
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.receiveShadow = true;
    stageGroup.add(floorMesh);

    const contactGeo = new THREE.CircleGeometry(0.58, 32);
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.48,
      depthWrite: false
    });
    const contactMesh = new THREE.Mesh(contactGeo, contactMat);
    contactMesh.position.y = 0.012;
    stageGroup.add(contactMesh);
    scene.add(stageGroup);

    const stageDisposables: Array<{ dispose: () => void }> = [
      ringGeo,
      ringMat,
      floorGeo,
      floorMat,
      contactGeo,
      contactMat
    ];

    // Swappable human figure anchor (bottom-center pivot at y=0)
    const athleteAnchor = new THREE.Group();
    athleteAnchorRef.current = athleteAnchor;
    scene.add(athleteAnchor);

    const initialRig = buildHumanMuscleRig(genderRef.current, isSoftwareGl);
    athleteAnchor.add(initialRig.group);
    figureDisposablesRef.current = initialRig.disposables;
    muscleMeshesRef.current = initialRig.muscleMeshes;
    builtGenderRef.current = genderRef.current;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.94, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.9;
    controls.maxDistance = 4.8;
    controls.maxPolarAngle = Math.PI * 0.53;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.update();

    let userInteracting = false;
    controls.addEventListener("start", () => {
      userInteracting = true;
    });
    controls.addEventListener("end", () => {
      userInteracting = false;
    });

    // Raycaster for click & hover muscle inspection
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let hoveredId: MuscleGroupId | null = null;
    let lastMove = 0;

    const getHitMuscle = (clientX: number, clientY: number): MuscleGroupId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(
        muscleMeshesRef.current.map((entry) => entry.mesh),
        false
      );
      if (!hits.length) return null;
      return (hits[0].object.userData.muscleId as MuscleGroupId) ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      const hit = getHitMuscle(e.clientX, e.clientY);
      if (hit) setSelectedMuscle(hit);
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMove < 60) return;
      lastMove = now;
      const hit = getHitMuscle(e.clientX, e.clientY);
      hoveredId = hit;
      renderer.domElement.style.cursor = hit ? "pointer" : "grab";
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);

    const onResize = () => {
      if (!mount) return;
      const nextW = Math.max(280, mount.clientWidth);
      camera.aspect = nextW / height;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, height);
    };
    window.addEventListener("resize", onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    const targetColor = new THREE.Color();
    const targetEmissive = new THREE.Color();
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
      const elapsed = clock.getElapsedTime();

      if (autoRotateRef.current && !userInteracting && !isSoftwareGl) {
        athleteAnchor.rotation.y += delta * 0.45;
      } else if (!autoRotateRef.current && !userInteracting) {
        athleteAnchor.rotation.y = THREE.MathUtils.damp(
          athleteAnchor.rotation.y,
          presetTargetRef.current.az,
          5.5,
          delta
        );
      }

      const currentStates = statesRef.current;
      const activeSelected = selectedRef.current;

      muscleMeshesRef.current.forEach(({ id, mat }) => {
        const info = currentStates[id];
        const palette = STATE_COLORS[info.state];
        const isSelected = id === activeSelected;
        const isHovered = id === hoveredId;

        targetColor.setHex(palette.hex);
        targetEmissive.setHex(palette.emissive);
        mat.color.lerp(targetColor, Math.min(1, delta * 8));
        mat.emissive.lerp(targetEmissive, Math.min(1, delta * 8));

        let glow =
          info.state === "working"
            ? 0.88 + Math.sin(elapsed * 4.2) * 0.32
            : info.state === "sore"
              ? 0.52
              : 0.24;
        if (isSelected) glow += 0.52;
        else if (isHovered) glow += 0.28;
        mat.emissiveIntensity = glow;
      });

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
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onRestored);
      controls.dispose();
      stageDisposables.forEach((d) => d.dispose());
      figureDisposablesRef.current.forEach((d) => d.dispose());
      figureDisposablesRef.current = [];
      muscleMeshesRef.current = [];
      athleteAnchorRef.current = null;
      builtGenderRef.current = null;
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
      renderer.dispose();
    };
  }, [height]);

  // Swap Male <-> Female sculpted figure cleanly without tearing down WebGL context
  useEffect(() => {
    const anchor = athleteAnchorRef.current;
    if (!anchor || builtGenderRef.current === gender) return;

    anchor.clear();
    figureDisposablesRef.current.forEach((d) => d.dispose());

    const nextRig = buildHumanMuscleRig(gender, isSoftwareGlRef.current);
    anchor.add(nextRig.group);
    figureDisposablesRef.current = nextRig.disposables;
    muscleMeshesRef.current = nextRig.muscleMeshes;
    builtGenderRef.current = gender;

    if (!isSoftwareGlRef.current && rendererRef.current && sceneRef.current && cameraRef.current) {
      rendererRef.current.compile(sceneRef.current, cameraRef.current);
    }
  }, [gender]);

  const activeInfo = muscleStates[selectedMuscle];
  const stateStyle = STATE_COLORS[activeInfo.state];

  return (
    <div
      style={{
        position: "relative",
        borderRadius: 24,
        overflow: "hidden",
        border: "1px solid var(--border-strong)",
        backgroundColor: "#07080B",
        height
      }}
    >
      {contextLost ? (
        <div
          style={{
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            textAlign: "center"
          }}
        >
          <AppText color="var(--text-muted)">
            3D WebGL context paused — tap to restore interactive muscle model.
          </AppText>
        </div>
      ) : (
        <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
      )}

      {/* Minimal Top-Left Selected Muscle Spec */}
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
            border: `1px solid ${stateStyle.css}55`,
            borderRadius: 14,
            padding: "10px 14px",
            maxWidth: 320
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                backgroundColor: stateStyle.css,
                flexShrink: 0
              }}
            />
            <AppText variant="label" weight="bold">
              {activeInfo.label}
            </AppText>
            <AppText variant="caption" weight="bold" color={stateStyle.css}>
              {stateStyle.badge}
            </AppText>
          </div>
          <AppText variant="caption" color="var(--text-muted)" style={{ marginTop: 4 }}>
            {activeInfo.note}
          </AppText>
        </div>

        <button
          type="button"
          onClick={() => setAutoRotate((r) => !r)}
          aria-label={autoRotate ? "Pause 3D rotation" : "Resume 3D rotation"}
          style={{
            pointerEvents: "auto",
            minHeight: 36,
            padding: "6px 12px",
            borderRadius: 10,
            backgroundColor: "rgba(13, 14, 18, 0.9)",
            border: "1px solid var(--border-strong)",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            fontWeight: 700,
            color: autoRotate ? "var(--accent)" : "var(--text-muted)"
          }}
        >
          <RotateCcw size={13} />
          <span>{autoRotate ? "Spinning" : "Spin"}</span>
        </button>
      </div>

      {/* Unified Collapsible Bottom Dock */}
      <div
        style={{
          position: "absolute",
          bottom: 12,
          left: "50%",
          transform: "translateX(-50%)",
          width: "min(680px, calc(100% - 24px))",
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
            borderRadius: 10,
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
          <span>{dockCollapsed ? "Show Controls" : "Hide"}</span>
        </button>

        {!dockCollapsed ? (
          <div
            style={{
              width: "100%",
              backgroundColor: "rgba(13, 14, 18, 0.94)",
              border: "1px solid var(--border-strong)",
              borderRadius: 16,
              padding: "9px 12px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10
            }}
          >
            {/* Status Legend */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              {(["working", "sore", "fresh"] as MuscleRecoveryState[]).map((st) => (
                <div key={st} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 999,
                      backgroundColor: STATE_COLORS[st].css
                    }}
                  />
                  <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)" }}>
                    {STATE_COLORS[st].badge}
                  </span>
                </div>
              ))}
            </div>

            {/* Male / Female Physique Switcher */}
            <div
              role="group"
              aria-label="Body physique model"
              style={{
                display: "inline-flex",
                padding: 2,
                borderRadius: 10,
                backgroundColor: "rgba(255,255,255,0.05)",
                border: "1px solid var(--border)"
              }}
            >
              {(["male", "female"] as const).map((g) => {
                const active = gender === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleSelectGender(g)}
                    aria-pressed={active}
                    style={{
                      minHeight: 30,
                      padding: "4px 11px",
                      borderRadius: 8,
                      backgroundColor: active ? "var(--lavender)" : "transparent",
                      color: active ? "var(--ink-dark)" : "var(--text-muted)",
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: "capitalize"
                    }}
                  >
                    {g}
                  </button>
                );
              })}
            </div>

            {/* Camera Angle Presets */}
            <div
              role="group"
              aria-label="Camera angle"
              style={{
                display: "inline-flex",
                padding: 2,
                borderRadius: 10,
                backgroundColor: "rgba(255,255,255,0.05)",
                border: "1px solid var(--border)"
              }}
            >
              {(["front", "side", "back"] as const).map((view) => {
                const active = !autoRotate && cameraPreset === view;
                return (
                  <button
                    key={view}
                    type="button"
                    onClick={() => {
                      setAutoRotate(false);
                      setCameraPreset(view);
                    }}
                    style={{
                      minHeight: 30,
                      padding: "4px 10px",
                      borderRadius: 8,
                      backgroundColor: active ? "var(--accent)" : "transparent",
                      color: active ? "var(--ink-dark)" : "var(--text-muted)",
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: "capitalize"
                    }}
                  >
                    {view}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
