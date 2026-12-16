import { DIGIMONS } from '../data/digimons';
import { CREST_ITEMS } from '../data/items';
import {
  ActiveSynergy,
  BeamEffect,
  CombatUnit,
  FloatingEffect,
  StageWaveDef,
  UnitInstance,
  VfxKind,
} from '../types/game';
import { sfx } from './sfx';
import { calculateSynergies, getTraitTier } from './synergyCalc';
import { nextUid } from './shopLogic';

function getSignatureSkillVfx(defId: string): {
  vfx: VfxKind;
  sfxKind: 'fire' | 'ice' | 'laser' | 'slash' | 'holy' | 'lightning' | 'omnimon';
} {
  switch (defId) {
    case 'omnimon':
      return { vfx: 'omnimon_dual', sfxKind: 'omnimon' };
    case 'agumon':
    case 'blackagumon':
    case 'agunimon':
    case 'agumonS':
      return { vfx: 'terra_force', sfxKind: 'fire' };
    case 'gabumon':
    case 'lobomon':
      return { vfx: 'cocytus_breath', sfxKind: 'ice' };
    case 'patamon':
    case 'gatomon':
      return { vfx: 'seven_heavens', sfxKind: 'holy' };
    case 'veemon':
      return { vfx: 'positron_laser', sfxKind: 'laser' };
    case 'guilmon':
    case 'imperialdramonPM':
      return { vfx: 'royal_saber', sfxKind: 'slash' };
    case 'terriermon':
    case 'impmon':
      return { vfx: 'barrage', sfxKind: 'fire' };
    case 'tentomon':
      return { vfx: 'lightning', sfxKind: 'lightning' };
    case 'renamon':
      return { vfx: 'mandala', sfxKind: 'holy' };
    case 'diaboromon':
      return { vfx: 'catastrophe', sfxKind: 'laser' };
    default:
      return { vfx: 'cross_slash', sfxKind: 'slash' };
  }
}

export const BOARD_ROWS = 6;
export const BOARD_COLS = 7;

// Odd-r offset -> cube distance
export function hexDistance(r1: number, c1: number, r2: number, c2: number): number {
  const x1 = c1 - ((r1 - (r1 & 1)) >> 1);
  const z1 = r1;
  const y1 = -x1 - z1;

  const x2 = c2 - ((r2 - (r2 & 1)) >> 1);
  const z2 = r2;
  const y2 = -x2 - z2;

  return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2), Math.abs(z1 - z2));
}

export function getHexNeighbors(row: number, col: number): Array<[number, number]> {
  const isOdd = row % 2 === 1;
  const dirs = isOdd
    ? [
        [-1, 0],
        [-1, 1],
        [0, -1],
        [0, 1],
        [1, 0],
        [1, 1],
      ]
    : [
        [-1, -1],
        [-1, 0],
        [0, -1],
        [0, 1],
        [1, -1],
        [1, 0],
      ];
  return dirs
    .map(([dr, dc]) => [row + dr, col + dc] as [number, number])
    .filter(([r, c]) => r >= 0 && r < BOARD_ROWS && c >= 0 && c < BOARD_COLS);
}

