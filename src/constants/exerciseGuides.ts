export type MovementPattern = "press" | "pull" | "squat" | "hinge" | "raise" | "curl";

export interface ExerciseFormGuide {
  tempo: string;
  breathing: string;
  pattern: MovementPattern;
  setup: string[];
  execution: string[];
  mistakes: string[];
}

const guidesById: Record<string, ExerciseFormGuide> = {
  "push-bench-press": {
    tempo: "3-1-1-0 (3s lower, 1s chest pause)",
    breathing: "Inhale and brace at the top, exhale past the sticking point.",
    pattern: "press",
    setup: [
      "Retract and depress your shoulder blades into the bench.",
      "Plant both heels flat on the floor with slight arch under your lower back.",
      "Grip just outside shoulder width with wrists stacked directly above elbows."
    ],
    execution: [
      "Lower the bar smoothly toward your lower sternum with elbows tucked ~45°.",
      "Touch lightly without bouncing, keeping chest up.",
      "Drive feet into the floor and press back slightly toward the rack."
    ],
    mistakes: [
      "Flaring elbows straight out to 90°.",
      "Lifting hips off the bench or bouncing the bar off the ribcage."
    ]
  },
  "push-incline-db": {
    tempo: "3-0-1-0",
    breathing: "Inhale on the descent, exhale as dumbbells press up.",
    pattern: "press",
    setup: [
      "Set bench angle between 30° and 45°.",
      "Kick dumbbells up to chest level and tuck shoulder blades back."
    ],
    execution: [
      "Lower dumbbells outside the upper chest until elbows sit slightly below torso.",
      "Press upward in a smooth arc without clanking weights together."
    ],
    mistakes: [
      "Setting bench too steep (>50°), shifting load away from upper chest.",
      "Shrugging shoulders toward ears at the top."
    ]
  },
  "push-shoulder-press": {
    tempo: "2-0-1-0",
    breathing: "Brace core before pressing; exhale at lockout.",
    pattern: "press",
    setup: [
      "Sit tall against an upright bench with ribcage stacked over hips.",
      "Hold dumbbells just ahead of shoulders with elbows angled ~30° forward."
    ],
    execution: [
      "Press overhead until biceps align near ears without locking ribs open.",
      "Lower slowly back to ear/chin height."
    ],
    mistakes: [
      "Overarching the lumbar spine to push heavier weight.",
      "Flaring elbows straight behind the head."
    ]
  },
  "push-lateral-raise": {
    tempo: "2-1-2-0",
    breathing: "Exhale as arms lift, inhale on the controlled 2s lower.",
    pattern: "raise",
    setup: [
      "Stand tall with a slight 10° forward torso lean.",
      "Keep elbows softly bent and dumbbells resting slightly in front of thighs."
    ],
    execution: [
      "Sweep weights out wide toward the walls until hands reach shoulder level.",
      "Pause briefly at the top, then lower slowly resisting gravity."
    ],
    mistakes: [
      "Swinging the hips to heave the dumbbells up.",
      "Lifting wrists higher than elbows."
    ]
  },
  "push-triceps-rope": {
    tempo: "2-1-2-0",
    breathing: "Exhale during extension, inhale returning elbows to 90°.",
    pattern: "press",
    setup: [
      "Pin upper arms tightly to your ribcage and hinge slightly forward.",
      "Grip the rope ends with neutral thumbs facing up."
    ],
    execution: [
      "Extend forearms straight down and pull the rope apart at lockout.",
      "Return smoothly until forearms hit parallel without drifting elbows forward."
    ],
    mistakes: [
      "Letting elbows swing forward to turn it into a lat pulldown.",
      "Cutting the bottom lockout short."
    ]
  },
  "pull-deadlift": {
    tempo: "3-1-1-0",
    breathing: "Big belly brace at top; exhale after passing the knees on ascent.",
    pattern: "hinge",
    setup: [
      "Stand hip-width apart holding bar against upper thighs.",
      "Unlock knees softly (~15°) and lock that knee angle in place."
    ],
    execution: [
      "Push hips straight back toward the wall behind you while shaving thighs with bar.",
      "Stop below knees when hamstring tension peaks, then drive hips forward."
    ],
    mistakes: [
      "Rounding the lower back to chase extra depth.",
      "Letting the barbell drift away from the shins."
    ]
  },
  "pull-lat-pulldown": {
    tempo: "2-1-2-0",
    breathing: "Exhale pulling bar to upper chest; inhale reaching overhead.",
    pattern: "pull",
    setup: [
      "Lock thighs firmly under the pad and grip wider than shoulder width.",
      "Lean back just 10–15° with chest proud."
    ],
    execution: [
      "Pull elbows down toward your back pockets until bar nears collarbone.",
      "Control the ascent to a full overhead stretch."
    ],
    mistakes: [
      "Leaning far back into a horizontal row.",
      "Bending wrists and pulling purely with biceps."
    ]
  },
  "pull-row": {
    tempo: "2-1-2-0",
    breathing: "Exhale pulling handles back, inhale stretching shoulders forward.",
    pattern: "pull",
    setup: [
      "Press sternum flush against the chest pad and plant feet securely.",
      "Let arms hang long to protract the shoulder blades."
    ],
    execution: [
      "Drive elbows back toward your hips and squeeze mid-back for 1 full second.",
      "Lower under control to full stretch."
    ],
    mistakes: [
      "Lifting chest off the pad to yank heavy reps.",
      "Shrugging shoulders up toward ears."
    ]
  },
  "pull-face-pull": {
    tempo: "2-1-2-0",
    breathing: "Exhale pulling rope toward forehead; inhale returning forward.",
    pattern: "pull",
    setup: [
      "Set pulley at eye height and take a split stance for balance.",
      "Grip rope with thumbs pointing backward."
    ],
    execution: [
      "Pull rope apart toward your temples while rotating knuckles back (double biceps pose).",
      "Hold the rear-delt squeeze for 1 second before extending."
    ],
    mistakes: [
      "Dropping elbows below shoulder height.",
      "Using too much weight and leaning backward."
    ]
  },
  "pull-db-curl": {
    tempo: "2-1-2-0",
    breathing: "Exhale curling up, inhale lowering smoothly.",
    pattern: "curl",
    setup: [
      "Stand tall with elbows tucked at your sides and shoulders relaxed.",
      "Start with palms facing your thighs."
    ],
    execution: [
      "Curl one dumbbell upward while rotating pinky upward for full biceps supination.",
      "Lower all the way down without swinging."
    ],
    mistakes: [
      "Rocking torso backward to initiate the rep.",
      "Dropping weights down quickly without eccentric control."
    ]
  },
  "legs-back-squat": {
    tempo: "3-1-1-0",
    breathing: "Inhale deep into core before descending; exhale near the top.",
    pattern: "squat",
    setup: [
      "Rest bar across upper traps/rear delts and take shoulder-width stance.",
      "Screw feet into floor and brace 360° around your midsection."
    ],
    execution: [
      "Break at knees and hips together, tracking knees cleanly over toes.",
      "Hit parallel or below, then drive upward evenly through mid-foot."
    ],
    mistakes: [
      "Knees collapsing inward out of the bottom.",
      "Hips shooting up faster than the chest."
    ]
  },
  "legs-leg-press": {
    tempo: "3-1-1-0",
    breathing: "Inhale lowering sled, exhale pressing through mid-foot & heel.",
    pattern: "squat",
    setup: [
      "Place feet shoulder-width apart near center/lower sled.",
      "Grip side handles tightly to anchor pelvis into the seat."
    ],
    execution: [
      "Lower sled until knees approach chest while lower back stays glued to pad.",
      "Press smoothly stopping just shy of knee hyperextension."
    ],
    mistakes: [
      "Letting tailbone curl up off the pad at the bottom.",
      "Locking knees violently at the top."
    ]
  },
  "legs-bulgarian": {
    tempo: "3-0-1-0",
    breathing: "Inhale descending into lunge, exhale driving up through front foot.",
    pattern: "squat",
    setup: [
      "Rest back foot laces on bench; step front foot roughly two foot-lengths forward.",
      "Hold torso tall or slightly hinged forward for extra glute bias."
    ],
    execution: [
      "Drop back knee straight down toward the floor until front thigh hits parallel.",
      "Push firmly through front heel and mid-foot."
    ],
    mistakes: [
      "Standing on a tightrope (feet too narrow side-to-side).",
      "Pushing off the rear foot instead of loading the front leg."
    ]
  },
  "legs-leg-curl": {
    tempo: "2-1-3-0",
    breathing: "Exhale pulling heels under seat; inhale straightening slowly.",
    pattern: "curl",
    setup: [
      "Align knee joint directly with machine pivot axis.",
      "Lock lap pad snugly over thighs so hips cannot rise."
    ],
    execution: [
      "Curl pad smoothly all the way beneath the bench and hold 1s peak contraction.",
      "Take 3 seconds extending legs back to start."
    ],
    mistakes: [
      "Letting hips lift off the seat during heavy reps.",
      "Skipping the bottom stretched range."
    ]
  },
  "legs-calf-raise": {
    tempo: "2-2-1-2",
    breathing: "Exhale rising onto big-toe ball; pause 2s in deep bottom stretch.",
    pattern: "raise",
    setup: [
      "Place balls of feet firmly on block with heels hanging free.",
      "Keep knees straight (not hyperextended) and core braced."
    ],
    execution: [
      "Lower heels slowly into a deep 2-second stretch at the bottom.",
      "Drive explosively onto the balls of feet and squeeze at the top."
    ],
    mistakes: [
      "Bouncing quickly out of the bottom using Achilles tendon momentum.",
      "Rolling onto the outer edges of the feet."
    ]
  }
};

