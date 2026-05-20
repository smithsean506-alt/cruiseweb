// Mock data powering the proximity feed, chats, profile, and match screen.
export interface CruisePerson {
  id: string;
  name: string;
  age: number;
  distance: number; // meters
  bio: string;
  vibe: string;
  hue: number; // for gradient avatar
  rotation: number; // polaroid tilt
  online: boolean;
  interests: string[];
}

const names = [
  ["Aria", 24, "Cinema & ramen", "midnight wanderer", 312, -4, true, ["film", "ramen", "vinyl"]],
  ["Sasha", 27, "Pilot, plant mom", "sky high", 540, 3, true, ["travel", "plants", "wine"]],
  ["Mira", 22, "Choreographer", "soft chaos", 120, -2, false, ["dance", "thrifting", "matcha"]],
  ["Theo", 29, "Builds odd robots", "garage romantic", 890, 5, true, ["tech", "synth", "skating"]],
  ["Nika", 25, "Writes love letters", "paper hearts", 1500, -3, false, ["poetry", "tea", "rain"]],
  ["June", 28, "Surf instructor", "salt & sun", 2100, 2, true, ["surf", "yoga", "tacos"]],
  ["Eli", 26, "Jazz pianist", "smoke & velvet", 450, -5, true, ["jazz", "whiskey", "noir"]],
  ["Iris", 23, "Tattoo artist", "ink & honey", 760, 4, false, ["art", "moths", "ritual"]],
  ["Ren", 30, "Chef de partie", "knife skills", 980, -1, true, ["cooking", "markets", "anime"]],
  ["Lou", 21, "Skateboard poet", "concrete dreams", 220, 2, true, ["skate", "graffiti", "rap"]],
  ["Zia", 26, "Architect", "blueprints & espresso", 1200, -3, false, ["design", "coffee", "books"]],
  ["Mateo", 28, "DJ / barista", "late set", 670, 3, true, ["music", "coffee", "vinyl"]],
] as const;

export const people: CruisePerson[] = names.map(([n, a, b, v, d, r, o, i], idx) => ({
  id: `p${idx}`,
  name: n as string,
  age: a as number,
  bio: b as string,
  vibe: v as string,
  distance: d as number,
  rotation: r as number,
  online: o as boolean,
  interests: [...(i as readonly string[])],
  hue: (idx * 47) % 360,
}));

export function getPerson(id: string) {
  return people.find(p => p.id === id) ?? people[0];
}

export function formatDistance(m: number) {
  if (m < 1000) return `${m} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

export interface ChatPreview {
  id: string;
  personId: string;
  last: string;
  time: string;
  unread: number;
  typing?: boolean;
}

export const chats: ChatPreview[] = [
  { id: "c1", personId: "p0", last: "okay but where exactly 👀", time: "now", unread: 2, typing: true },
  { id: "c2", personId: "p3", last: "voice message", time: "12m", unread: 1 },
  { id: "c3", personId: "p6", last: "you free saturday?", time: "1h", unread: 0 },
  { id: "c4", personId: "p1", last: "🥹", time: "3h", unread: 0 },
  { id: "c5", personId: "p9", last: "send the playlist pls", time: "yest", unread: 0 },
];

export type MessageKind = "text" | "voice" | "sticker";
export interface Message {
  id: string;
  from: "me" | "them";
  kind: MessageKind;
  body: string;
  time: string;
  read?: boolean;
  duration?: number; // for voice, seconds
}

export const initialThread: Message[] = [
  { id: "m1", from: "them", kind: "text", body: "spotted you at the corner café this morning", time: "10:02" },
  { id: "m2", from: "me", kind: "text", body: "the one with the broken neon sign?", time: "10:03", read: true },
  { id: "m3", from: "them", kind: "sticker", body: "💜", time: "10:03" },
  { id: "m4", from: "them", kind: "voice", body: "", time: "10:04", duration: 9 },
  { id: "m5", from: "me", kind: "text", body: "okay but where exactly 👀", time: "10:06", read: false },
];
