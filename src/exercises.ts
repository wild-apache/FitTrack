export type Exercise = {
  id: string;
  name: string;
  group: string;
  secondary: string[];
  equipment: string;
  level: "Beginner" | "Intermediate";
  sets: number;
  reps: string;
  description: string;
  cues: string[];
  kind: "squat" | "push" | "pull" | "raise" | "plank" | "curl" | "hinge" | "stretch" | "walk";
};

export const groups = ["Chest","Back","Shoulders","Biceps","Triceps","Quadriceps","Hamstrings","Glutes","Calves","Core","Cardio","Mobility"];

export const exercises: Exercise[] = [
  {id:"push-up",name:"Incline push-up",group:"Chest",secondary:["Triceps","Shoulders"],equipment:"Bench or sturdy surface",level:"Beginner",sets:2,reps:"8–12",description:"A beginner-friendly press that builds chest and arm strength.",cues:["Keep your body in one straight line.","Lower your chest toward the support.","Push the surface away while breathing out."],kind:"push"},
  {id:"db-press",name:"Dumbbell chest press",group:"Chest",secondary:["Triceps","Shoulders"],equipment:"Dumbbells and bench",level:"Beginner",sets:2,reps:"8–12",description:"Press dumbbells vertically while keeping your shoulder blades supported.",cues:["Keep wrists stacked over elbows.","Lower with control.","Avoid bouncing or locking the elbows hard."],kind:"push"},
  {id:"chest-fly",name:"Dumbbell chest fly",group:"Chest",secondary:["Shoulders"],equipment:"Dumbbells and bench",level:"Intermediate",sets:2,reps:"10–12",description:"A controlled chest isolation movement using a comfortable range.",cues:["Keep a soft bend in your elbows.","Open only as far as your shoulders allow.","Bring arms together without clanging weights."],kind:"raise"},
  {id:"lat-pulldown",name:"Lat pulldown",group:"Back",secondary:["Biceps"],equipment:"Cable machine",level:"Beginner",sets:2,reps:"10–12",description:"Pull the bar toward your upper chest without leaning far backward.",cues:["Start with shoulders down.","Drive elbows toward your sides.","Return slowly; do not swing."],kind:"pull"},
  {id:"seated-row",name:"Seated cable row",group:"Back",secondary:["Biceps"],equipment:"Cable machine",level:"Beginner",sets:2,reps:"10–12",description:"Row the handle toward your torso while maintaining a tall posture.",cues:["Keep your spine neutral.","Pull elbows behind you.","Avoid rocking your torso."],kind:"pull"},
  {id:"bird-dog",name:"Bird dog",group:"Back",secondary:["Core","Glutes"],equipment:"Mat",level:"Beginner",sets:2,reps:"8 each side",description:"A stability drill that trains your trunk and posterior chain.",cues:["Keep hips level.","Reach opposite arm and leg slowly.","Do not arch your lower back."],kind:"stretch"},
  {id:"shoulder-press",name:"Seated dumbbell shoulder press",group:"Shoulders",secondary:["Triceps"],equipment:"Dumbbells and bench",level:"Beginner",sets:2,reps:"8–10",description:"Press light dumbbells overhead with a stable trunk.",cues:["Begin with elbows slightly in front.","Keep ribs stacked over pelvis.","Stop if you feel shoulder pain."],kind:"push"},
  {id:"lateral-raise",name:"Dumbbell lateral raise",group:"Shoulders",secondary:[],equipment:"Light dumbbells",level:"Beginner",sets:2,reps:"10–12",description:"Raise arms out to the sides with light weights and control.",cues:["Use lighter weights than you expect.","Lead with elbows softly bent.","Stop around shoulder height."],kind:"raise"},
  {id:"bicep-curl",name:"Dumbbell biceps curl",group:"Biceps",secondary:["Forearms"],equipment:"Dumbbells",level:"Beginner",sets:2,reps:"10–12",description:"Curl the weights without swinging your torso.",cues:["Keep elbows close to your sides.","Move through a comfortable range.","Lower slowly."],kind:"curl"},
  {id:"hammer-curl",name:"Hammer curl",group:"Biceps",secondary:["Forearms"],equipment:"Dumbbells",level:"Beginner",sets:2,reps:"10–12",description:"Curl with palms facing inward to train the upper arm and forearm.",cues:["Keep palms facing each other.","Avoid shrugging.","Control the lowering phase."],kind:"curl"},
  {id:"triceps-pushdown",name:"Cable triceps pushdown",group:"Triceps",secondary:[],equipment:"Cable machine",level:"Beginner",sets:2,reps:"10–12",description:"Extend your elbows to move the cable attachment down.",cues:["Keep elbows near your ribs.","Move at the elbow, not the shoulder.","Return slowly."],kind:"push"},
  {id:"chair-squat",name:"Chair squat",group:"Quadriceps",secondary:["Glutes","Core"],equipment:"Chair or bench",level:"Beginner",sets:2,reps:"8–12",description:"Sit toward a chair and stand again with control.",cues:["Keep feet about shoulder-width.","Track knees in line with toes.","Use the chair for a comfortable depth."],kind:"squat"},
  {id:"goblet-squat",name:"Goblet squat",group:"Quadriceps",secondary:["Glutes","Core"],equipment:"One light dumbbell",level:"Beginner",sets:2,reps:"8–10",description:"Hold a dumbbell at chest height and squat within a comfortable range.",cues:["Brace gently before descending.","Keep heels grounded.","Stand by pushing the floor away."],kind:"squat"},
  {id:"leg-press",name:"Leg press",group:"Quadriceps",secondary:["Glutes"],equipment:"Leg press machine",level:"Beginner",sets:2,reps:"10–12",description:"Press the platform away without locking your knees.",cues:["Keep your lower back supported.","Use a pain-free depth.","Do not lock knees at the top."],kind:"squat"},
  {id:"glute-bridge",name:"Glute bridge",group:"Glutes",secondary:["Hamstrings","Core"],equipment:"Mat",level:"Beginner",sets:2,reps:"10–12",description:"Lift your hips by squeezing your glutes while keeping ribs down.",cues:["Keep feet planted.","Avoid over-arching your back.","Pause briefly at the top."],kind:"hinge"},
  {id:"rdl",name:"Dumbbell Romanian deadlift",group:"Hamstrings",secondary:["Glutes","Back"],equipment:"Light dumbbells",level:"Intermediate",sets:2,reps:"8–10",description:"Hinge at the hips while keeping weights close to your legs.",cues:["Soften your knees.","Push hips backward.","Stop when hamstrings feel a gentle stretch."],kind:"hinge"},
  {id:"calf-raise",name:"Standing calf raise",group:"Calves",secondary:[],equipment:"Bodyweight or support",level:"Beginner",sets:2,reps:"12–15",description:"Rise onto the balls of your feet and lower slowly.",cues:["Use support for balance.","Pause at the top.","Lower through a comfortable range."],kind:"raise"},
  {id:"dead-bug",name:"Dead bug",group:"Core",secondary:[],equipment:"Mat",level:"Beginner",sets:2,reps:"8 each side",description:"Move opposite arm and leg while keeping your lower back steady.",cues:["Move slowly.","Keep your trunk gently braced.","Shorten the range if your back arches."],kind:"plank"},
  {id:"plank",name:"Forearm plank",group:"Core",secondary:["Shoulders"],equipment:"Mat",level:"Beginner",sets:2,reps:"15–30 sec",description:"Hold a straight line from shoulders to heels for a short controlled interval.",cues:["Keep breathing.","Squeeze glutes gently.","Stop before your hips sag."],kind:"plank"},
  {id:"heel-tap",name:"Heel taps",group:"Core",secondary:[],equipment:"Mat",level:"Beginner",sets:2,reps:"10 each side",description:"Reach side to side toward your heels while keeping your trunk controlled.",cues:["Keep shoulders relaxed.","Move without pulling your neck.","Use a small range."],kind:"plank"},
  {id:"brisk-walk",name:"Brisk walk",group:"Cardio",secondary:["Full Body"],equipment:"Comfortable shoes",level:"Beginner",sets:1,reps:"10–20 min",description:"Walk at a pace where you can speak in short sentences.",cues:["Start easy for the first few minutes.","Keep a natural stride.","Slow down if you feel unwell."],kind:"walk"},
  {id:"cycle",name:"Stationary cycling",group:"Cardio",secondary:["Quadriceps"],equipment:"Exercise bike",level:"Beginner",sets:1,reps:"10–15 min",description:"Cycle at a steady, comfortable effort.",cues:["Set the seat so your knee stays slightly bent.","Begin with low resistance.","Build duration gradually."],kind:"walk"},
  {id:"cat-cow",name:"Cat-cow",group:"Mobility",secondary:["Back","Core"],equipment:"Mat",level:"Beginner",sets:1,reps:"6–8 slow cycles",description:"Move gently between spinal flexion and extension.",cues:["Coordinate movement with breathing.","Keep the range comfortable.","Avoid forcing the neck."],kind:"stretch"},
  {id:"hip-flexor",name:"Half-kneeling hip flexor stretch",group:"Mobility",secondary:["Glutes"],equipment:"Mat",level:"Beginner",sets:1,reps:"20 sec each side",description:"Gently stretch the front of the hip with a small pelvic tuck.",cues:["Use padding under your knee.","Keep ribs down.","Do not force the stretch."],kind:"stretch"},
  {id:"child-pose",name:"Child's pose",group:"Mobility",secondary:["Back"],equipment:"Mat",level:"Beginner",sets:1,reps:"20–30 sec",description:"Rest hips toward heels and reach arms forward as comfortable.",cues:["Use a cushion if needed.","Breathe comfortably.","Skip if the position causes knee discomfort."],kind:"stretch"}
];

export function getExercise(id: string) {
  return exercises.find((exercise) => exercise.id === id);
}
