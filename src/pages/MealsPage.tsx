import {
  Camera,
  Check,
  Droplets,
  Flame,
  Minus,
  Plus,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  Utensils,
  X,
  Zap
} from "lucide-react";
import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { GlowingActivityRing, LiquidGauge } from "@/components/ui/LiquidRing";
import { Screen } from "@/components/ui/Screen";
import { useApp } from "@/hooks/useApp";
import { toDateKey } from "@/lib/repositories/hydrationRepository";
import { MealAnalysisResult, MealSlot } from "@/types";
import { formatShortDate } from "@/utils/date";
import { hapticPresets } from "@/utils/haptics";
import { computeNutritionTargets } from "@/utils/nutrition";

const mealSlots: Array<{ id: MealSlot; label: string }> = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "dinner", label: "Dinner" },
  { id: "snack", label: "Snack" }
];

const compressDataUrl = (dataUrl: string, maxSide = 1024): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas context unavailable"));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => reject(new Error("Could not load selected image"));
    img.src = dataUrl;
  });

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read photo file"));
    reader.readAsDataURL(file);
  });

const guessDefaultSlot = (): MealSlot => {
  const hour = new Date().getHours();
  if (hour < 11) return "breakfast";
  if (hour < 16) return "lunch";
  if (hour < 21) return "dinner";
  return "snack";
};

