import { TraitId } from '../types/game';

export interface TraitDef {
  id: TraitId;
  name: string;
  category: 'origin' | 'class';
  thresholds: number[];
  color: string;
  description: string;
  tierDesc: string[];
}

export const TRAITS: Record<TraitId, TraitDef> = {
  // === 작품/계열 (Origin) ===
  adventure: {
    id: 'adventure',
    name: '어드벤처',
    category: 'origin',
    thresholds: [2, 4, 5],
    color: '#f97316',
    description: '선택받은 아이들의 유대: 전투 시작 시 마나 & 공격력 증가',
    tierDesc: ['시작 마나 +15, ATK +12%', '시작 마나 +30, ATK +25%', '시작 마나 +45, ATK +42%'],
  },
  zeroTwo: {
    id: 'zeroTwo',
    name: '파워디지몬',
    category: 'origin',
    thresholds: [2, 4],
    color: '#3b82f6',
    description: '조그레스 공명: 공격 속도 & 스킬 위력 증가',
    tierDesc: ['공속 +18%, 스킬 +15%', '공속 +38%, 스킬 +35%'],
  },
  tamers: {
    id: 'tamers',
    name: '테이머즈',
    category: 'origin',
    thresholds: [2, 4],
    color: '#ef4444',
    description: '카드 슬래시: 치명타 확률 & 최대 체력 대폭 증가',
    tierDesc: ['치명타 +20%, HP +15%', '치명타 +40%, HP +35%'],
  },
  frontier: {
    id: 'frontier',
    name: '프론티어',
    category: 'origin',
    thresholds: [2],
    color: '#06b6d4',
    description: '스피릿 에볼루션: 체력 50% 이하 시 각성 (흡혈 +35%, 공속 +45%)',
    tierDesc: ['HP 50% 이하 시 스피릿 각성 발동!'],
  },
  savers: {
    id: 'savers',
    name: '세이버즈',
    category: 'origin',
    thresholds: [2],
    color: '#f59e0b',
    description: '디지소울 차지: 공격 시 추가 마나 획득 +8 & ATK +20%',
    tierDesc: ['공격 시 마나 +8, ATK +20%'],
  },
  movie: {
    id: 'movie',
    name: '극장판',
    category: 'origin',
    thresholds: [1, 2],
    color: '#ec4899',
    description: '초월적 존재: 단독으로도 강하며 2체 이상 시 아군 전체 피해량 증가',
    tierDesc: ['극장판 유닛 HP +20%, ATK +20%', '아군 전체 ATK +22% & 스킬 +22%'],
  },

  // === 속성/역할 (Class) ===
  vaccine: {
    id: 'vaccine',
    name: '백신',
    category: 'class',
    thresholds: [2, 4, 6],
    color: '#38bdf8',
    description: '전투 시작 시 최대 체력 비례 보호막 생성',
    tierDesc: ['보호막 18%', '보호막 32%', '보호막 50%'],
  },
  virus: {
    id: 'virus',
    name: '바이러스',
    category: 'class',
    thresholds: [2, 4],
    color: '#a855f7',
    description: '치명타 확률 및 공격력 강화',
    tierDesc: ['치명타 +18%, ATK +15%', '치명타 +35%, ATK +35%'],
  },
  data: {
    id: 'data',
    name: '데이터',
    category: 'class',
    thresholds: [2, 4],
    color: '#22c55e',
    description: '공격 속도 및 회피율 증가',
    tierDesc: ['공속 +20%, 회피 10%', '공속 +42%, 회피 22%'],
  },
  dragon: {
    id: 'dragon',
    name: '용족',
    category: 'class',
    thresholds: [2, 4, 6],
    color: '#fb923c',
    description: '필살기(스킬) 피해량 대폭 증폭',
    tierDesc: ['스킬 위력 +22%', '스킬 위력 +48%', '스킬 위력 +85%'],
  },
  angel: {
    id: 'angel',
    name: '천사',
    category: 'class',
    thresholds: [2],
    color: '#f472b6',
    description: '아군 전체 시작 마나 +20 & 체력 회복량 강화',
    tierDesc: ['아군 전체 시작 마나 +20, 스킬 +25%'],
  },
  beast: {
    id: 'beast',
    name: '수인',
    category: 'class',
    thresholds: [2, 4],
    color: '#60a5fa',
    description: '피해 흡혈 및 공격 속도 증가',
    tierDesc: ['흡혈 +15%, 공속 +15%', '흡혈 +30%, 공속 +30%'],
  },
  warrior: {
    id: 'warrior',
    name: '전사',
    category: 'class',
    thresholds: [2, 3],
    color: '#94a3b8',
    description: '방어력 및 최대 체력 증가',
    tierDesc: ['방어력 +25, HP +180', '방어력 +55, HP +420'],
  },
  sniper: {
    id: 'sniper',
    name: '저격',
    category: 'class',
    thresholds: [2],
    color: '#34d399',
    description: '원거리 공격력 +30% 및 치명타 +15%',
    tierDesc: ['ATK +30%, 치명타 +15%'],
  },
  mage: {
    id: 'mage',
    name: '마법',
    category: 'class',
    thresholds: [1],
    color: '#c084fc',
    description: '스킬 시전 시 마나 일부 환급',
    tierDesc: ['스킬 위력 +20%, 시작 마나 +15'],
  },
  transcendent: {
    id: 'transcendent',
    name: '초월',
    category: 'class',
    thresholds: [1, 2],
    color: '#facc15',
    description: '압도적인 기본 능력치와 보스급 위상',
    tierDesc: ['모든 피해량 +15%', '아군 전체 공속 +25%, 스킬 +25%'],
  },
};
