export const lakeScenes = [
  { key: "sunset", name: "Sunset Lake" },
  { key: "moonrise", name: "Aurora Lake" },
  { key: "daybreak", name: "Morning Lake" },
] as const;

export type LakeSceneName = (typeof lakeScenes)[number]["key"];
export type FishingLine = "idle" | "cast" | "bite";
export type FishingCue = "bite" | "caught";

// Upper bounds for one uniform roll in [0, 1), in sprite order.
export const fishSpecies = [
  { name: "Ember perch", limit: 0.32 },
  { name: "Ripple trout", limit: 0.56 },
  { name: "Cherry salmon", limit: 0.74 },
  { name: "Twilight bass", limit: 0.87 },
  { name: "Leaf carp", limit: 0.97 },
  { name: "Golden koi", limit: 1 },
] as const;

export function pickFish(roll: number) {
  return fishSpecies.findIndex((fish) => roll < fish.limit);
}