function buildCombatUnit(
  uid: string,
  defId: string,
  star: 1 | 2 | 3,
  team: 'player' | 'enemy',
  row: number,
  col: number,
  items: string[],
  synergies: ActiveSynergy[]
): CombatUnit {
  const def = DIGIMONS[defId];
  const starMult = star === 1 ? 1 : star === 2 ? 1.85 : 3.25;

  let maxHp = Math.round(def.baseHp * starMult);
  let atk = Math.round(def.baseAtk * starMult);
  let defStat = def.baseDef + (star - 1) * 10;
  let attackSpeed = def.attackSpeed;
  let startMana = def.startMana;
  let critChance = 0.12;
  let lifesteal = 0;
  let skillPowerMult = 1;
  let dodgeChance = 0;
  let shield = 0;
  let manaOnHitBonus = 0;

  // 아이템 보너스 적용
  let atkPct = 0;
  let asPct = 0;
  for (const itemId of items) {
    const item = CREST_ITEMS[itemId];
    if (!item) continue;
    if (item.bonuses.atkPct) atkPct += item.bonuses.atkPct;
    if (item.bonuses.asPct) asPct += item.bonuses.asPct;
    if (item.bonuses.hpFlat) maxHp += item.bonuses.hpFlat;
    if (item.bonuses.defFlat) defStat += item.bonuses.defFlat;
    if (item.bonuses.startMana) startMana += item.bonuses.startMana;
    if (item.bonuses.lifesteal) lifesteal += item.bonuses.lifesteal;
    if (item.bonuses.skillPct) skillPowerMult += item.bonuses.skillPct;
  }

  // 시너지 적용
  const hasOrigin = (o: string) => def.origins.includes(o as never);
  const hasClass = (c: string) => def.classes.includes(c as never);

  const advTier = getTraitTier(synergies, 'adventure');
  if (advTier > 0 && hasOrigin('adventure')) {
    startMana += advTier === 1 ? 15 : advTier === 2 ? 30 : 45;
    atkPct += advTier === 1 ? 0.12 : advTier === 2 ? 0.25 : 0.42;
  }

  const ztTier = getTraitTier(synergies, 'zeroTwo');
  if (ztTier > 0 && hasOrigin('zeroTwo')) {
    asPct += ztTier === 1 ? 0.18 : 0.38;
    skillPowerMult += ztTier === 1 ? 0.15 : 0.35;
  }

  const tmTier = getTraitTier(synergies, 'tamers');
  if (tmTier > 0 && hasOrigin('tamers')) {
    critChance += tmTier === 1 ? 0.2 : 0.4;
    maxHp = Math.round(maxHp * (tmTier === 1 ? 1.15 : 1.35));
  }

  const svTier = getTraitTier(synergies, 'savers');
  if (svTier > 0 && hasOrigin('savers')) {
    manaOnHitBonus += 8;
    atkPct += 0.2;
  }

  const mvTier = getTraitTier(synergies, 'movie');
  if (mvTier === 1 && hasOrigin('movie')) {
    maxHp = Math.round(maxHp * 1.2);
    atkPct += 0.2;
  } else if (mvTier >= 2) {
    atkPct += 0.22;
    skillPowerMult += 0.22;
  }

  const vacTier = getTraitTier(synergies, 'vaccine');
  if (vacTier > 0 && hasClass('vaccine')) {
    const pct = vacTier === 1 ? 0.18 : vacTier === 2 ? 0.32 : 0.5;
    shield += Math.round(maxHp * pct);
  }

  const virTier = getTraitTier(synergies, 'virus');
  if (virTier > 0 && hasClass('virus')) {
    critChance += virTier === 1 ? 0.18 : 0.35;
    atkPct += virTier === 1 ? 0.15 : 0.35;
  }

  const datTier = getTraitTier(synergies, 'data');
  if (datTier > 0 && hasClass('data')) {
    asPct += datTier === 1 ? 0.2 : 0.42;
    dodgeChance += datTier === 1 ? 0.1 : 0.22;
  }

  const drgTier = getTraitTier(synergies, 'dragon');
  if (drgTier > 0 && hasClass('dragon')) {
    skillPowerMult += drgTier === 1 ? 0.22 : drgTier === 2 ? 0.48 : 0.85;
  }

  const angTier = getTraitTier(synergies, 'angel');
  if (angTier > 0) {
    startMana += 20;
    if (hasClass('angel')) skillPowerMult += 0.25;
  }

  const bstTier = getTraitTier(synergies, 'beast');
  if (bstTier > 0 && hasClass('beast')) {
    lifesteal += bstTier === 1 ? 0.15 : 0.3;
    asPct += bstTier === 1 ? 0.15 : 0.3;
  }

  const warTier = getTraitTier(synergies, 'warrior');
  if (warTier > 0 && hasClass('warrior')) {
    defStat += warTier === 1 ? 25 : 55;
    maxHp += warTier === 1 ? 180 : 420;
  }

  const snpTier = getTraitTier(synergies, 'sniper');
  if (snpTier > 0 && hasClass('sniper')) {
    atkPct += 0.3;
    critChance += 0.15;
  }

  const magTier = getTraitTier(synergies, 'mage');
  if (magTier > 0 && hasClass('mage')) {
    skillPowerMult += 0.2;
    startMana += 15;
  }

  const trnTier = getTraitTier(synergies, 'transcendent');
  if (trnTier === 1 && hasClass('transcendent')) {
    atkPct += 0.15;
    skillPowerMult += 0.15;
  } else if (trnTier >= 2) {
    asPct += 0.25;
    skillPowerMult += 0.25;
  }

  atk = Math.round(atk * (1 + atkPct));
  attackSpeed = Number((attackSpeed * (1 + asPct)).toFixed(2));

  return {
    uid,
    defId,
    star,
    team,
    row,
    col,
    hp: maxHp,
    maxHp,
    shield,
    mana: Math.min(def.maxMana, startMana),
    maxMana: def.maxMana,
    atk,
    def: defStat,
    attackSpeed,
    range: def.range,
    critChance: Math.min(0.85, critChance),
    lifesteal,
    skillPowerMult,
    dodgeChance,
    manaOnHitBonus,
    attackCooldown: 0.25 + Math.random() * 0.2,
    stunTimer: 0,
    alive: true,
    damageDealt: 0,
    items,
    slots: def.slots,
    animState: 'idle',
    animTimer: 0,
    deathTimer: 0,
    lungeDx: 0,
    lungeDy: 0,
  };
}