export const MealsPage = () => {
  const { profile, meals, hydrationLogs, addMeal, deleteMeal, updateHydration } = useApp();

  const [selectedDateKey, setSelectedDateKey] = useState(() => new Date().toDateString());
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [scanNotes, setScanNotes] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<MealAnalysisResult | null>(null);
  const [autoLogScan, setAutoLogScan] = useState(true);
  const [autoLoggedBanner, setAutoLoggedBanner] = useState<string | null>(null);

  const [mealSlot, setMealSlot] = useState<MealSlot>(() => guessDefaultSlot());
  const [draftName, setDraftName] = useState("");
  const [draftCalories, setDraftCalories] = useState("");
  const [draftProtein, setDraftProtein] = useState("");
  const [draftCarbs, setDraftCarbs] = useState("");
  const [draftFat, setDraftFat] = useState("");
  const [draftPortion, setDraftPortion] = useState("");
  const [savingMeal, setSavingMeal] = useState(false);

  const [showManualForm, setShowManualForm] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [editingHydrationGoal, setEditingHydrationGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState("8");
  const [glassMlDraft, setGlassMlDraft] = useState("250");
  const [savingWater, setSavingWater] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => () => stopCameraStream(), []);

  const targets = useMemo(
    () =>
      computeNutritionTargets({
        age: profile?.age ?? 26,
        weight: profile?.weight ?? 75,
        height: profile?.height ?? 175,
        goal: profile?.goal ?? "muscle_gain",
        level: profile?.level ?? "intermediate"
      }),
    [profile]
  );

  const hydrationDateKey = useMemo(() => toDateKey(new Date(selectedDateKey)), [selectedDateKey]);

  const currentHydration = useMemo(() => {
    const found = hydrationLogs.find((h) => h.dateKey === hydrationDateKey);
    const defaultGoal = hydrationLogs[0]?.goalGlasses ?? 8;
    const defaultGlassMl = hydrationLogs[0]?.glassMl ?? 250;
    return (
      found ?? {
        id: `hydration-${hydrationDateKey}`,
        userId: profile?.id ?? "",
        dateKey: hydrationDateKey,
        glasses: 0,
        glassMl: defaultGlassMl,
        goalGlasses: defaultGoal
      }
    );
  }, [hydrationLogs, hydrationDateKey, profile?.id]);

  useEffect(() => {
    setGoalDraft(String(currentHydration.goalGlasses));
    setGlassMlDraft(String(currentHydration.glassMl));
  }, [currentHydration.goalGlasses, currentHydration.glassMl]);

  const dayMeals = useMemo(
    () => meals.filter((m) => new Date(m.date).toDateString() === selectedDateKey),
    [meals, selectedDateKey]
  );

  const totals = useMemo(
    () =>
      dayMeals.reduce(
        (acc, m) => ({
          calories: acc.calories + m.calories,
          protein: acc.protein + m.protein,
          carbs: acc.carbs + m.carbs,
          fat: acc.fat + m.fat
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      ),
    [dayMeals]
  );

  const handleAdjustWater = async (deltaGlasses: number) => {
    const nextGlasses = Math.max(0, Math.min(40, currentHydration.glasses + deltaGlasses));
    if (nextGlasses >= currentHydration.goalGlasses && currentHydration.glasses < currentHydration.goalGlasses) {
      hapticPresets.hydrationGoal();
    } else {
      hapticPresets.tap();
    }
    setSavingWater(true);
    try {
      await updateHydration({
        dateKey: hydrationDateKey,
        glasses: nextGlasses,
        glassMl: currentHydration.glassMl,
        goalGlasses: currentHydration.goalGlasses
      });
    } finally {
      setSavingWater(false);
    }
  };

  const handleSaveHydrationGoal = async () => {
    const parsedGoal = Math.max(1, Math.min(30, Math.round(Number(goalDraft) || 8)));
    const parsedMl = Math.max(100, Math.min(1000, Math.round(Number(glassMlDraft) || 250)));
    setSavingWater(true);
    try {
      await updateHydration({
        dateKey: hydrationDateKey,
        glasses: currentHydration.glasses,
        glassMl: parsedMl,
        goalGlasses: parsedGoal
      });
      setEditingHydrationGoal(false);
      hapticPresets.swipeComplete();
    } finally {
      setSavingWater(false);
    }
  };

  const startLiveCamera = async () => {
    setCameraError(null);
    setAnalysisError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Live camera is unavailable in this browser. Use Upload Photo instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 60);
    } catch {
      setCameraError("Camera permission denied or unavailable. Upload a food photo below instead.");
    }
  };

  const snapFromCamera = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError("Camera frame is not ready yet.");
      return;
    }

    const scale = Math.min(1, 1024 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    stopCameraStream();
    setPreviewDataUrl(dataUrl);
    setAnalysis(null);
    await runMealAnalysis(dataUrl);
  };

  const handleFilePicked = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setCameraError(null);
    setAnalysisError(null);
    try {
      const rawUrl = await readFileAsDataUrl(file);
      const compressed = await compressDataUrl(rawUrl);
      setPreviewDataUrl(compressed);
      setAnalysis(null);
      await runMealAnalysis(compressed);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : "Could not read photo.");
    }
  };

  const runMealAnalysis = async (imageDataUrl: string) => {
    setAnalyzing(true);
    setAnalysisError(null);
    setAutoLoggedBanner(null);

    try {
      const response = await fetch("/api/analyze-meal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: imageDataUrl,
          mimeType: "image/jpeg",
          notes: scanNotes
        })
      });

      const payload = (await response.json()) as MealAnalysisResult & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Could not analyze food photo.");
      }

      setAnalysis(payload);
      setDraftName(payload.foodName);
      setDraftCalories(String(payload.calories));
      setDraftProtein(String(payload.protein));
      setDraftCarbs(String(payload.carbs));
      setDraftFat(String(payload.fat));
      setDraftPortion(payload.portionSummary);

      if (autoLogScan) {
        const targetDate =
          selectedDateKey === new Date().toDateString()
            ? new Date().toISOString()
            : new Date(selectedDateKey).toISOString();

        await addMeal({
          mealSlot,
          foodName: payload.foodName,
          calories: payload.calories,
          protein: payload.protein,
          carbs: payload.carbs,
          fat: payload.fat,
          portionSummary: payload.portionSummary || "Snap & Auto-Log",
          source: "ai_camera",
          date: targetDate
        });
        hapticPresets.swipeComplete();
        setAutoLoggedBanner(
          `Auto-logged "${payload.foodName}" (${payload.calories} kcal · ${payload.protein}g protein)`
        );
        setPreviewDataUrl(null);
        setAnalysis(null);
        setScanNotes("");
      }
    } catch (error) {
      setAnalysisError(error instanceof Error ? error.message : "AI analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveScannedMeal = async () => {
    if (!draftName.trim()) {
      setAnalysisError("Enter a meal name before saving.");
      return;
    }

    setSavingMeal(true);
    try {
      const targetDate =
        selectedDateKey === new Date().toDateString()
          ? new Date().toISOString()
          : new Date(selectedDateKey).toISOString();

      await addMeal({
        mealSlot,
        foodName: draftName.trim(),
        calories: Number(draftCalories) || 0,
        protein: Number(draftProtein) || 0,
        carbs: Number(draftCarbs) || 0,
        fat: Number(draftFat) || 0,
        portionSummary: draftPortion.trim() || "AI scanned serving",
        source: "ai_camera",
        date: targetDate
      });

      setPreviewDataUrl(null);
      setAnalysis(null);
      setScanNotes("");
    } finally {
      setSavingMeal(false);
    }
  };

  const handleSaveManualMeal = async () => {
    if (!draftName.trim() || !draftCalories.trim()) {
      setAnalysisError("Enter meal name and calories.");
      return;
    }

    setSavingMeal(true);
    setAnalysisError(null);
    try {
      const targetDate =
        selectedDateKey === new Date().toDateString()
          ? new Date().toISOString()
          : new Date(selectedDateKey).toISOString();

      await addMeal({
        mealSlot,
        foodName: draftName.trim(),
        calories: Number(draftCalories) || 0,
        protein: Number(draftProtein) || 0,
        carbs: Number(draftCarbs) || 0,
        fat: Number(draftFat) || 0,
        portionSummary: draftPortion.trim() || "Manual entry",
        source: "manual",
        date: targetDate
      });

      setShowManualForm(false);
      setDraftName("");
      setDraftCalories("");
      setDraftProtein("");
      setDraftCarbs("");
      setDraftFat("");
      setDraftPortion("");
    } finally {
      setSavingMeal(false);
    }
  };

  const calorieRatio = Math.min(1, totals.calories / Math.max(1, targets.dailyIntakeCalories));
  const remainingCalories = Math.max(0, targets.dailyIntakeCalories - totals.calories);
  const waterRatio = currentHydration.glasses / Math.max(1, currentHydration.goalGlasses);
  const totalWaterMl = currentHydration.glasses * currentHydration.glassMl;
  const goalWaterMl = currentHydration.goalGlasses * currentHydration.glassMl;

  const recentDateChoices = useMemo(() => {
    const out: Array<{ key: string; label: string }> = [];
    for (let i = 0; i < 5; i += 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      out.push({
        key: d.toDateString(),
        label: i === 0 ? "Today" : i === 1 ? "Yesterday" : formatShortDate(d.toISOString())
      });
    }
    return out;
  }, []);

  return (
    <Screen className="anim-entry">
      {/* Header + Date Chips */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 16,
          flexWrap: "wrap"
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <AppText as="h1" variant="display" weight="bold">
            Daily Meals &amp; AI Camera
          </AppText>
          <AppText color="var(--text-muted)">
            Snap any plate to estimate calories &amp; macros automatically, or log meals fast.
          </AppText>
        </div>

        <div className="sl-filter-row">
          {recentDateChoices.map((choice) => (
            <button
              key={choice.key}
              type="button"
              onClick={() => setSelectedDateKey(choice.key)}
              className={`sl-filter-chip ${selectedDateKey === choice.key ? "sl-filter-chip--active" : ""}`}
            >
              {choice.label}
            </button>
          ))}
        </div>
      </div>

      {/* Calorie & Macro Target Overview */}
      <div className="grid-home">
        <Card
          tone="accent"
          style={{
            padding: 22,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 20,
            flexWrap: "wrap"
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: 1, minWidth: 180 }}>
            <AppText
              variant="caption"
              weight="bold"
              color="var(--accent)"
              style={{ textTransform: "uppercase", letterSpacing: "0.06em" }}
            >
              Daily Food Intake
            </AppText>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span className="poster-num" style={{ fontSize: 54, lineHeight: "50px", color: "#FFFFFF" }}>
                {totals.calories}
              </span>
              <AppText variant="section" color="var(--text-muted)" className="mono-num">
                / {targets.dailyIntakeCalories} kcal
              </AppText>
            </div>
            <AppText variant="label" color="var(--text-muted)">
              <strong style={{ color: "var(--lavender)" }} className="mono-num">
                {remainingCalories} kcal
              </strong>{" "}
              remaining · {targets.goalSummary}
            </AppText>
          </div>

          <GlowingActivityRing
            ratio={calorieRatio}
            size={128}
            strokeWidth={13}
            primaryColor="#D8F255"
            secondaryColor="#C5B4FB"
            centerLabel={`${Math.round(calorieRatio * 100)}%`}
            centerSublabel="kcal goal"
          />
        </Card>

        <Card style={{ padding: 22, gap: 14, justifyContent: "center" }}>
          {[
            {
              label: "Protein",
              val: totals.protein,
              target: targets.proteinGrams,
              color: "var(--accent)"
            },
            {
              label: "Carbs",
              val: totals.carbs,
              target: targets.carbsGrams,
              color: "var(--lavender)"
            },
            {
              label: "Fat",
              val: totals.fat,
              target: targets.fatGrams,
              color: "#FFFFFF"
            }
          ].map((macro) => {
            const pct = Math.min(100, Math.round((macro.val / Math.max(1, macro.target)) * 100));
            return (
              <div key={macro.label} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <AppText variant="label" weight="bold">
                    {macro.label}
                  </AppText>
                  <AppText variant="caption" color="var(--text-muted)" className="mono-num">
                    {macro.val}g / {macro.target}g
                  </AppText>
                </div>
                <div
                  style={{
                    height: 8,
                    borderRadius: 999,
                    backgroundColor: "rgba(255,255,255,0.08)",
                    overflow: "hidden"
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: "100%",
                      borderRadius: 999,
                      backgroundColor: macro.color,
                      transition: "width 0.3s ease"
                    }}
                  />
                </div>
              </div>
            );
          })}
        </Card>
      </div>

      {/* Daily Water Intake Tracker with Animated Liquid Gauge */}
      <Card
        style={{
          padding: 22,
          gap: 18,
          borderColor: "rgba(56, 189, 248, 0.34)",
          background:
            "linear-gradient(155deg, rgba(14, 24, 38, 0.96) 0%, var(--surface-default) 72%)"
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 14,
            flexWrap: "wrap"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: "var(--hydro-soft)",
                border: "1px solid rgba(56, 189, 248, 0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <Droplets size={20} color="var(--hydro)" />
            </div>
            <div>
              <AppText variant="title" weight="bold">
                Daily Water Intake
              </AppText>
              <AppText variant="caption" color="var(--text-muted)" className="mono-num">
                {totalWaterMl.toLocaleString()} / {goalWaterMl.toLocaleString()} ml ·{" "}
                {currentHydration.glassMl} ml per glass
              </AppText>
            </div>
          </div>

          <Button
            label={editingHydrationGoal ? "Close Goal" : "Hydration Goal"}
            onPress={() => setEditingHydrationGoal((v) => !v)}
            variant="ghost"
            compact
            icon={<Settings2 size={15} color="var(--hydro)" />}
          />
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 22,
            flexWrap: "wrap"
          }}
        >
          <LiquidGauge
            ratio={waterRatio}
            size={148}
            primaryColor="#38BDF8"
            secondaryColor="#0284C7"
            label={`${currentHydration.glasses}/${currentHydration.goalGlasses}`}
            sublabel={`${Math.round(Math.min(100, waterRatio * 100))}% hydrated`}
          />

          <div style={{ flex: 1, minWidth: 210, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {Array.from({ length: Math.min(16, currentHydration.goalGlasses) }).map((_, idx) => {
                const filled = idx < currentHydration.glasses;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Set water intake to ${idx + 1} glasses`}
                    onClick={() =>
                      updateHydration({
                        dateKey: hydrationDateKey,
                        glasses: idx + 1,
                        glassMl: currentHydration.glassMl,
                        goalGlasses: currentHydration.goalGlasses
                      })
                    }
                    style={{
                      width: 28,
                      height: 34,
                      borderRadius: 8,
                      border: `1.5px solid ${filled ? "var(--hydro)" : "var(--border-strong)"}`,
                      background: filled
                        ? "linear-gradient(180deg, rgba(56,189,248,0.85) 0%, rgba(2,132,199,0.95) 100%)"
                        : "var(--surface-interactive)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "transform 0.15s ease, background 0.2s ease"
                    }}
                  >
                    <Droplets size={13} color={filled ? "#06101B" : "var(--text-faint)"} />
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button
                label={`+1 Glass (${currentHydration.glassMl}ml)`}
                onPress={() => handleAdjustWater(1)}
                disabled={savingWater}
                compact
                icon={<Plus size={15} color="var(--ink-dark)" />}
              />
              <Button
                label="+2 Bottle"
                onPress={() => handleAdjustWater(2)}
                disabled={savingWater}
                variant="secondary"
                compact
                icon={<Droplets size={15} color="var(--ink-dark)" />}
              />
              <Button
                label="-1"
                onPress={() => handleAdjustWater(-1)}
                disabled={savingWater || currentHydration.glasses <= 0}
                variant="ghost"
                compact
                icon={<Minus size={14} />}
              />
            </div>

            {waterRatio >= 1 ? (
              <AppText variant="caption" weight="bold" color="var(--hydro)">
                Daily hydration target reached! Peak cell hydration locked in.
              </AppText>
            ) : null}
          </div>
        </div>

        {editingHydrationGoal ? (
          <div
            style={{
              padding: 14,
              borderRadius: 16,
              backgroundColor: "var(--surface-interactive)",
              border: "1px solid var(--border-strong)",
              display: "flex",
              flexDirection: "column",
              gap: 12
            }}
          >
            <div className="grid-stats-2">
              <Input
                label="Daily Goal (glasses)"
                type="number"
                inputMode="numeric"
                value={goalDraft}
                onChangeText={setGoalDraft}
              />
              <div className="sl-input-wrap">
                <AppText variant="caption" weight="medium" color="var(--text-muted)">
                  Glass Size
                </AppText>
                <div className="sl-filter-row">
                  {["250", "350", "500"].map((ml) => (
                    <button
                      key={ml}
                      type="button"
                      onClick={() => setGlassMlDraft(ml)}
                      className={`sl-filter-chip ${glassMlDraft === ml ? "sl-filter-chip--active" : ""}`}
                    >
                      {ml} ml
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <Button
              label={savingWater ? "Saving..." : "Save Hydration Goal"}
              onPress={handleSaveHydrationGoal}
              disabled={savingWater}
              compact
            />
          </div>
        ) : null}
      </Card>

      {/* AI Food Camera Scanner Card */}
      <Card
        style={{
          padding: 22,
          gap: 18,
          borderColor: "rgba(216, 242, 85, 0.35)",
          background: "linear-gradient(155deg, rgba(28, 31, 22, 0.96) 0%, var(--surface-default) 72%)"
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 14,
            flexWrap: "wrap"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: "var(--accent)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <Camera size={20} color="var(--ink-dark)" />
            </div>
            <div>
              <AppText variant="title" weight="bold">
                AI Food Calorie Camera
              </AppText>
              <AppText variant="caption" color="var(--text-muted)">
                Point at your plate or upload a food photo to estimate calories &amp; macros
              </AppText>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setAutoLogScan((v) => !v)}
              className={`sl-filter-chip ${autoLogScan ? "sl-filter-chip--active" : ""}`}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Zap size={13} />
              <span>{autoLogScan ? "Snap & Auto-Log: ON" : "Review Before Save"}</span>
            </button>
            <Button
              label={showManualForm ? "Hide Manual Form" : "Manual Entry"}
              onPress={() => {
                setShowManualForm((s) => !s);
                setAnalysisError(null);
              }}
              variant="ghost"
              compact
              icon={<Plus size={15} />}
            />
          </div>
        </div>

        {autoLoggedBanner ? (
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 14,
              backgroundColor: "var(--success-soft)",
              border: "1px solid rgba(74, 222, 128, 0.35)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10
            }}
          >
            <AppText variant="label" weight="bold" color="var(--success)">
              {autoLoggedBanner}
            </AppText>
            <button
              type="button"
              onClick={() => setAutoLoggedBanner(null)}
              aria-label="Dismiss auto-log confirmation"
            >
              <X size={15} color="var(--success)" />
            </button>
          </div>
        ) : null}

        <Input
          label="Optional Food Note (helps AI portion accuracy)"
          value={scanNotes}
          onChangeText={setScanNotes}
          placeholder="e.g., 200g grilled chicken, white rice, light olive oil"
        />

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFilePicked}
          style={{ display: "none" }}
        />

        <div className="grid-stats-2">
          <Button
            label={cameraOpen ? "Camera Active" : "Open AI Camera"}
            onPress={startLiveCamera}
            disabled={analyzing || cameraOpen}
            icon={<Camera size={17} color="var(--ink-dark)" />}
          />
          <Button
            label="Upload Food Photo"
            onPress={() => fileInputRef.current?.click()}
            variant="secondary"
            disabled={analyzing}
            icon={<Upload size={17} color="var(--ink-dark)" />}
          />
        </div>

        {cameraError ? (
          <div
            role="alert"
            style={{
              padding: "12px 14px",
              borderRadius: 14,
              backgroundColor: "var(--warning-soft)",
              border: "1px solid rgba(251, 191, 36, 0.35)"
            }}
          >
            <AppText variant="label" color="var(--warning)">
              {cameraError}
            </AppText>
          </div>
        ) : null}

        {cameraOpen ? (
          <div
            style={{
              position: "relative",
              borderRadius: 20,
              overflow: "hidden",
              border: "2px solid var(--accent)",
              backgroundColor: "#000000"
            }}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{ width: "100%", maxHeight: 360, objectFit: "cover", display: "block" }}
            />
            <div
              style={{
                padding: 14,
                display: "flex",
                gap: 10,
                backgroundColor: "rgba(13, 14, 18, 0.9)"
              }}
            >
              <Button label="Snap &amp; Analyze Meal" onPress={snapFromCamera} />
              <Button label="Cancel" onPress={stopCameraStream} variant="ghost" compact />
            </div>
          </div>
        ) : null}

        {previewDataUrl ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 16,
              padding: 16,
              borderRadius: 20,
              backgroundColor: "var(--surface-interactive)",
              border: "1px solid var(--border-strong)"
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Sparkles size={16} color="var(--accent)" />
                <AppText variant="label" weight="bold" color="var(--accent)">
                  {analyzing ? "Scanning plate with Gemini Vision..." : "AI Calorie Estimate Ready"}
                </AppText>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPreviewDataUrl(null);
                  setAnalysis(null);
                }}
                aria-label="Clear food photo"
                style={{ width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                <X size={16} color="var(--text-muted)" />
              </button>
            </div>

            <div className="grid-home">
              <img
                src={previewDataUrl}
                alt="Scanned meal preview"
                style={{
                  width: "100%",
                  maxHeight: 240,
                  objectFit: "cover",
                  borderRadius: 16,
                  border: "1px solid var(--border)"
                }}
              />

              {analyzing ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    gap: 10,
                    padding: 12
                  }}
                >
                  <AppText variant="section" weight="bold">
                    Estimating portions &amp; macros...
                  </AppText>
                  <AppText variant="caption" color="var(--text-muted)">
                    Identifying ingredients, serving weights, calories, protein, carbs, and fat.
                  </AppText>
                </div>
              ) : analysis ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 999,
                        backgroundColor: "var(--lavender-soft)",
                        color: "var(--lavender)",
                        fontSize: 11,
                        fontWeight: 700,
                        textTransform: "uppercase"
                      }}
                    >
                      {analysis.confidence} confidence
                    </span>
                    <Button
                      label="Re-analyze"
                      onPress={() => runMealAnalysis(previewDataUrl)}
                      variant="ghost"
                      compact
                    />
                  </div>

                  <AppText variant="caption" color="var(--text-muted)">
                    {analysis.tip}
                  </AppText>

                  <Input
                    label="Meal Name"
                    value={draftName}
                    onChangeText={setDraftName}
                  />
                  <div className="grid-stats-2">
                    <Input
                      label="Calories (kcal)"
                      type="number"
                      inputMode="numeric"
                      value={draftCalories}
                      onChangeText={setDraftCalories}
                    />
                    <Input
                      label="Protein (g)"
                      type="number"
                      inputMode="numeric"
                      value={draftProtein}
                      onChangeText={setDraftProtein}
                    />
                    <Input
                      label="Carbs (g)"
                      type="number"
                      inputMode="numeric"
                      value={draftCarbs}
                      onChangeText={setDraftCarbs}
                    />
                    <Input
                      label="Fat (g)"
                      type="number"
                      inputMode="numeric"
                      value={draftFat}
                      onChangeText={setDraftFat}
                    />
                  </div>

                  <div className="sl-filter-row">
                    {mealSlots.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setMealSlot(slot.id)}
                        className={`sl-filter-chip ${mealSlot === slot.id ? "sl-filter-chip--active" : ""}`}
                      >
                        {slot.label}
                      </button>
                    ))}
                  </div>

                  <Button
                    label={savingMeal ? "Saving..." : "Log Meal to Daily Tracker"}
                    onPress={handleSaveScannedMeal}
                    disabled={savingMeal}
                    icon={<Check size={16} color="var(--ink-dark)" />}
                  />
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {analysisError ? (
          <div
            role="alert"
            style={{
              padding: "12px 14px",
              borderRadius: 14,
              backgroundColor: "var(--danger-soft)",
              border: "1px solid rgba(248, 113, 113, 0.35)"
            }}
          >
            <AppText variant="label" color="var(--danger)">
              {analysisError}
            </AppText>
          </div>
        ) : null}

        {showManualForm && !previewDataUrl ? (
          <div
            style={{
              padding: 16,
              borderRadius: 18,
              backgroundColor: "var(--surface-interactive)",
              border: "1px solid var(--border)",
              display: "flex",
              flexDirection: "column",
              gap: 14
            }}
          >
            <AppText variant="section" weight="bold">
              Quick Manual Meal
            </AppText>
            <div className="sl-filter-row">
              {mealSlots.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setMealSlot(slot.id)}
                  className={`sl-filter-chip ${mealSlot === slot.id ? "sl-filter-chip--active" : ""}`}
                >
                  {slot.label}
                </button>
              ))}
            </div>
            <Input
              label="Meal Name"
              value={draftName}
              onChangeText={setDraftName}
              placeholder="e.g., Oats with whey & berries"
            />
            <div className="grid-stats-2">
              <Input
                label="Calories (kcal)"
                type="number"
                inputMode="numeric"
                value={draftCalories}
                onChangeText={setDraftCalories}
                placeholder="480"
              />
              <Input
                label="Protein (g)"
                type="number"
                inputMode="numeric"
                value={draftProtein}
                onChangeText={setDraftProtein}
                placeholder="36"
              />
              <Input
                label="Carbs (g)"
                type="number"
                inputMode="numeric"
                value={draftCarbs}
                onChangeText={setDraftCarbs}
                placeholder="55"
              />
              <Input
                label="Fat (g)"
                type="number"
                inputMode="numeric"
                value={draftFat}
                onChangeText={setDraftFat}
                placeholder="12"
              />
            </div>
            <Button
              label={savingMeal ? "Saving..." : "Save Meal"}
              onPress={handleSaveManualMeal}
              disabled={savingMeal}
            />
          </div>
        ) : null}
      </Card>

      {/* Logged Meals List */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <AppText variant="title" weight="bold">
            Logged Meals
          </AppText>
          <AppText variant="caption" color="var(--text-muted)" className="mono-num">
            {dayMeals.length} {dayMeals.length === 1 ? "entry" : "entries"}
          </AppText>
        </div>

        {!dayMeals.length ? (
          <EmptyState
            title="No meals logged for this day yet"
            body="Tap Open AI Camera or Upload Food Photo above to scan your next meal in seconds."
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {dayMeals.map((meal) => (
              <Card
                key={meal.id}
                style={{
                  padding: "16px 20px",
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 14
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      backgroundColor:
                        meal.source === "ai_camera" ? "var(--accent-soft)" : "var(--lavender-soft)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0
                    }}
                  >
                    {meal.source === "ai_camera" ? (
                      <Sparkles size={18} color="var(--accent)" />
                    ) : (
                      <Utensils size={18} color="var(--lavender)" />
                    )}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <AppText variant="section" weight="bold">
                        {meal.foodName}
                      </AppText>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 999,
                          backgroundColor: "rgba(255,255,255,0.07)",
                          fontSize: 11,
                          fontWeight: 700,
                          textTransform: "capitalize",
                          color: "var(--text-muted)"
                        }}
                      >
                        {meal.mealSlot}
                      </span>
                    </div>
                    <AppText variant="caption" color="var(--text-muted)" className="mono-num">
                      P {meal.protein}g · C {meal.carbs}g · F {meal.fat}g
                      {meal.portionSummary ? ` · ${meal.portionSummary}` : ""}
                    </AppText>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Flame size={14} color="var(--accent)" />
                      <AppText variant="section" weight="bold" color="var(--accent)" className="mono-num">
                        {meal.calories}
                      </AppText>
                    </div>
                    <AppText variant="caption" color="var(--text-faint)" style={{ fontSize: 11 }}>
                      kcal
                    </AppText>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDeleteTargetId(meal.id)}
                    aria-label={`Delete ${meal.foodName}`}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "var(--text-faint)"
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        visible={Boolean(deleteTargetId)}
        title="Delete meal entry?"
        message="This meal will be removed from your daily calorie log."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={async () => {
          if (deleteTargetId) {
            await deleteMeal(deleteTargetId);
          }
          setDeleteTargetId(null);
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </Screen>
  );
};
