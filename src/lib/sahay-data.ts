export type EmergencyType = "bleeding" | "cpr" | "choking" | "fainting" | "burns" | "safety";

export interface Guide {
  type: EmergencyType;
  title: string;
  intro: string;
  steps: string[];
}

// Stored in the bundle so guidance works offline.
export const GUIDES: Record<EmergencyType, Guide> = {
  bleeding: {
    type: "bleeding",
    title: "Bleeding",
    intro: "Okay. Let's stop the bleeding together.",
    steps: [
      "Press firmly on the wound with a clean cloth or your hand.",
      "Keep pressing hard. Do not lift the cloth to check.",
      "If blood soaks through, add another cloth on top and keep pressing.",
      "If it's an arm or leg, raise it above the heart if you can.",
      "Keep pressure until help arrives. Say call ambulance if you haven't yet.",
    ],
  },
  cpr: {
    type: "cpr",
    title: "CPR",
    intro: "Stay with me. We will do CPR. Call ambulance first if no one has.",
    steps: [
      "Check if they respond. Tap their shoulders and shout.",
      "If they are not breathing normally, lay them flat on their back.",
      "Put the heel of your hand on the centre of the chest. Other hand on top.",
      "Push hard and fast, about two pushes every second. Let the chest rise.",
      "Keep going without stopping until help arrives or they breathe.",
    ],
  },
  choking: {
    type: "choking",
    title: "Choking",
    intro: "Okay. Let's clear the airway.",
    steps: [
      "Ask them to cough hard if they can.",
      "If they can't, stand behind them and lean them forward.",
      "Give five firm back blows between the shoulder blades.",
      "Then give five abdominal thrusts. Fist above the belly button, pull in and up.",
      "Repeat back blows and thrusts. If they collapse, call ambulance and start CPR.",
    ],
  },
  fainting: {
    type: "fainting",
    title: "Fainting",
    intro: "Okay. Let's help them recover.",
    steps: [
      "Lay them flat on their back.",
      "Raise their legs about a foot off the ground.",
      "Loosen tight clothing around the neck and waist.",
      "Check they are breathing. If not, say CPR.",
      "When they wake, keep them lying down for a few minutes.",
    ],
  },
  burns: {
    type: "burns",
    title: "Burns",
    intro: "Okay. Let's cool the burn.",
    steps: [
      "Move away from the heat source.",
      "Cool the burn under cool running water for twenty minutes.",
      "Remove rings or tight items near the burn, gently.",
      "Do not use ice, butter or toothpaste.",
      "Cover loosely with cling film or a clean cloth.",
    ],
  },
  safety: {
    type: "safety",
    title: "Safety",
    intro: "I'm with you. Let's get you safe.",
    steps: [
      "Move towards a bright, busy place with people around.",
      "Keep your phone in your hand. Say alert my family to share your location.",
      "If you are in danger, say call police to call one one two.",
      "Stay where others can see you until you feel safe.",
    ],
  },
};

const KEYWORDS: [EmergencyType, string[]][] = [
  ["cpr", ["heart attack", "cpr", "not breathing", "no pulse", "cardiac", "collapsed", "chest pain", "dil"]],
  ["choking", ["chok", "can't breathe", "cannot breathe", "stuck in throat", "swallowed"]],
  ["bleeding", ["bleed", "blood", "cut", "wound", "accident", "injur", "khoon"]],
  ["burns", ["burn", "fire", "scald", "hot water", "jal"]],
  ["fainting", ["faint", "unconscious", "passed out", "dizzy", "fell down", "behosh"]],
  ["safety", ["unsafe", "follow", "danger", "attack", "harass", "threat", "stalk", "scared of someone"]],
];

export function detectEmergency(text: string): EmergencyType | null {
  const t = text.toLowerCase();
  for (const [type, words] of KEYWORDS) {
    if (words.some((w) => t.includes(w))) return type;
  }
  return null;
}

export const WAKE_WORDS = ["help", "emergency", "bachao", "bachav", "madad"];
export const hasAny = (t: string, words: string[]) => words.some((w) => t.includes(w));

export interface Contact {
  name: string;
  phone: string;
}
