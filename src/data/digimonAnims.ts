// Auto-generated manifest of animated dot GIFs (idle, walking, attack, faint)
export type DotAnimState = 'idle' | 'walking' | 'attack' | 'faint';

export const AVAILABLE_DOT_ANIMS: Record<string, DotAnimState[]> = {
  "agumon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "agumon_2": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "agumon_3": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "blackagumon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "blackagumon_3": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "diaboromon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "diaboromon_2": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "diaboromon_3": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "gabumon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "gabumon_2": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "gabumon_3": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "gatomon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "gatomon_2": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "guilmon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "guilmon_2": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "guilmon_3": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "hawkmon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "hawkmon_2": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "hawkmon_3": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "patamon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "patamon_2": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "patamon_3": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "renamon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "renamon_2": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "renamon_3": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "tentomon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "tentomon_2": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "tentomon_3": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "terriermon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "terriermon_2": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "terriermon_3": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "veemon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "veemon_2": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "wormmon_1": [
    "idle",
    "walking",
    "attack",
    "faint"
  ],
  "wormmon_2": [
    "idle",
    "walking",
    "attack",
    "faint"
  ]
};

export function getDigimonAnimUrl(defId: string, star: 1 | 2 | 3, anim: DotAnimState): string | null {
  const key = `${defId}_${star}`;
  const list = AVAILABLE_DOT_ANIMS[key];
  if (!list || list.length === 0) return null;
  if (list.includes(anim)) return `./anims/${key}_${anim}.gif`;
  if (list.includes('idle')) return `./anims/${key}_idle.gif`;
  return null;
}
