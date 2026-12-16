import { DIGIMONS, LEVEL_ODDS, SHOP_DIGIMON_LIST } from '../data/digimons';
import { EvolutionEvent, UnitInstance } from '../types/game';

let uidSeq = 1;
export function nextUid(prefix = 'u'): string {
  uidSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidSeq}`;
}

export function rollShop(level: number): string[] {
  const odds = LEVEL_ODDS[Math.min(8, Math.max(1, level))] ?? LEVEL_ODDS[1];
  const result: string[] = [];

  for (let i = 0; i < 5; i++) {
    const roll = Math.random() * 100;
    let acc = 0;
    let chosenCost = 1;
    for (let c = 0; c < odds.length; c++) {
      acc += odds[c];
      if (roll <= acc) {
        chosenCost = c + 1;
        break;
      }
    }
    const pool = SHOP_DIGIMON_LIST.filter((d) => d.cost === chosenCost);
    const fallback = pool.length > 0 ? pool : SHOP_DIGIMON_LIST;
    const pick = fallback[Math.floor(Math.random() * fallback.length)];
    result.push(pick.id);
  }
  return result;
}

export function getUsedBoardSlots(units: UnitInstance[]): number {
  return units
    .filter((u) => u.location === 'board')
    .reduce((sum, u) => sum + (DIGIMONS[u.defId]?.slots ?? 1), 0);
}

export function getSellValue(unit: UnitInstance): number {
  const def = DIGIMONS[unit.defId];
  if (!def) return 1;
  if (unit.defId === 'omnimon') return 15;
  const base = def.cost;
  if (unit.star === 1) return base;
  if (unit.star === 2) return Math.max(2, base * 3 - 1);
  return Math.max(5, base * 9 - 2);
}

/**
 * 동일 defId + 동일 star 3마리 보유 시 자동 진화 (1*->2*, 2*->3* 연쇄 지원)
 */
export function resolveAutoEvolution(units: UnitInstance[]): {
  units: UnitInstance[];
  events: EvolutionEvent[];
} {
  let current = [...units];
  const events: EvolutionEvent[] = [];
  let merged = true;

  while (merged) {
    merged = false;
    const groups = new Map<string, UnitInstance[]>();
    for (const u of current) {
      if (u.star >= 3) continue;
      const key = `${u.defId}_${u.star}`;
      const arr = groups.get(key) ?? [];
      arr.push(u);
      groups.set(key, arr);
    }

    for (const [, group] of groups.entries()) {
      if (group.length >= 3) {
        // 보드에 있는 유닛을 우선 승격 대상으로 선택
        group.sort((a, b) => (a.location === 'board' ? -1 : 1) - (b.location === 'board' ? -1 : 1));
        const [primary, second, third] = group;
        const mergedItems = [...primary.items, ...second.items, ...third.items].slice(0, 3);
        const def = DIGIMONS[primary.defId];
        const nextStar = (primary.star + 1) as 2 | 3;

        const upgraded: UnitInstance = {
          ...primary,
          star: nextStar,
          items: mergedItems,
        };

        const removeIds = new Set([primary.uid, second.uid, third.uid]);
        current = current.filter((u) => !removeIds.has(u.uid));
        current.push(upgraded);

        if (def) {
          events.push({
            id: nextUid('evo'),
            defId: primary.defId,
            fromName: def.stages[primary.star - 1].name,
            toName: def.stages[nextStar - 1].name,
            toStar: nextStar,
          });
        }
        merged = true;
        break;
      }
    }
  }

  return { units: current, events };
}

/**
 * ★ 워그레이몬(아구몬 3성) + 메탈가루루몬(파피몬 3성) 조그레스 가능 여부 체크
 */
export function canJogressOmnimon(units: UnitInstance[]): boolean {
  const hasWarGreymon = units.some((u) => u.defId === 'agumon' && u.star === 3);
  const hasMetalGarurumon = units.some((u) => u.defId === 'gabumon' && u.star === 3);
  return hasWarGreymon && hasMetalGarurumon;
}

export function performJogressOmnimon(
  units: UnitInstance[],
  maxSlots: number
): { units: UnitInstance[]; event: EvolutionEvent } | null {
  const wg = units.find((u) => u.defId === 'agumon' && u.star === 3);
  const mg = units.find((u) => u.defId === 'gabumon' && u.star === 3);
  if (!wg || !mg) return null;

  const remaining = units.filter((u) => u.uid !== wg.uid && u.uid !== mg.uid);
  const mergedItems = [...wg.items, ...mg.items].slice(0, 3);
  const usedAfterRemove = getUsedBoardSlots(remaining);

  let location: 'board' | 'bench' = 'bench';
  let row: number | undefined;
  let col: number | undefined;
  let benchIndex: number | undefined;

  if (wg.location === 'board' && usedAfterRemove + 2 <= maxSlots) {
    location = 'board';
    row = wg.row;
    col = wg.col;
  } else if (mg.location === 'board' && usedAfterRemove + 2 <= maxSlots) {
    location = 'board';
    row = mg.row;
    col = mg.col;
  } else {
    // 빈 벤치 찾기
    const usedBench = new Set(remaining.filter((u) => u.location === 'bench').map((u) => u.benchIndex));
    for (let i = 0; i < 8; i++) {
      if (!usedBench.has(i)) {
        benchIndex = i;
        break;
      }
    }
  }

  const omnimon: UnitInstance = {
    uid: nextUid('omni'),
    defId: 'omnimon',
    star: 1,
    items: mergedItems,
    location,
    row,
    col,
    benchIndex,
  };

  return {
    units: [...remaining, omnimon],
    event: {
      id: nextUid('jog'),
      defId: 'omnimon',
      fromName: '워그레이몬 + 메탈가루루몬',
      toName: '오메가몬 (조그레스 초궁극체)',
      toStar: 3,
      isJogress: true,
    },
  };
}
