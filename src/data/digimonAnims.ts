// Auto-generated manifest of normalized square animated dot GIFs
export type DotAnimState = 'idle' | 'walking' | 'attack' | 'faint';

export const AVAILABLE_DOT_ANIMS: Record<string, DotAnimState[]> = {
  "agumon_1": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "agumon_2": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "agumon_3": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "blackagumon_1": [
    "attack",
    "idle",
    "walking"
  ],
  "blackagumon_3": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "diaboromon_1": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "diaboromon_2": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "diaboromon_3": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "gabumon_1": [
    "attack",
    "idle",
    "walking"
  ],
  "gabumon_2": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "gatomon_1": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "gatomon_2": [
    "attack",
    "idle",
    "walking"
  ],
  "guilmon_1": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "guilmon_2": [
    "attack",
    "idle",
    "walking"
  ],
  "hawkmon_1": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "hawkmon_2": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "hawkmon_3": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "patamon_1": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "patamon_2": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "patamon_3": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "renamon_1": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "renamon_2": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "renamon_3": [
    "attack",
    "idle",
    "walking"
  ],
  "tentomon_1": [
    "faint",
    "idle",
    "walking"
  ],
  "tentomon_2": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "terriermon_1": [
    "attack",
    "idle",
    "walking"
  ],
  "terriermon_2": [
    "attack",
    "idle",
    "walking"
  ],
  "terriermon_3": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "veemon_1": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "veemon_2": [
    "attack",
    "faint",
    "idle",
    "walking"
  ],
  "wormmon_1": [
    "attack",
    "idle",
    "walking"
  ],
  "wormmon_2": [
    "attack",
    "faint",
    "idle",
    "walking"
  ]
};

export function getDigimonAnimUrl(defId: string, star: 1 | 2 | 3, anim: DotAnimState): string | null {
  const key = `${defId}_${star}`;
  const list = AVAILABLE_DOT_ANIMS[key];
  if (!list || list.length === 0) return null;
  if (list.includes(anim)) return `./anims/${key}_${anim}.gif?v=2`;
  if (list.includes('idle')) return `./anims/${key}_idle.gif?v=2`;
  return null;
}
