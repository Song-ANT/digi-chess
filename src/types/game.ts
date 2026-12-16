export type OriginTrait =
  | 'adventure'
  | 'zeroTwo'
  | 'tamers'
  | 'frontier'
  | 'savers'
  | 'movie';

export type ClassTrait =
  | 'vaccine'
  | 'virus'
  | 'data'
  | 'dragon'
  | 'angel'
  | 'beast'
  | 'warrior'
  | 'sniper'
  | 'mage'
  | 'transcendent';

export type TraitId = OriginTrait | ClassTrait;

export type ArchetypeIcon =
  | 'dragon'
  | 'wolf'
  | 'angel'
  | 'insect'
  | 'fox'
  | 'gunner'
  | 'bird'
  | 'demon'
  | 'knight'
  | 'omnimon';

export interface EvolutionStage {
  name: string;
  title: string;
  skillName: string;
  skillDesc: string;
  skillType: 'aoe' | 'single' | 'heal_aoe' | 'buff_shield' | 'line' | 'dual_aoe' | 'stun';
  skillPower: number; // multiplier or base damage
  colorPrimary: string;
  colorSecondary: string;
  accentColor: string;
}

export interface DigimonDef {
  id: string;
  cost: 1 | 2 | 3 | 4 | 5 | 6; // 6 = Jogress special
  origins: OriginTrait[];
  classes: ClassTrait[];
  icon: ArchetypeIcon;
  range: number; // hex range (1 = melee, 2-4 = ranged)
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  attackSpeed: number; // attacks per second
  maxMana: number;
  startMana: number;
  slots: 1 | 2; // Omnimon takes 2 slots!
  shopAvailable: boolean;
  stages: [EvolutionStage, EvolutionStage, EvolutionStage]; // 1*, 2*, 3*
}

export interface CrestItemDef {
  id: string;
  name: string;
  color: string;
  icon: string;
  desc: string;
  bonuses: {
    atkPct?: number;
    asPct?: number;
    hpFlat?: number;
    defFlat?: number;
    startMana?: number;
    lifesteal?: number;
    skillPct?: number;
  };
}

export interface UnitInstance {
  uid: string;
  defId: string;
  star: 1 | 2 | 3;
  items: string[]; // CrestItemDef ids (max 3)
  location: 'bench' | 'board';
  benchIndex?: number; // 0..7
  row?: number; // 0..5 (player 3..5, enemy 0..2)
  col?: number; // 0..6
}

export interface CombatUnit {
  uid: string;
  defId: string;
  star: 1 | 2 | 3;
  team: 'player' | 'enemy';
  row: number;
  col: number;
  hp: number;
  maxHp: number;
  shield: number;
  mana: number;
  maxMana: number;
  atk: number;
  def: number;
  attackSpeed: number;
  range: number;
  critChance: number;
  lifesteal: number;
  skillPowerMult: number;
  dodgeChance: number;
  manaOnHitBonus: number;
  attackCooldown: number;
  stunTimer: number;
  alive: boolean;
  damageDealt: number;
  items: string[];
  slots: 1 | 2;
  lastAction?: 'attack' | 'skill' | 'hit' | 'heal' | 'walk';
  lastActionTick?: number;
  animState: 'idle' | 'walking' | 'attack' | 'hit' | 'faint';
  animTimer: number;
  deathTimer: number;
  lungeDx: number;
  lungeDy: number;
  frontierAwakened?: boolean;
}

export interface FloatingEffect {
  id: string;
  row: number;
  col: number;
  text: string;
  color: string;
  kind: 'damage' | 'crit' | 'heal' | 'skill' | 'shield';
  createdAt: number;
}

export type VfxKind =
  | 'basic_melee'
  | 'basic_ranged'
  | 'terra_force'
  | 'cocytus_breath'
  | 'omnimon_dual'
  | 'seven_heavens'
  | 'positron_laser'
  | 'royal_saber'
  | 'barrage'
  | 'lightning'
  | 'mandala'
  | 'catastrophe'
  | 'cross_slash';

export interface BeamEffect {
  id: string;
  vfx: VfxKind;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  targets?: Array<{ row: number; col: number }>;
  allies?: Array<{ row: number; col: number }>;
  color: string;
  accentColor: string;
  isSkill: boolean;
  createdAt: number;
}

export interface ActiveSynergy {
  traitId: TraitId;
  name: string;
  category: 'origin' | 'class';
  count: number;
  activeTier: number; // 0 if inactive, 1..n
  thresholds: number[];
  description: string;
  color: string;
}

export interface StageWaveDef {
  stage: number; // 1..15
  label: string; // e.g. "1-1"
  title: string;
  isPvE: boolean;
  isBoss: boolean;
  rewardCrest?: boolean;
  enemies: Array<{
    defId: string;
    star: 1 | 2 | 3;
    row: number;
    col: number;
  }>;
}

export interface EvolutionEvent {
  id: string;
  fromName: string;
  toName: string;
  toStar: 2 | 3;
  defId: string;
  isJogress?: boolean;
}
