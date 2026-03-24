import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View
} from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Screen } from "@/components/ui/Screen";
import { RestTimerModal } from "@/components/workout/RestTimerModal";
import { VideoDemoModal } from "@/components/workout/VideoDemoModal";
import { WorkoutSuccessOverlay } from "@/components/workout/WorkoutSuccessOverlay";
import { workoutPlans } from "@/constants/plans";
import { useApp } from "@/hooks/useApp";
import { ExerciseTemplate, WorkoutPlanType } from "@/types";
import { colors, gradients, radii, shadows, spacing } from "@/theme";
import { getWorkoutOfTheDay } from "@/utils/date";
import { getLatestInsight } from "@/utils/progress";

type SetInputMap = Record<string, { weight: string; reps: string }>;

const planOptions: WorkoutPlanType[] = ["Push", "Pull", "Legs", "Full Body"];

const sanitizeDecimal = (value: string) => value.replace(/[^0-9.]/g, "");
const sanitizeInteger = (value: string) => value.replace(/[^0-9]/g, "");

export default function WorkoutScreen() {
  const {
    activeWorkout,
    startWorkout,
    updateSet,
    setWorkoutPosition,
    finishWorkout,
    discardWorkout,
    workoutHistory
  } = useApp();
  const [inputs, setInputs] = useState<SetInputMap>({});
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [restVisible, setRestVisible] = useState(false);
  const [restSeconds, setRestSeconds] = useState(0);
  const [upcomingExerciseLabel, setUpcomingExerciseLabel] = useState<string | null>(null);
  const [videoExercise, setVideoExercise] = useState<ExerciseTemplate | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [recentCompletedKey, setRecentCompletedKey] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const weightRefs = useRef<Record<string, TextInput | null>>({});
  const repsRefs = useRef<Record<string, TextInput | null>>({});
  const checkScale = useRef(new Animated.Value(0)).current;

  const activePlan = activeWorkout
    ? workoutPlans.find((entry) => entry.type === activeWorkout.planType)
    : workoutPlans.find((entry) => entry.type === getWorkoutOfTheDay());

  const insight = getLatestInsight(workoutHistory);

  useEffect(() => {
    if (!activeWorkout) {
      return;
    }

    const nextInputs = activeWorkout.exercises.reduce<SetInputMap>(
      (accumulator, exercise, exerciseIndex) => {
        exercise.sets.forEach((setItem) => {
          const key = `${exerciseIndex}-${setItem.setNumber}`;
          accumulator[key] = {
            weight: setItem.weight ? String(setItem.weight) : "",
            reps: setItem.reps ? String(setItem.reps) : ""
          };
        });
        return accumulator;
      },
      {}
    );

    setInputs(nextInputs);
  }, [activeWorkout]);

  useEffect(() => {
    if (!activeWorkout) {
      return;
    }

    const timer = setTimeout(() => {
      const estimatedOffset = activeWorkout.currentExerciseIndex * 356 +
        (activeWorkout.currentSetNumber - 1) * 122;

      scrollRef.current?.scrollTo({
        y: Math.max(0, estimatedOffset),
        animated: true
      });
    }, 160);

    return () => clearTimeout(timer);
  }, [activeWorkout?.currentExerciseIndex, activeWorkout?.currentSetNumber]);

  useEffect(() => {
    if (!activeWorkout || restVisible) {
      return;
    }

    const key = `${activeWorkout.currentExerciseIndex}-${activeWorkout.currentSetNumber}`;
    const currentValues = inputs[key];
    const target = !currentValues?.weight
      ? weightRefs.current[key]
      : !currentValues?.reps
        ? repsRefs.current[key]
        : repsRefs.current[key] ?? weightRefs.current[key];

    const timer = setTimeout(() => target?.focus(), 180);
    return () => clearTimeout(timer);
  }, [
    activeWorkout?.currentExerciseIndex,
    activeWorkout?.currentSetNumber,
    activeWorkout?.id,
    inputs,
    restVisible
  ]);

  useEffect(() => {
    if (!restVisible || restSeconds <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setRestSeconds((current) => {
        if (current <= 1) {
          clearInterval(timer);
          setRestVisible(false);
          setUpcomingExerciseLabel(null);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [restVisible, restSeconds]);

  const animateSetCompletion = (key: string) => {
    setRecentCompletedKey(key);
    checkScale.setValue(0);
    Animated.sequence([
      Animated.spring(checkScale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 22,
        bounciness: 8
      }),
      Animated.delay(360),
      Animated.timing(checkScale, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true
      })
    ]).start(() => setRecentCompletedKey(null));
  };

  const handleChoosePlan = async (type: WorkoutPlanType) => {
    await startWorkout(type);
  };

  const handleInputChange = (key: string, field: "weight" | "reps", value: string) => {
    const sanitized = field === "weight" ? sanitizeDecimal(value) : sanitizeInteger(value);

    setInputs((current) => ({
      ...current,
      [key]: {
        weight: field === "weight" ? sanitized : current[key]?.weight ?? "",
        reps: field === "reps" ? sanitized : current[key]?.reps ?? ""
      }
    }));
  };

  const handleCompleteSet = async (exerciseIndex: number, setNumber: number) => {
    if (!activeWorkout) {
      return;
    }

    const key = `${exerciseIndex}-${setNumber}`;
    const values = inputs[key];

    if (!values?.weight || !values?.reps) {
      Alert.alert(
        "Finish the set details",
        "Enter both weight and reps before marking the set complete."
      );
      return;
    }

    const exercise = activeWorkout.exercises[exerciseIndex];
    const isLastSetInExercise = setNumber === exercise.sets.length;
    const isLastExercise = exerciseIndex === activeWorkout.exercises.length - 1;

    await updateSet(exerciseIndex, setNumber, {
      weight: Number(values.weight),
      reps: Number(values.reps)
    });
    animateSetCompletion(key);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (isLastSetInExercise && isLastExercise) {
      return;
    }

    const nextExerciseIndex = isLastSetInExercise ? exerciseIndex + 1 : exerciseIndex;
    const nextSetNumber = isLastSetInExercise ? 1 : setNumber + 1;
    const nextExercise = activeWorkout.exercises[nextExerciseIndex];

    await setWorkoutPosition(nextExerciseIndex, nextSetNumber);
    setUpcomingExerciseLabel(
      isLastSetInExercise ? nextExercise?.exerciseName ?? null : exercise.exerciseName
    );
    setRestSeconds(exercise.restSeconds);
    setRestVisible(true);
  };

  const handleDiscard = () => {
    Alert.alert("Discard workout?", "Your in-progress session will be removed.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: async () => await discardWorkout()
      }
    ]);
  };

  const handleFinish = () => {
    if (!activeWorkout) {
      return;
    }

    const hasEmptySets = activeWorkout.exercises.some((exercise) =>
      exercise.sets.some((setItem) => setItem.reps <= 0 || setItem.weight <= 0)
    );

    Alert.alert(
      hasEmptySets ? "Finish workout with incomplete sets?" : "Finish workout?",
      hasEmptySets
        ? "Some sets are still empty. You can still save the workout, but the data will be incomplete."
        : "Your workout will be saved and your streak will update.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Finish",
          style: "default",
          onPress: async () => {
            await finishWorkout();
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setShowSuccess(true);
            setTimeout(() => {
              setShowSuccess(false);
              router.push("/(app)/(tabs)/progress");
            }, 1500);
          }
        }
      ]
    );
  };

  if (!activeWorkout || !activePlan) {
    return (
      <Screen>
        <View style={styles.discoveryHeader}>
          <AppText variant="display" weight="bold">
            Workout
          </AppText>
          <AppText color={colors.textMuted}>
            Start a plan and SetLog drops you straight into your first working set.
          </AppText>
        </View>

        <Card style={styles.planPreview} tone="accent" glow>
          <LinearGradient colors={gradients.accentHalo} style={styles.discoveryGlow} pointerEvents="none" />
          <AppText variant="caption" weight="bold" color={colors.accent}>
            WORKOUT OF THE DAY
          </AppText>
          <AppText variant="display" weight="bold">
            {getWorkoutOfTheDay()}
          </AppText>
          <AppText color={colors.textMuted}>Fast logging, soft focus, and zero guesswork.</AppText>
          <Button label="Start Workout" onPress={() => handleChoosePlan(getWorkoutOfTheDay())} />
        </Card>

        <View style={styles.planList}>
          {planOptions.map((option) => {
            const optionPlan = workoutPlans.find((item) => item.type === option);
            return (
              <Card key={option} style={styles.optionCard} tone="raised">
                <View style={styles.rowBetween}>
                  <View style={styles.optionMeta}>
                    <AppText variant="section" weight="bold">
                      {option}
                    </AppText>
                    <AppText color={colors.textMuted}>
                      {optionPlan?.durationMinutes} min • {optionPlan?.exercises.length} exercises
                    </AppText>
                  </View>
                  <Button label="Start" onPress={() => handleChoosePlan(option)} variant="secondary" />
                </View>
              </Card>
            );
          })}
        </View>

        <EmptyState
          title="No trainer? No problem."
          body="SetLog keeps the structure, pacing, and tracking clean so you can focus on the lift."
        />
      </Screen>
    );
  }

  const totalSets = activeWorkout.exercises.reduce((sum, exercise) => sum + exercise.sets.length, 0);
  const completedSets = activeWorkout.exercises.reduce(
    (sum, exercise) => sum + exercise.sets.filter((setItem) => setItem.reps > 0).length,
    0
  );
  const completedExercises = activeWorkout.exercises.filter((exercise) =>
    exercise.sets.every((setItem) => setItem.reps > 0)
  ).length;
  const progress = completedSets / totalSets;

  return (
    <Screen scroll={false} contentStyle={styles.flexContent}>
      <LinearGradient colors={gradients.accentHalo} style={styles.topGlow} pointerEvents="none" />

      <Card style={styles.topPanel} tone="accent" glow>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <AppText variant="display" weight="bold">
              {activeWorkout.planType} Day
            </AppText>
            <AppText color={colors.textMuted}>{insight.title}. {insight.body}</AppText>
          </View>
          <Button label="Discard" onPress={handleDiscard} variant="ghost" />
        </View>

        <View style={styles.progressMeta}>
          <LinearGradient colors={gradients.buttonSoft} style={styles.progressPill}>
            <Ionicons color={colors.accent} name="barbell-outline" size={16} />
            <AppText variant="label" weight="bold" color={colors.accent}>
              {completedExercises} / {activeWorkout.exercises.length} exercises completed
            </AppText>
          </LinearGradient>
          <AppText variant="caption" color={colors.textMuted}>
            {completedSets} of {totalSets} sets logged
          </AppText>
        </View>

        <ProgressBar progress={progress} />
      </Card>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {activeWorkout.exercises.map((exercise, exerciseIndex) => {
          const template = activePlan.exercises.find((item) => item.id === exercise.exerciseId) ?? null;
          const isCurrentExercise = exerciseIndex === activeWorkout.currentExerciseIndex;
          const isExerciseComplete = exercise.sets.every((setItem) => setItem.reps > 0);

          return (
            <Card
              key={exercise.exerciseId}
              style={[
                styles.exerciseCard,
                isExerciseComplete && styles.exerciseCardComplete
              ]}
              tone={isCurrentExercise ? "accent" : "raised"}
              glow={isCurrentExercise}
            >
              <View style={styles.rowBetween}>
                <View style={styles.exerciseTitleWrap}>
                  <AppText variant="title" weight="bold">
                    {exercise.exerciseName}
                  </AppText>
                  <AppText color={colors.textMuted}>
                    {exercise.sets.length} sets • {exercise.sets[0]?.targetReps ?? "Custom reps"} • Rest {exercise.restSeconds}s
                  </AppText>
                </View>
                <Button label="Video" onPress={() => setVideoExercise(template)} variant="secondary" />
              </View>

              <View style={styles.setList}>
                {exercise.sets.map((setItem) => {
                  const key = `${exerciseIndex}-${setItem.setNumber}`;
                  const isActiveSet =
                    activeWorkout.currentExerciseIndex === exerciseIndex &&
                    activeWorkout.currentSetNumber === setItem.setNumber;
                  const isCompleted = setItem.reps > 0;
                  const isRecentlyCompleted = recentCompletedKey === key;

                  return (
                    <LinearGradient
                      key={key}
                      colors={
                        isActiveSet
                          ? gradients.cardRaised
                          : isCompleted
                            ? ["rgba(17, 24, 20, 0.94)", "rgba(14, 18, 16, 0.96)"]
                            : gradients.card
                      }
                      style={[
                        styles.setRow,
                        isActiveSet && styles.activeSetRow,
                        isCompleted && styles.completedSetRow
                      ]}
                    >
                      <View style={styles.setHeader}>
                        <View style={styles.setBadge}>
                          <AppText variant="label" weight="bold">
                            Set {setItem.setNumber}
                          </AppText>
                          <AppText variant="caption" color={colors.textMuted}>
                            Target {setItem.targetReps}
                          </AppText>
                        </View>
                        {isCompleted ? (
                          <LinearGradient colors={["rgba(104, 240, 143, 0.20)", "rgba(104, 240, 143, 0.08)"]} style={styles.completedBadge}>
                            <Ionicons color={colors.success} name="checkmark" size={14} />
                            <AppText variant="caption" weight="bold" color={colors.success}>
                              Logged
                            </AppText>
                          </LinearGradient>
                        ) : isActiveSet ? (
                          <LinearGradient colors={gradients.buttonSoft} style={styles.activeBadge}>
                            <AppText variant="caption" weight="bold" color={colors.accent}>
                              Active
                            </AppText>
                          </LinearGradient>
                        ) : null}
                      </View>

                      <View style={styles.setActionRow}>
                        <LinearGradient
                          colors={focusedField === `${key}-weight` ? gradients.cardRaised : gradients.card}
                          style={[styles.inputPill, focusedField === `${key}-weight` && styles.inputPillFocused]}
                        >
                          <AppText variant="caption" color={colors.textMuted}>
                            Weight
                          </AppText>
                          <TextInput
                            ref={(input) => {
                              weightRefs.current[key] = input;
                            }}
                            style={styles.setInput}
                            keyboardType="decimal-pad"
                            value={inputs[key]?.weight ?? ""}
                            onChangeText={(value) => handleInputChange(key, "weight", value)}
                            placeholder="kg"
                            placeholderTextColor={colors.textFaint}
                            onFocus={() => setFocusedField(`${key}-weight`)}
                            onBlur={() => setFocusedField((current) => (current === `${key}-weight` ? null : current))}
                          />
                        </LinearGradient>

                        <LinearGradient
                          colors={focusedField === `${key}-reps` ? gradients.cardRaised : gradients.card}
                          style={[styles.inputPill, focusedField === `${key}-reps` && styles.inputPillFocused]}
                        >
                          <AppText variant="caption" color={colors.textMuted}>
                            Reps
                          </AppText>
                          <TextInput
                            ref={(input) => {
                              repsRefs.current[key] = input;
                            }}
                            style={styles.setInput}
                            keyboardType="number-pad"
                            value={inputs[key]?.reps ?? ""}
                            onChangeText={(value) => handleInputChange(key, "reps", value)}
                            placeholder="reps"
                            placeholderTextColor={colors.textFaint}
                            onFocus={() => setFocusedField(`${key}-reps`)}
                            onBlur={() => setFocusedField((current) => (current === `${key}-reps` ? null : current))}
                          />
                        </LinearGradient>

                        <Pressable
                          disabled={isCompleted}
                          onPress={() => handleCompleteSet(exerciseIndex, setItem.setNumber)}
                          style={styles.completePressable}
                        >
                          <Animated.View
                            style={[
                              styles.completeButton,
                              isRecentlyCompleted && {
                                transform: [{ scale: checkScale }],
                                opacity: checkScale.interpolate({
                                  inputRange: [0, 1],
                                  outputRange: [0.55, 1]
                                })
                              }
                            ]}
                          >
                            {isCompleted ? (
                              <LinearGradient colors={["rgba(104, 240, 143, 0.24)", "rgba(104, 240, 143, 0.08)"]} style={styles.completeDoneShell}>
                                <Ionicons color={colors.success} name="checkmark" size={18} />
                              </LinearGradient>
                            ) : (
                              <LinearGradient
                                colors={gradients.button}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.completeGradient}
                              >
                                <Ionicons color={colors.background} name="checkmark" size={18} />
                              </LinearGradient>
                            )}
                          </Animated.View>
                        </Pressable>
                      </View>
                    </LinearGradient>
                  );
                })}
              </View>
            </Card>
          );
        })}
      </ScrollView>

      <View style={styles.bottomBar}>
        <Button label="Finish Workout" onPress={handleFinish} />
      </View>

      <RestTimerModal
        visible={restVisible}
        seconds={restSeconds}
        nextExerciseLabel={upcomingExerciseLabel}
        onSkip={() => {
          setRestVisible(false);
          setUpcomingExerciseLabel(null);
        }}
        onAddTime={() => setRestSeconds((current) => current + 10)}
      />
      <VideoDemoModal
        visible={Boolean(videoExercise)}
        exercise={videoExercise}
        onClose={() => setVideoExercise(null)}
      />
      <WorkoutSuccessOverlay visible={showSuccess} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flexContent: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingBottom: 0,
    gap: spacing.md
  },
  topGlow: {
    position: "absolute",
    top: -160,
    right: -60,
    width: 360,
    height: 360,
    borderRadius: 180
  },
  discoveryHeader: {
    gap: spacing.sm
  },
  discoveryGlow: {
    position: "absolute",
    top: -80,
    right: -50,
    width: 220,
    height: 220,
    borderRadius: 110
  },
  planPreview: {
    gap: spacing.md,
    overflow: "hidden"
  },
  planList: {
    gap: spacing.md
  },
  optionCard: {
    gap: spacing.sm
  },
  topPanel: {
    gap: spacing.md,
    overflow: "hidden"
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.sm
  },
  headerText: {
    flex: 1,
    gap: spacing.sm
  },
  progressMeta: {
    gap: spacing.sm
  },
  progressPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden"
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm
  },
  optionMeta: {
    flex: 1,
    gap: spacing.sm
  },
  scroll: {
    flex: 1
  },
  scrollContent: {
    gap: spacing.md,
    paddingBottom: 132
  },
  exerciseCard: {
    gap: spacing.md
  },
  exerciseCardComplete: {
    opacity: 0.76
  },
  exerciseTitleWrap: {
    flex: 1,
    gap: spacing.sm
  },
  setList: {
    gap: spacing.sm
  },
  setRow: {
    gap: spacing.sm,
    borderRadius: radii.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    ...shadows.soft
  },
  activeSetRow: {
    borderColor: colors.accent,
    ...shadows.glow
  },
  completedSetRow: {
    opacity: 0.9
  },
  setHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm
  },
  setBadge: {
    gap: 4
  },
  activeBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden"
  },
  completedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden"
  },
  setActionRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: spacing.sm
  },
  inputPill: {
    flex: 1,
    minHeight: 74,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden"
  },
  inputPillFocused: {
    borderColor: colors.accent,
    ...shadows.glow
  },
  setInput: {
    flex: 1,
    color: colors.text,
    paddingVertical: 0,
    fontFamily: "Manrope_700Bold",
    fontSize: 18
  },
  completePressable: {
    width: 72
  },
  completeButton: {
    flex: 1,
    minHeight: 74,
    borderRadius: radii.md,
    overflow: "hidden"
  },
  completeGradient: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    ...shadows.glow
  },
  completeDoneShell: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  bottomBar: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: "transparent"
  }
});
