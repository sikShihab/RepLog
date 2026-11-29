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

export interface WeekDaySlot {
  key: string;
  shortLabel: string;
  dayNumber: number;
  isToday: boolean;
  dateObj: Date;
}

export const getCurrentWeekDays = (anchor = new Date()): WeekDaySlot[] => {
  const dayOfWeek = anchor.getDay();
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const labels = ["M", "T", "W", "T", "F", "S", "S"];
  const todayKey = anchor.toDateString();

  return labels.map((shortLabel, idx) => {
    const d = new Date(anchor);
    d.setHours(0, 0, 0, 0);
    d.setDate(anchor.getDate() + mondayOffset + idx);
    return {
      key: d.toDateString(),
      shortLabel,
      dayNumber: d.getDate(),
      isToday: d.toDateString() === todayKey,
      dateObj: d
    };
  });
};