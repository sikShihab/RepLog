import { WorkoutPlanType } from "@/types";

const weekdayPlans: WorkoutPlanType[] = [
  "Push",
  "Pull",
  "Legs",
  "Full Body",
  "Push",
  "Pull",
  "Legs"
];

export const getGreeting = (date = new Date()) => {
  const hours = date.getHours();

  if (hours < 12) {
    return "Good Morning";
  }

  if (hours < 18) {
    return "Good Afternoon";
  }

  return "Good Evening";
};

export const getWorkoutOfTheDay = (date = new Date()): WorkoutPlanType =>
  weekdayPlans[date.getDay()];

export const formatShortDate = (value: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric"
  }).format(new Date(value));

export const formatLongDate = (value: string) =>
  new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  }).format(new Date(value));

export const differenceInDays = (a: string, b: string) => {
  const first = new Date(a);
  const second = new Date(b);
  const diff = Math.abs(first.getTime() - second.getTime());

  return Math.floor(diff / (1000 * 60 * 60 * 24));
};