export function initCombatState(
  playerBoardUnits: UnitInstance[],
  wave: StageWaveDef
): CombatUnit[] {
  const playerSynergies = calculateSynergies(playerBoardUnits);
  const enemyMockUnits: UnitInstance[] = wave.enemies.map((e, i) => ({
    uid: `e_${i}`,
    defId: e.defId,
    star: e.star,
    items: [],
    location: 'board',
    row: e.row,
    col: e.col,
  }));
  const enemySynergies = calculateSynergies(enemyMockUnits);

  const combatUnits: CombatUnit[] = [];
  for (const u of playerBoardUnits) {
    if (u.row === undefined || u.col === undefined) continue;
    combatUnits.push(
      buildCombatUnit(u.uid, u.defId, u.star, 'player', u.row, u.col, u.items, playerSynergies)
    );
  }
  for (const e of enemyMockUnits) {
    combatUnits.push(
      buildCombatUnit(e.uid, e.defId, e.star, 'enemy', e.row!, e.col!, [], enemySynergies)
    );
  }
  return combatUnits;
}

export interface CombatTickResult {
  units: CombatUnit[];
  floats: FloatingEffect[];
  beams: BeamEffect[];
  winner: 'player' | 'enemy' | null;
}

export function stepCombat(
  prevUnits: CombatUnit[],
  dt: number,
  tickCount: number,
  playerFrontierActive: boolean
): CombatTickResult {
  const units = prevUnits.map((u) => ({ ...u }));
  const floats: FloatingEffect[] = [];
  const beams: BeamEffect[] = [];
  const now = Date.now();

  const applyDamage = (
    attacker: CombatUnit,
    target: CombatUnit,
    rawDmg: number,
    isSkill: boolean
  ) => {
    if (!target.alive) return;
    if (!isSkill && Math.random() < target.dodgeChance) {
      floats.push({
        id: nextUid('fl'),
        row: target.row,
        col: target.col,
        text: 'MISS',
        color: '#94a3b8',
        kind: 'damage',
        createdAt: now,
      });
      return;
    }

    const isCrit = Math.random() < attacker.critChance;
    const mitigation = 100 / (100 + target.def);
    let dmg = Math.max(8, Math.round(rawDmg * mitigation * (isCrit ? 1.55 : 1)));

    attacker.damageDealt += dmg;

    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, dmg);
      target.shield -= absorbed;
      dmg -= absorbed;
    }

    target.hp = Math.max(0, target.hp - dmg);
    target.mana = Math.min(target.maxMana, target.mana + 6);
    target.lastAction = 'hit';
    target.lastActionTick = tickCount;
    if (target.hp > 0 && target.animState !== 'attack') {
      target.animState = 'hit';
      target.animTimer = 0.25;
    }

    if (attacker.lifesteal > 0 && dmg > 0) {
      const heal = Math.round(dmg * attacker.lifesteal);
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
    }

    floats.push({
      id: nextUid('fl'),
      row: target.row,
      col: target.col,
      text: isCrit ? `${dmg}!` : `${dmg}`,
      color: isSkill ? '#facc15' : isCrit ? '#fb7185' : '#f8fafc',
      kind: isSkill ? 'skill' : isCrit ? 'crit' : 'damage',
      createdAt: now,
    });

    if (target.hp <= 0) {
      target.alive = false;
      target.animState = 'faint';
      target.deathTimer = 0.9;
      target.lungeDx = 0;
      target.lungeDy = 0;
    }
  };

  for (const unit of units) {
    if (!unit.alive) {
      if (unit.deathTimer > 0) {
        unit.deathTimer = Math.max(0, unit.deathTimer - dt);
      }
      continue;
    }

    // 애니메이션 타이머 및 돌진 복귀
    if (unit.animTimer > 0) {
      unit.animTimer = Math.max(0, unit.animTimer - dt);
      if (unit.animTimer === 0) {
        unit.animState = 'idle';
        unit.lungeDx = 0;
        unit.lungeDy = 0;
      }
    }

    // 프론티어 시너지: HP 50% 이하 각성!
    if (
      unit.team === 'player' &&
      playerFrontierActive &&
      !unit.frontierAwakened &&
      DIGIMONS[unit.defId]?.origins.includes('frontier') &&
      unit.hp <= unit.maxHp * 0.5
    ) {
      unit.frontierAwakened = true;
      unit.lifesteal += 0.35;
      unit.attackSpeed = Number((unit.attackSpeed * 1.45).toFixed(2));
      unit.shield += Math.round(unit.maxHp * 0.25);
      floats.push({
        id: nextUid('fl'),
        row: unit.row,
        col: unit.col,
        text: '스피릿 각성!',
        color: '#38bdf8',
        kind: 'shield',
        createdAt: now,
      });
    }

    if (unit.stunTimer > 0) {
      unit.stunTimer = Math.max(0, unit.stunTimer - dt);
      continue;
    }

    unit.attackCooldown -= dt;
    if (unit.attackCooldown > 0) continue;

    const enemies = units.filter((o) => o.alive && o.team !== unit.team);
    if (enemies.length === 0) break;

    // 가장 가까운 적 찾기
    enemies.sort(
      (a, b) =>
        hexDistance(unit.row, unit.col, a.row, a.col) -
        hexDistance(unit.row, unit.col, b.row, b.col)
    );
    const target = enemies[0];
    const dist = hexDistance(unit.row, unit.col, target.row, target.col);

    if (dist > unit.range) {
      // 가장 가까워지는 빈 인접 칸으로 이동
      const occupied = new Set(units.filter((o) => o.alive).map((o) => `${o.row},${o.col}`));
      const neighbors = getHexNeighbors(unit.row, unit.col).filter(
        ([r, c]) => !occupied.has(`${r},${c}`)
      );
      if (neighbors.length > 0) {
        neighbors.sort(
          (a, b) =>
            hexDistance(a[0], a[1], target.row, target.col) -
            hexDistance(b[0], b[1], target.row, target.col)
        );
        const [nr, nc] = neighbors[0];
        if (hexDistance(nr, nc, target.row, target.col) < dist) {
          unit.row = nr;
          unit.col = nc;
          unit.animState = 'walking';
          unit.animTimer = 0.36;
          unit.lungeDx = 0;
          unit.lungeDy = 0;
        }
      }
      unit.attackCooldown = 0.38;
      continue;
    }

    const def = DIGIMONS[unit.defId];
    const stage = def.stages[unit.star - 1];

    // 필살기 발동 체크!
    if (unit.mana >= unit.maxMana) {
      unit.mana = 0;
      unit.lastAction = 'skill';
      unit.lastActionTick = tickCount;
      unit.animState = 'attack';
      unit.animTimer = 0.5;
      const dirX = Math.sign(target.col - unit.col);
      const dirY = Math.sign(target.row - unit.row);
      unit.lungeDx = dirX * 14;
      unit.lungeDy = dirY * 14;
      unit.attackCooldown = Math.max(0.45, 1 / unit.attackSpeed);

      const baseSkillDmg = unit.atk * stage.skillPower * unit.skillPowerMult;
      const sig = getSignatureSkillVfx(unit.defId);
      sfx.playSkill(sig.sfxKind);

      floats.push({
        id: nextUid('sk'),
        row: unit.row,
        col: unit.col,
        text: `★ ${stage.skillName}`,
        color: stage.accentColor,
        kind: 'skill',
        createdAt: now,
      });

      if (stage.skillType === 'dual_aoe') {
        const targets = enemies.slice(0, 4);
        beams.push({
          id: nextUid('bm'),
          vfx: sig.vfx,
          fromRow: unit.row,
          fromCol: unit.col,
          toRow: target.row,
          toCol: target.col,
          targets: targets.map((t) => ({ row: t.row, col: t.col })),
          color: stage.colorPrimary,
          accentColor: stage.accentColor,
          isSkill: true,
          createdAt: now,
        });
        targets.forEach((t) => {
          applyDamage(unit, t, baseSkillDmg * 0.62, true);
          applyDamage(unit, t, baseSkillDmg * 0.55, true);
        });
      } else if (stage.skillType === 'aoe') {
        const areaTargets = enemies.filter(
          (e) => hexDistance(target.row, target.col, e.row, e.col) <= 2
        );
        beams.push({
          id: nextUid('bm'),
          vfx: sig.vfx,
          fromRow: unit.row,
          fromCol: unit.col,
          toRow: target.row,
          toCol: target.col,
          targets: areaTargets.map((t) => ({ row: t.row, col: t.col })),
          color: stage.colorPrimary,
          accentColor: stage.accentColor,
          isSkill: true,
          createdAt: now,
        });
        areaTargets.forEach((t) => {
          applyDamage(unit, t, baseSkillDmg * (t.uid === target.uid ? 1 : 0.72), true);
        });
      } else if (stage.skillType === 'line') {
        const lineTargets = enemies.slice(0, 3);
        beams.push({
          id: nextUid('bm'),
          vfx: sig.vfx,
          fromRow: unit.row,
          fromCol: unit.col,
          toRow: target.row,
          toCol: target.col,
          targets: lineTargets.map((t) => ({ row: t.row, col: t.col })),
          color: stage.colorPrimary,
          accentColor: stage.accentColor,
          isSkill: true,
          createdAt: now,
        });
        lineTargets.forEach((t) => {
          applyDamage(unit, t, baseSkillDmg * 0.85, true);
        });
      } else if (stage.skillType === 'heal_aoe') {
        const allies = units
          .filter((a) => a.alive && a.team === unit.team)
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)
          .slice(0, 3);
        const hitEnemies = enemies.slice(0, 2);
        beams.push({
          id: nextUid('bm'),
          vfx: sig.vfx,
          fromRow: unit.row,
          fromCol: unit.col,
          toRow: target.row,
          toCol: target.col,
          targets: hitEnemies.map((t) => ({ row: t.row, col: t.col })),
          allies: allies.map((a) => ({ row: a.row, col: a.col })),
          color: stage.colorPrimary,
          accentColor: stage.accentColor,
          isSkill: true,
          createdAt: now,
        });
        allies.forEach((a) => {
          const healAmt = Math.round(unit.atk * 2.1 * unit.skillPowerMult);
          a.hp = Math.min(a.maxHp, a.hp + healAmt);
          floats.push({
            id: nextUid('hl'),
            row: a.row,
            col: a.col,
            text: `+${healAmt}`,
            color: '#4ade80',
            kind: 'heal',
            createdAt: now,
          });
        });
        hitEnemies.forEach((t) => {
          applyDamage(unit, t, baseSkillDmg * 0.8, true);
        });
      } else if (stage.skillType === 'buff_shield') {
        const allies = units.filter((a) => a.alive && a.team === unit.team).slice(0, 4);
        beams.push({
          id: nextUid('bm'),
          vfx: sig.vfx,
          fromRow: unit.row,
          fromCol: unit.col,
          toRow: target.row,
          toCol: target.col,
          targets: [{ row: target.row, col: target.col }],
          allies: allies.map((a) => ({ row: a.row, col: a.col })),
          color: stage.colorPrimary,
          accentColor: stage.accentColor,
          isSkill: true,
          createdAt: now,
        });
        allies.forEach((a) => {
          const sh = Math.round(unit.atk * 2.4 * unit.skillPowerMult);
          a.shield += sh;
          floats.push({
            id: nextUid('sh'),
            row: a.row,
            col: a.col,
            text: `+🛡️${sh}`,
            color: '#38bdf8',
            kind: 'shield',
            createdAt: now,
          });
        });
        applyDamage(unit, target, baseSkillDmg * 0.75, true);
      } else if (stage.skillType === 'stun') {
        beams.push({
          id: nextUid('bm'),
          vfx: sig.vfx,
          fromRow: unit.row,
          fromCol: unit.col,
          toRow: target.row,
          toCol: target.col,
          targets: [{ row: target.row, col: target.col }],
          color: stage.colorPrimary,
          accentColor: '#fde047',
          isSkill: true,
          createdAt: now,
        });
        applyDamage(unit, target, baseSkillDmg, true);
        target.stunTimer = Math.max(target.stunTimer, 1.4);
      } else {
        beams.push({
          id: nextUid('bm'),
          vfx: sig.vfx,
          fromRow: unit.row,
          fromCol: unit.col,
          toRow: target.row,
          toCol: target.col,
          targets: [{ row: target.row, col: target.col }],
          color: stage.colorPrimary,
          accentColor: stage.accentColor,
          isSkill: true,
          createdAt: now,
        });
        applyDamage(unit, target, baseSkillDmg * 1.15, true);
      }
    } else {
      // 기본 공격 (근접: 적 방향으로 실제 돌진, 원거리: 발사 반동)
      unit.lastAction = 'attack';
      unit.lastActionTick = tickCount;
      unit.animState = 'attack';
      unit.animTimer = 0.35;
      const isRanged = unit.range >= 2;
      const dirX = Math.sign(target.col - unit.col);
      const dirY = Math.sign(target.row - unit.row);
      unit.lungeDx = isRanged ? -dirX * 6 : dirX * 22;
      unit.lungeDy = isRanged ? -dirY * 6 : dirY * 22;
      unit.attackCooldown = 1 / unit.attackSpeed;
      unit.mana = Math.min(unit.maxMana, unit.mana + 12 + unit.manaOnHitBonus);

      sfx.playBasicAttack(isRanged);

      beams.push({
        id: nextUid('bm'),
        vfx: isRanged ? 'basic_ranged' : 'basic_melee',
        fromRow: unit.row,
        fromCol: unit.col,
        toRow: target.row,
        toCol: target.col,
        color: stage.colorPrimary,
        accentColor: stage.accentColor,
        isSkill: false,
        createdAt: now,
      });
      applyDamage(unit, target, unit.atk, false);
    }
  }

  const playerAlive = units.some((u) => u.alive && u.team === 'player');
  const enemyAlive = units.some((u) => u.alive && u.team === 'enemy');
  let winner: 'player' | 'enemy' | null = null;
  if (!enemyAlive) winner = 'player';
  else if (!playerAlive) winner = 'enemy';

  return { units, floats, beams, winner };
}
