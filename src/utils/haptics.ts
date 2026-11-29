export const triggerHaptic = (pattern: number | number[] = 20): boolean => {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      return navigator.vibrate(pattern);
    }
  } catch {
    // Ignore vibration errors on unsupported browsers
  }
  return false;
};

export const hapticPresets = {
  tap: () => triggerHaptic(14),
  finishSet: () => triggerHaptic(22),
  swipeComplete: () => triggerHaptic([18, 26, 30]),
  timerDone: () => triggerHaptic([35, 50, 35, 50, 75]),
  workoutComplete: () => triggerHaptic([30, 45, 30, 45, 80]),
  formWarning: () => triggerHaptic([60, 40, 60]),
  hydrationGoal: () => triggerHaptic([22, 30, 22, 30, 45]),
  ghostLead: () => triggerHaptic([18, 25, 42])
};
