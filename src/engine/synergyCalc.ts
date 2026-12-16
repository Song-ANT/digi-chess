import { DIGIMONS } from '../data/digimons';
import { TRAITS } from '../data/synergies';
import { ActiveSynergy, TraitId, UnitInstance } from '../types/game';

export function calculateSynergies(boardUnits: UnitInstance[]): ActiveSynergy[] {
  // 중복 기물(같은 defId)은 시너지 카운트 1회만 인정 (TFT 표준)
  const uniqueDefIds = new Set(boardUnits.map((u) => u.defId));
  const counts: Partial<Record<TraitId, number>> = {};

  uniqueDefIds.forEach((defId) => {
    const def = DIGIMONS[defId];
    if (!def) return;
    def.origins.forEach((o) => {
      counts[o] = (counts[o] ?? 0) + 1;
    });
    def.classes.forEach((c) => {
      counts[c] = (counts[c] ?? 0) + 1;
    });
  });

  const list: ActiveSynergy[] = [];
  (Object.keys(counts) as TraitId[]).forEach((traitId) => {
    const count = counts[traitId] ?? 0;
    const def = TRAITS[traitId];
    if (!def || count <= 0) return;
    let activeTier = 0;
    def.thresholds.forEach((t, idx) => {
      if (count >= t) activeTier = idx + 1;
    });
    list.push({
      traitId,
      name: def.name,
      category: def.category,
      count,
      activeTier,
      thresholds: def.thresholds,
      description: def.description,
      color: def.color,
    });
  });

  // 활성 티어 높은 순 -> 카운트 높은 순 정렬
  return list.sort((a, b) => {
    if (b.activeTier !== a.activeTier) return b.activeTier - a.activeTier;
    return b.count - a.count;
  });
}

export function getTraitTier(synergies: ActiveSynergy[], traitId: TraitId): number {
  return synergies.find((s) => s.traitId === traitId)?.activeTier ?? 0;
}
