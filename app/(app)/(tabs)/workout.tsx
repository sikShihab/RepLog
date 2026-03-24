import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Alert, Animated, ScrollView, StyleSheet, TextInput, View } from "react-native";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";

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
import { colors, radii, spacing } from "@/theme";
import { getWorkoutOfTheDay } from "@/utils/date";

type SetInputMap = Record<string, { weight: string; reps: string }>;

const planOptions: WorkoutPlanType[] = ["Push", "Pull", "Legs", "Full Body"];

export default function WorkoutScreen() {
  const {
    activeWorkout,
    startWorkout,
    updateSet,
    setWorkoutPosition,
    finishWorkout,
    discardWorkout
  } = useApp();
  const [inputs, setInputs] = useState<SetInputMap>({});
  const [restVisible, setRestVisible] = useState(false);
  const [restSeconds, setRestSeconds] = useState(0);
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

    scrollRef.current?.scrollTo({
      y: activeWorkout.currentExerciseIndex * 320,
      animated: true
    });
  }, [activeWorkout?.currentExerciseIndex]);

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
        : weightRefs.current[key];

    const timer = setTimeout(() => target?.focus(), 160);
    return () => clearTimeout(timer);
  }, [
    activeWorkout?.currentExerciseIndex,
    activeWorkout?.currentSetNumber,
    activeWorkout?.id,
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

    await setWorkoutPosition(nextExerciseIndex, nextSetNumber);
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
            setShowSuccess(true);
            setTimeout(() => setShowSuccess(false), 1500);
            router.push("/(app)/(tabs)/progress");
          }
        }
      ]
    );
  };

  if (!activeWorkout || !activePlan) {
    return (
      <Screen>
        <View style={styles.header}>
          <AppText variant="display" weight="bold">
            Workout
          </AppText>
          <AppText color={colors.textMuted}>
            Start a plan and SetLog drops you straight into the first working set.
          </AppText>
        </View>

        <Card style={styles.planPreview}>
          <AppText variant="caption" weight="bold" color={colors.accent}>
            WORKOUT OF THE DAY
          </AppText>
          <AppText variant="title" weight="bold">
            {getWorkoutOfTheDay()}
          </AppText>
          <AppText color={colors.textMuted}>Fast logging, clear rest, no extra steps.</AppText>
          <Button
            label="Start Workout"
            onPress={() => handleChoosePlan(getWorkoutOfTheDay())}
          />
        </Card>

        <View style={styles.planList}>
          {planOptions.map((option) => {
            const optionPlan = workoutPlans.find((item) => item.type === option);
            return (
              <Card key={option} style={styles.optionCard}>
                <View style={styles.rowBetween}>
                  <View style={styles.optionMeta}>
                    <AppText weight="bold">{option}</AppText>
                    <AppText color={colors.textMuted}>
                      {optionPlan?.durationMinutes} min | {optionPlan?.exercises.length} exercises
                    </AppText>
                  </View>
                  <Button
                    label="Start"
                    onPress={() => handleChoosePlan(option)}
                    variant="secondary"
                  />
                </View>
              </Card>
            );
          })}
        </View>

        <EmptyState
          title="No trainer? No problem."
          body="SetLog handles the structure, pacing, and tracking so you can just lift."
        />
      </Screen>
    );
  }

  const totalSets = activeWorkout.exercises.reduce(
    (sum, exercise) => sum + exercise.sets.length,
    0
  );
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
      <View style={styles.topBlock}>
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <AppText variant="display" weight="bold">
              {activeWorkout.planType} Day
            </AppText>
            <AppText color={colors.textMuted}>
              {completedExercises} / {activeWorkout.exercises.length} exercises completed
            </AppText>
          </View>
          <Button label="Discard" onPress={handleDiscard} variant="ghost" />
        </View>
        <ProgressBar progress={progress} />
        <AppText color={colors.textMuted}>Consistency wins. Stay smooth and keep moving.</AppText>
      </View>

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
                isCurrentExercise && styles.exerciseCardActive,
                isExerciseComplete && styles.exerciseCardComplete
              ]}
            >
              <View style={styles.rowBetween}>
                <View style={styles.exerciseTitleWrap}>
                  <AppText variant="title" weight="bold">
                    {exercise.exerciseName}
                  </AppText>
                  <AppText color={colors.textMuted}>
                    {exercise.sets.length} sets | {exercise.sets[0]?.targetReps ?? "Custom reps"} | Rest {exercise.restSeconds}s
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
                  const isRecentlyCompleted = recentCompletedKey === key;

                  return (
                    <View key={key} style={[styles.setRow, isActiveSet && styles.activeSetRow]}>
                      <View style={styles.setTag}>
                        <AppText weight="bold">Set {setItem.setNumber}</AppText>
                      </View>
                      <TextInput
                        ref={(input) => {
                          weightRefs.current[key] = input;
                        }}
                        style={styles.setInput}
                        keyboardType="decimal-pad"
                        value={inputs[key]?.weight ?? ""}
                        onChangeText={(value) =>
                          setInputs((current) => ({
                            ...current,
                            [key]: {
                              ...current[key],
                              weight: value,
                              reps: current[key]?.reps ?? ""
                            }
                          }))
                        }
                        placeholder="kg"
                        placeholderTextColor={colors.textFaint}
                      />
                      <TextInput
                        ref={(input) => {
                          repsRefs.current[key] = input;
                        }}
                        style={styles.setInput}
                        keyboardType="number-pad"
                        value={inputs[key]?.reps ?? ""}
                        onChangeText={(value) =>
                          setInputs((current) => ({
                            ...current,
                            [key]: {
                              ...current[key],
                              reps: value,
                              weight: current[key]?.weight ?? ""
                            }
                          }))
                        }
                        placeholder="reps"
                        placeholderTextColor={colors.textFaint}
                      />
                      <Button
                        label={setItem.reps > 0 ? "Done" : "Complete"}
                        onPress={() => handleCompleteSet(exerciseIndex, setItem.setNumber)}
                        variant={setItem.reps > 0 ? "ghost" : "secondary"}
                        disabled={setItem.reps > 0}
                        style={styles.completeButton}
                      />
                      {setItem.reps > 0 ? (
                        <Animated.View
                          style={[
                            styles.checkWrap,
                            isRecentlyCompleted && {
                              opacity: checkScale,
                              transform: [{ scale: checkScale }]
                            }
                          ]}
                        >
                          <Ionicons color={colors.success} name="checkmark" size={16} />
                        </Animated.View>
                      ) : null}
                    </View>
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
        onSkip={() => setRestVisible(false)}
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
    paddingHorizontal: spacing.lg,
    paddingBottom: 0,
    gap: spacing.md
  },
  topBlock: {
    gap: spacing.md
  },
  header: {
    gap: spacing.md
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md
  },
  headerText: {
    flex: 1,
    gap: spacing.md
  },
  planPreview: {
    gap: spacing.lg
  },
  planList: {
    gap: spacing.md
  },
  optionCard: {
    gap: spacing.md
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md
  },
  optionMeta: {
    flex: 1,
    gap: spacing.md
  },
  scroll: {
    flex: 1
  },
  scrollContent: {
    gap: spacing.md,
    paddingBottom: 120
  },
  exerciseCard: {
    gap: spacing.lg,
    opacity: 0.86
  },
  exerciseCardActive: {
    borderColor: colors.accent,
    opacity: 1
  },
  exerciseCardComplete: {
    opacity: 0.6
  },
  exerciseTitleWrap: {
    flex: 1,
    gap: spacing.md
  },
  setList: {
    gap: spacing.md
  },
  setRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.cardAlt,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border
  },
  activeSetRow: {
    borderColor: colors.accent,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 8
  },
  setTag: {
    minWidth: 62
  },
  setInput: {
    flex: 1,
    minHeight: 56,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    color: colors.text,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    fontFamily: "Manrope_500Medium"
  },
  completeButton: {
    width: 112
  },
  checkWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(104, 240, 143, 0.18)"
  },
  bottomBar: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    paddingTop: spacing.md,
    backgroundColor: "transparent"
  }
});