const fallbackPatternByKey = (primaryMuscle: string, name: string): MovementPattern => {
  const txt = `${primaryMuscle} ${name}`.toLowerCase();
  if (txt.includes("squat") || txt.includes("leg press")) return "squat";
  if (txt.includes("deadlift") || txt.includes("thrust") || txt.includes("hinge")) return "hinge";
  if (txt.includes("row") || txt.includes("pulldown") || txt.includes("pull")) return "pull";
  if (txt.includes("curl")) return "curl";
  if (txt.includes("raise")) return "raise";
  return "press";
};

export const getExerciseFormGuide = (
  exerciseId: string,
  primaryMuscle: string,
  exerciseName: string
): ExerciseFormGuide => {
  if (guidesById[exerciseId]) {
    return guidesById[exerciseId];
  }
  const pattern = fallbackPatternByKey(primaryMuscle, exerciseName);
  return {
    tempo: "2-1-1-0 (controlled eccentric)",
    breathing: "Inhale on the lowering phase, exhale smoothly through exertion.",
    pattern,
    setup: [
      "Brace your core and anchor your feet or torso before initiating the first rep.",
      `Align joint path cleanly to load the ${primaryMuscle.toLowerCase()} without momentum.`
    ],
    execution: [
      "Move through a full, pain-free range of motion with steady tempo.",
      "Pause briefly at peak tension before resetting smoothly."
    ],
    mistakes: [
      "Rushing the lowering phase or bouncing out of the bottom.",
      "Using excessive body English that shifts tension off the target muscle."
    ]
  };
};
