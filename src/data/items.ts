import { CrestItemDef } from '../types/game';

export const CREST_ITEMS: Record<string, CrestItemDef> = {
  courage: {
    id: 'courage',
    name: '용기의 문장',
    color: '#f97316',
    icon: '☀️',
    desc: '공격력 +35%, 스킬 위력 +15%',
    bonuses: { atkPct: 0.35, skillPct: 0.15 },
  },
  friendship: {
    id: 'friendship',
    name: '우정의 문장',
    color: '#38bdf8',
    icon: '💠',
    desc: '공격 속도 +35%, 공격력 +10%',
    bonuses: { asPct: 0.35, atkPct: 0.1 },
  },
  hope: {
    id: 'hope',
    name: '희망의 문장',
    color: '#facc15',
    icon: '✨',
    desc: '시작 마나 +40, 스킬 위력 +20%',
    bonuses: { startMana: 40, skillPct: 0.2 },
  },
  light: {
    id: 'light',
    name: '빛의 문장',
    color: '#f472b6',
    icon: '🌟',
    desc: '피해 흡혈 +25%, 최대 HP +250',
    bonuses: { lifesteal: 0.25, hpFlat: 250 },
  },
  reliability: {
    id: 'reliability',
    name: '성실의 문장',
    color: '#64748b',
    icon: '🛡️',
    desc: '최대 HP +450, 방어력 +35',
    bonuses: { hpFlat: 450, defFlat: 35 },
  },
  miracle: {
    id: 'miracle',
    name: '기적의 디지멘탈',
    color: '#eab308',
    icon: '👑',
    desc: '공격력 +22%, 공속 +22%, HP +300, 스킬 +22%',
    bonuses: { atkPct: 0.22, asPct: 0.22, hpFlat: 300, skillPct: 0.22 },
  },
};

export const CREST_LIST = Object.values(CREST_ITEMS);
