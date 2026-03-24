import { WorkoutPlan } from "@/types";

export const workoutPlans: WorkoutPlan[] = [
  {
    type: "Push",
    durationMinutes: 45,
    exercises: [
      {
        id: "push-bench-press",
        name: "Barbell Bench Press",
        sets: 4,
        reps: "6-8",
        restSeconds: 90,
        youtubeId: "SCVCLChPQFY",
        primaryMuscle: "Chest",
        tips: [
          "Drive your feet into the floor before each rep.",
          "Keep your wrists stacked over your elbows."
        ]
      },
      {
        id: "push-incline-db",
        name: "Incline Dumbbell Press",
        sets: 3,
        reps: "8-10",
        restSeconds: 75,
        youtubeId: "8iPEnn-ltC8",
        primaryMuscle: "Upper Chest",
        tips: [
          "Lower the dumbbells under control.",
          "Keep your shoulder blades pinned back."
        ]
      },
      {
        id: "push-shoulder-press",
        name: "Seated Dumbbell Shoulder Press",
        sets: 3,
        reps: "8-10",
        restSeconds: 75,
        youtubeId: "qEwKCR5JCog",
        primaryMuscle: "Shoulders",
        tips: [
          "Avoid arching your lower back.",
          "Press in a slight arc, not straight forward."
        ]
      },
      {
        id: "push-lateral-raise",
        name: "Lateral Raise",
        sets: 3,
        reps: "12-15",
        restSeconds: 60,
        youtubeId: "3VcKaXpzqRo",
        primaryMuscle: "Side Delts",
        tips: [
          "Lead with your elbows.",
          "Stop around shoulder height."
        ]
      },
      {
        id: "push-triceps-rope",
        name: "Rope Triceps Pushdown",
        sets: 3,
        reps: "10-12",
        restSeconds: 60,
        youtubeId: "2-LAMcpzODU",
        primaryMuscle: "Triceps",
        tips: [
          "Keep your elbows fixed at your sides.",
          "Spread the rope at the bottom."
        ]
      }
    ]
  },
  {
    type: "Pull",
    durationMinutes: 48,
    exercises: [
      {
        id: "pull-deadlift",
        name: "Romanian Deadlift",
        sets: 4,
        reps: "6-8",
        restSeconds: 105,
        youtubeId: "2SHsk9AzdjA",
        primaryMuscle: "Hamstrings",
        tips: [
          "Push your hips back first.",
          "Keep the bar close to your legs."
        ]
      },
      {
        id: "pull-lat-pulldown",
        name: "Wide-Grip Lat Pulldown",
        sets: 3,
        reps: "8-10",
        restSeconds: 75,
        youtubeId: "CAwf7n6Luuc",
        primaryMuscle: "Lats",
        tips: [
          "Pull your elbows down toward your ribs.",
          "Avoid leaning too far back."
        ]
      },
      {
        id: "pull-row",
        name: "Chest-Supported Row",
        sets: 3,
        reps: "8-10",
        restSeconds: 75,
        youtubeId: "axoeDmW0oAY",
        primaryMuscle: "Upper Back",
        tips: [
          "Pull toward your lower ribs.",
          "Pause briefly at peak contraction."
        ]
      },
      {
        id: "pull-face-pull",
        name: "Face Pull",
        sets: 3,
        reps: "12-15",
        restSeconds: 60,
        youtubeId: "rep-qVOkqgk",
        primaryMuscle: "Rear Delts",
        tips: [
          "Aim the rope toward your nose.",
          "Keep your upper arms high."
        ]
      },
      {
        id: "pull-db-curl",
        name: "Alternating Dumbbell Curl",
        sets: 3,
        reps: "10-12",
        restSeconds: 60,
        youtubeId: "ykJmrZ5v0Oo",
        primaryMuscle: "Biceps",
        tips: [
          "Rotate your palm fully at the top.",
          "Avoid swinging your torso."
        ]
      }
    ]
  },
  {
    type: "Legs",
    durationMinutes: 50,
    exercises: [
      {
        id: "legs-back-squat",
        name: "Back Squat",
        sets: 4,
        reps: "5-8",
        restSeconds: 105,
        youtubeId: "Dy28eq2PjcM",
        primaryMuscle: "Quads",
        tips: [
          "Brace before you descend.",
          "Drive your knees over your toes."
        ]
      },
      {
        id: "legs-leg-press",
        name: "Leg Press",
        sets: 3,
        reps: "10-12",
        restSeconds: 75,
        youtubeId: "IZxyjW7MPJQ",
        primaryMuscle: "Quads",
        tips: [
          "Control the depth without your hips lifting.",
          "Press through your whole foot."
        ]
      },
      {
        id: "legs-bulgarian",
        name: "Bulgarian Split Squat",
        sets: 3,
        reps: "8-10",
        restSeconds: 75,
        youtubeId: "2C-uNgKwPLE",
        primaryMuscle: "Glutes",
        tips: [
          "Keep your chest tall.",
          "Let the front knee travel naturally."
        ]
      },
      {
        id: "legs-leg-curl",
        name: "Seated Leg Curl",
        sets: 3,
        reps: "10-12",
        restSeconds: 60,
        youtubeId: "1Tq3QdYUuHs",
        primaryMuscle: "Hamstrings",
        tips: [
          "Squeeze hard at the back of each rep.",
          "Lower slowly."
        ]
      },
      {
        id: "legs-calf-raise",
        name: "Standing Calf Raise",
        sets: 4,
        reps: "12-15",
        restSeconds: 45,
        youtubeId: "gwLzBJYoWlI",
        primaryMuscle: "Calves",
        tips: [
          "Pause at full extension.",
          "Use the deepest stretch you can control."
        ]
      }
    ]
  },
  {
    type: "Full Body",
    durationMinutes: 42,
    exercises: [
      {
        id: "full-goblet-squat",
        name: "Goblet Squat",
        sets: 3,
        reps: "10-12",
        restSeconds: 75,
        youtubeId: "MeIiIdhvXT4",
        primaryMuscle: "Quads",
        tips: [
          "Keep the weight close to your chest.",
          "Sit between your hips."
        ]
      },
      {
        id: "full-pushup",
        name: "Elevated Push-Up",
        sets: 3,
        reps: "10-15",
        restSeconds: 60,
        youtubeId: "IODxDxX7oi4",
        primaryMuscle: "Chest",
        tips: [
          "Keep your body in one line.",
          "Lower until your chest nearly touches."
        ]
      },
      {
        id: "full-row",
        name: "Single-Arm Dumbbell Row",
        sets: 3,
        reps: "8-10",
        restSeconds: 60,
        youtubeId: "roCP6wCXPqo",
        primaryMuscle: "Back",
        tips: [
          "Pull the elbow toward your hip.",
          "Avoid rotating your shoulders."
        ]
      },
      {
        id: "full-press",
        name: "Arnold Press",
        sets: 3,
        reps: "10-12",
        restSeconds: 60,
        youtubeId: "6Z15_WdXmVw",
        primaryMuscle: "Shoulders",
        tips: [
          "Rotate smoothly throughout the press.",
          "Keep your ribcage down."
        ]
      },
      {
        id: "full-hip-hinge",
        name: "Hip Thrust",
        sets: 3,
        reps: "10-12",
        restSeconds: 60,
        youtubeId: "LM8XHLYJoYs",
        primaryMuscle: "Glutes",
        tips: [
          "Tuck your chin slightly.",
          "Pause for a beat at the top."
        ]
      }
    ]
  }
];