import {
  AdaptiveWorkoutStatus,
  RouteActivity,
  RoutePoint,
  WearableProvider,
  WearableSnapshot,
  WorkoutPlan
} from "@/types";

export const computeRecoveryScore = (input: {
  sleepHours: number;
  stressLevel: number;
  hrvMs: number;
  restingHr: number;
}) => {
  const sleepPts = Math.min(40, Math.max(0, (input.sleepHours / 8) * 40));
  const stressPts = Math.max(0, ((100 - input.stressLevel) / 100) * 30);
  const hrvPts = Math.min(20, Math.max(0, ((input.hrvMs - 20) / 70) * 20));
  const rhrPts = Math.min(10, Math.max(0, ((85 - input.restingHr) / 35) * 10));
  return Math.round(Math.max(10, Math.min(100, sleepPts + stressPts + hrvPts + rhrPts)));
};

export const computeAdaptiveWorkoutStatus = (
  latestWearable: WearableSnapshot | null
): AdaptiveWorkoutStatus => {
  if (!latestWearable) {
    return {
      mode: "standard",
      intensityScale: 1,
      extraRestSeconds: 0,
      headline: "Full Program Intensity",
      reason: "Sync Apple Health, Garmin, or Health Connect to adapt load to sleep & stress."
    };
  }

  if (
    latestWearable.recoveryScore < 60 ||
    latestWearable.sleepHours < 6 ||
    latestWearable.stressLevel >= 72
  ) {
    const reasons: string[] = [];
    if (latestWearable.sleepHours < 6) {
      reasons.push(`${latestWearable.sleepHours.toFixed(1)}h sleep`);
    }
    if (latestWearable.stressLevel >= 72) {
      reasons.push(`stress ${latestWearable.stressLevel}/100`);
    }
    if (!reasons.length) {
      reasons.push(`recovery ${latestWearable.recoveryScore}%`);
    }

    return {
      mode: "recovery",
      intensityScale: 0.82,
      extraRestSeconds: 20,
      headline: "Auto-Adapted: Recovery Load (-18%)",
      reason: `Detected ${reasons.join(" · ")}. Trimmed volume and added +20s rest to protect CNS recovery.`
    };
  }

  if (latestWearable.recoveryScore >= 82 && latestWearable.sleepHours >= 7.5) {
    return {
      mode: "peak",
      intensityScale: 1.05,
      extraRestSeconds: 0,
      headline: "Peak Readiness (+5% Push)",
      reason: `${latestWearable.sleepHours.toFixed(1)}h sleep · HRV ${latestWearable.hrvMs}ms — green light for PR attempts.`
    };
  }

  return {
    mode: "standard",
    intensityScale: 1,
    extraRestSeconds: 0,
    headline: "Balanced Readiness",
    reason: `Recovery ${latestWearable.recoveryScore}% · ${latestWearable.sleepHours.toFixed(1)}h sleep — run plan as prescribed.`
  };
};

export const adaptPlanForWearable = (
  plan: WorkoutPlan,
  adaptive: AdaptiveWorkoutStatus
): WorkoutPlan => {
  if (adaptive.mode !== "recovery") {
    return plan;
  }

  return {
    ...plan,
    durationMinutes: Math.max(25, Math.round(plan.durationMinutes * 0.85)),
    exercises: plan.exercises.map((ex) => ({
      ...ex,
      sets: Math.max(2, ex.sets - 1),
      restSeconds: ex.restSeconds + adaptive.extraRestSeconds
    }))
  };
};

export const providerLabels: Record<WearableProvider, string> = {
  apple_health: "Apple Health",
  garmin: "Garmin Connect",
  health_connect: "Google Health Connect",
  ble_sensor: "Bluetooth HR Sensor"
};

export const haversineKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const downsamplePoints = (points: RoutePoint[], maxCount = 80): RoutePoint[] => {
  if (points.length <= maxCount) return points;
  const out: RoutePoint[] = [];
  const step = (points.length - 1) / (maxCount - 1);
  for (let i = 0; i < maxCount; i += 1) {
    out.push(points[Math.round(i * step)]);
  }
  return out;
};

export const parseGpxXml = (
  xmlText: string,
  titleFallback: string
): Omit<RouteActivity, "id" | "userId"> => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "application/xml");
  const trkpts = Array.from(doc.querySelectorAll("trkpt"));
  if (trkpts.length < 2) {
    throw new Error("GPX file must contain at least 2 GPS trackpoints.");
  }

  const rawPoints: RoutePoint[] = [];
  let prevLat: number | null = null;
  let prevLng: number | null = null;
  let prevTime: number | null = null;
  let totalDistKm = 0;
  let elevationGainM = 0;
  let prevEle: number | null = null;
  let firstTime: number | null = null;
  let lastTime: number | null = null;

  trkpts.forEach((pt, idx) => {
    const lat = Number(pt.getAttribute("lat"));
    const lng = Number(pt.getAttribute("lon"));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const eleNode = pt.querySelector("ele");
    const ele = eleNode ? Number(eleNode.textContent) || 0 : 12 + Math.sin(idx * 0.3) * 8;
    const timeText = pt.querySelector("time")?.textContent;
    const tMs = timeText ? Date.parse(timeText) : Number.NaN;
    if (Number.isFinite(tMs)) {
      if (firstTime === null) firstTime = tMs;
      lastTime = tMs;
    }

    const hrMatch = pt.textContent?.match(/\b(1[0-9]{2}|[6-9][0-9])\b/);
    let speedKmh = 11.5;

    if (prevLat !== null && prevLng !== null) {
      const segKm = haversineKm(prevLat, prevLng, lat, lng);
      totalDistKm += segKm;
      if (prevTime !== null && Number.isFinite(tMs) && tMs > prevTime) {
        const hrs = (tMs - prevTime) / 3_600_000;
        if (hrs > 0) speedKmh = Math.min(55, Math.max(3, segKm / hrs));
      }
    }

    if (prevEle !== null && ele > prevEle) {
      elevationGainM += ele - prevEle;
    }

    const hr = hrMatch ? Number(hrMatch[1]) : Math.round(138 + Math.min(40, speedKmh * 1.8));
    rawPoints.push({
      lat,
      lng,
      ele: Math.round(ele * 10) / 10,
      hr: Math.max(70, Math.min(210, hr)),
      speedKmh: Math.round(speedKmh * 10) / 10
    });

    prevLat = lat;
    prevLng = lng;
    prevEle = ele;
    if (Number.isFinite(tMs)) prevTime = tMs;
  });

  if (rawPoints.length < 2) {
    throw new Error("Could not extract valid GPS coordinates from GPX file.");
  }

  const sampled = downsamplePoints(rawPoints, 80);
  const distanceKm = Math.max(0.2, Math.round(totalDistKm * 100) / 100);
  const durationSeconds =
    firstTime !== null && lastTime !== null && lastTime > firstTime
      ? Math.max(60, Math.round((lastTime - firstTime) / 1000))
      : Math.max(120, Math.round((distanceKm / 10.5) * 3600));
  const avgHeartRate = Math.round(
    sampled.reduce((sum, p) => sum + p.hr, 0) / sampled.length
  );
  const avgSpeed = sampled.reduce((sum, p) => sum + p.speedKmh, 0) / sampled.length;
  const activityType = avgSpeed > 19 ? "ride" : "run";

  return {
    title: doc.querySelector("trk > name")?.textContent?.trim().slice(0, 120) || titleFallback,
    activityType,
    date: new Date().toISOString(),
    distanceKm,
    durationSeconds,
    elevationGainM: Math.round(elevationGainM),
    avgHeartRate,
    avgPaceMinKm: Math.round((durationSeconds / 60 / distanceKm) * 100) / 100,
    isPersonalBest: true,
    points: sampled
  };
};

export const buildCoastalHillRoute = (
  userId: string,
  title = "Ridge Tempo 5K",
  activityType: "run" | "ride" = "run"
): RouteActivity => {
  const points: RoutePoint[] = [];
  const totalPts = 48;
  const baseLat = 37.7955;
  const baseLng = -122.465;

  for (let i = 0; i < totalPts; i += 1) {
    const t = i / (totalPts - 1);
    const angle = t * Math.PI * 1.85;
    const lat = baseLat + Math.sin(angle) * 0.011 + t * 0.004;
    const lng = baseLng + Math.cos(angle) * 0.014 + Math.sin(t * 6) * 0.0012;
    const ele = Math.round((18 + Math.sin(t * Math.PI * 2.4) * 34 + Math.cos(t * 7) * 9) * 10) / 10;
    const effortWave = Math.sin(t * Math.PI * 3.1);
    const baseSpeed = activityType === "ride" ? 27.5 : 12.2;
    const speedKmh = Math.round((baseSpeed + effortWave * (activityType === "ride" ? 6.5 : 2.6)) * 10) / 10;
    const hr = Math.round(146 + Math.max(0, ele - 15) * 0.65 + effortWave * 14);
    points.push({ lat, lng, ele, hr: Math.min(194, hr), speedKmh });
  }

  return {
    id: `route-ridge-${Date.now()}`,
    userId,
    title,
    activityType,
    date: new Date().toISOString(),
    distanceKm: activityType === "ride" ? 18.4 : 5.2,
    durationSeconds: activityType === "ride" ? 2420 : 1495,
    elevationGainM: 148,
    avgHeartRate: Math.round(points.reduce((s, p) => s + p.hr, 0) / points.length),
    avgPaceMinKm: activityType === "ride" ? 2.19 : 4.79,
    isPersonalBest: true,
    points
  };
};

export const connectBleHeartRate = async (
  onBpm: (bpm: number) => void
): Promise<{ deviceName: string; disconnect: () => void }> => {
  const nav = navigator as Navigator & {
    bluetooth?: {
      requestDevice: (opts: { filters: Array<{ services: string[] }> }) => Promise<{
        name?: string;
        gatt?: {
          connect: () => Promise<{
            disconnect: () => void;
            getPrimaryService: (s: string) => Promise<{
              getCharacteristic: (c: string) => Promise<{
                startNotifications: () => Promise<void>;
                addEventListener: (
                  ev: string,
                  cb: (e: { target: { value?: DataView } }) => void
                ) => void;
              }>;
            }>;
          }>;
        };
      }>;
    };
  };

  if (!nav.bluetooth) {
    throw new Error("Web Bluetooth is unavailable in this browser. Use a Chromium browser over HTTPS.");
  }

  const device = await nav.bluetooth.requestDevice({
    filters: [{ services: ["heart_rate"] }]
  });

  if (!device.gatt) {
    throw new Error("Bluetooth GATT server unavailable on selected wearable.");
  }

  const server = await device.gatt.connect();
  const service = await server.getPrimaryService("heart_rate");
  const characteristic = await service.getCharacteristic("heart_rate_measurement");
  await characteristic.startNotifications();

  characteristic.addEventListener("characteristicvaluechanged", (event) => {
    const value = event.target.value;
    if (!value) return;
    const flags = value.getUint8(0);
    const isUint16 = (flags & 0x01) !== 0;
    const bpm = isUint16 ? value.getUint16(1, true) : value.getUint8(1);
    if (bpm >= 35 && bpm <= 230) {
      onBpm(bpm);
    }
  });

  return {
    deviceName: device.name || "Bluetooth HR Monitor",
    disconnect: () => server.disconnect()
  };
};
