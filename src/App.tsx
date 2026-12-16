import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Coins, Heart, Play, FastForward, RotateCcw, Shield, Swords, Trophy, Sparkles } from 'lucide-react';
import { DIGIMONS, LEVEL_XP_REQUIRED } from './data/digimons';
import { CREST_ITEMS, CREST_LIST } from './data/items';
import { STAGE_WAVES } from './data/stages';
import { TRAITS } from './data/synergies';
import { initCombatState, stepCombat } from './engine/combatEngine';
import {
  canJogressOmnimon,
  getSellValue,
  getUsedBoardSlots,
  nextUid,
  performJogressOmnimon,
  resolveAutoEvolution,
  rollShop,
} from './engine/shopLogic';
import { calculateSynergies, getTraitTier } from './engine/synergyCalc';
import { BeamEffect, CombatUnit, EvolutionEvent, FloatingEffect, UnitInstance } from './types/game';
import { DigimonSprite } from './components/DigimonSprite';
import { EvolutionOverlay } from './components/EvolutionOverlay';
import { HexBoard } from './components/HexBoard';
import { ShopAndBench } from './components/ShopAndBench';
import { SynergySidebar } from './components/SynergySidebar';

function createInitialUnits(): UnitInstance[] {
  return [
    {
      uid: nextUid('init'),
      defId: 'agumon',
      star: 1,
      items: [],
      location: 'board',
      row: 4,
      col: 3,
    },
  ];
}

export default function App() {
  const [phase, setPhase] = useState<'prep' | 'combat' | 'victory' | 'defeat'>('prep');
  const [stageIdx, setStageIdx] = useState(0); // 0..STAGE_WAVES.length-1
  const [playerHp, setPlayerHp] = useState(100);
  const [gold, setGold] = useState(10);
  const [level, setLevel] = useState(3);
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(0); // >0 win streak, <0 lose streak
  const [units, setUnits] = useState<UnitInstance[]>(createInitialUnits);
  const [shop, setShop] = useState<Array<string | null>>(() => rollShop(3));
  const [shopLocked, setShopLocked] = useState(false);
  const [crestInventory, setCrestInventory] = useState<string[]>(['courage']);
  const [selectedUnitUid, setSelectedUnitUid] = useState<string | null>(null);
  const [selectedCrestIdx, setSelectedCrestIdx] = useState<number | null>(null);
  const [hoverInfo, setHoverInfo] = useState<{ defId: string; star: 1 | 2 | 3 } | null>(null);

  // 전투 상태
  const [combatUnits, setCombatUnits] = useState<CombatUnit[]>([]);
  const [floats, setFloats] = useState<FloatingEffect[]>([]);
  const [beams, setBeams] = useState<BeamEffect[]>([]);
  const [speedMult, setSpeedMult] = useState<1 | 2>(1);
  const [battleBanner, setBattleBanner] = useState<string | null>(null);
  const [evoEvent, setEvoEvent] = useState<EvolutionEvent | null>(null);

  const combatRef = useRef<CombatUnit[]>([]);
  const tickRef = useRef(0);
  const elapsedRef = useRef(0);

  const currentWave = STAGE_WAVES[Math.min(stageIdx, STAGE_WAVES.length - 1)];
  const boardUnits = useMemo(() => units.filter((u) => u.location === 'board'), [units]);
  const benchUnits = useMemo(() => units.filter((u) => u.location === 'bench'), [units]);
  const usedSlots = useMemo(() => getUsedBoardSlots(units), [units]);
  const synergies = useMemo(() => calculateSynergies(boardUnits), [boardUnits]);
  const jogressReady = useMemo(() => canJogressOmnimon(units), [units]);

  // 조그레스 진행도 표시
  const hasWarGreymon = useMemo(() => units.some((u) => u.defId === 'agumon' && u.star === 3), [units]);
  const hasMetalGarurumon = useMemo(() => units.some((u) => u.defId === 'gabumon' && u.star === 3), [units]);

  const showEvolutionToast = (ev: EvolutionEvent) => {
    setEvoEvent(ev);
    window.setTimeout(() => {
      setEvoEvent((cur) => (cur?.id === ev.id ? null : cur));
    }, 1800);
  };

  const resetGame = () => {
    setPhase('prep');
    setStageIdx(0);
    setPlayerHp(100);
    setGold(10);
    setLevel(3);
    setXp(0);
    setStreak(0);
    setUnits(createInitialUnits());
    setShop(rollShop(3));
    setShopLocked(false);
    setCrestInventory(['courage']);
    setSelectedUnitUid(null);
    setSelectedCrestIdx(null);
    setCombatUnits([]);
    setFloats([]);
    setBeams([]);
    setBattleBanner(null);
    setEvoEvent(null);
  };

  // 상점 구매 + 자동 진화 체크
  const handleBuyShop = (idx: number) => {
    const defId = shop[idx];
    if (!defId) return;
    const def = DIGIMONS[defId];
    if (gold < def.cost) return;

    // 빈 벤치 확인 (단, 구매 즉시 3마리 합성이 가능하면 벤치 꽉 차도 허용)
    const owned1 = units.filter((u) => u.defId === defId && u.star === 1).length;
    const usedBench = new Set(benchUnits.map((u) => u.benchIndex));
    let freeBench = -1;
    for (let i = 0; i < 8; i++) {
      if (!usedBench.has(i)) {
        freeBench = i;
        break;
      }
    }
    if (freeBench === -1 && owned1 < 2) {
      setBattleBanner('대기석이 가득 찼습니다! 기물을 판매하거나 필드에 배치하세요.');
      window.setTimeout(() => setBattleBanner(null), 1600);
      return;
    }

    const newUnit: UnitInstance = {
      uid: nextUid('u'),
      defId,
      star: 1,
      items: [],
      location: 'bench',
      benchIndex: freeBench === -1 ? 0 : freeBench,
    };

    const { units: evolved, events } = resolveAutoEvolution([...units, newUnit]);
    setUnits(evolved);
    setGold((g) => g - def.cost);
    setShop((prev) => prev.map((id, i) => (i === idx ? null : id)));

    if (events.length > 0) {
      showEvolutionToast(events[events.length - 1]);
    }
  };

  const handleReroll = () => {
    if (gold < 2) return;
    setGold((g) => g - 2);
    setShop(rollShop(level));
  };

  const handleBuyXp = () => {
    if (gold < 4 || level >= 8) return;
    setGold((g) => g - 4);
    let nextXp = xp + 4;
    let nextLvl = level;
    while (nextLvl < 8 && nextXp >= LEVEL_XP_REQUIRED[nextLvl]) {
      nextXp -= LEVEL_XP_REQUIRED[nextLvl];
      nextLvl += 1;
    }
    setLevel(nextLvl);
    setXp(nextLvl >= 8 ? 0 : nextXp);
  };

  // 기물 클릭 (문장 장착 or 선택/스왑)
  const handleUnitClick = (clicked: UnitInstance) => {
    if (phase !== 'prep') return;

    // 문장 장착 모드
    if (selectedCrestIdx !== null) {
      if (clicked.items.length >= 3) {
        setBattleBanner('문장은 기물당 최대 3개까지 장착 가능합니다.');
        window.setTimeout(() => setBattleBanner(null), 1500);
        return;
      }
      const crestId = crestInventory[selectedCrestIdx];
      setUnits((prev) =>
        prev.map((u) => (u.uid === clicked.uid ? { ...u, items: [...u.items, crestId] } : u))
      );
      setCrestInventory((prev) => prev.filter((_, i) => i !== selectedCrestIdx));
      setSelectedCrestIdx(null);
      return;
    }

    if (selectedUnitUid === clicked.uid) {
      setSelectedUnitUid(null);
      return;
    }

    if (!selectedUnitUid) {
      setSelectedUnitUid(clicked.uid);
      return;
    }

    // 두 기물 위치 스왑
    const first = units.find((u) => u.uid === selectedUnitUid);
    if (!first) {
      setSelectedUnitUid(clicked.uid);
      return;
    }

    const firstSlots = DIGIMONS[first.defId].slots;
    const clickedSlots = DIGIMONS[clicked.defId].slots;
    if (first.location !== clicked.location) {
      const projected =
        usedSlots +
        (first.location === 'bench' ? firstSlots - clickedSlots : clickedSlots - firstSlots);
      if (projected > level) {
        setBattleBanner(`배치 슬롯이 부족합니다! (오메가몬은 2칸을 차지합니다)`);
        window.setTimeout(() => setBattleBanner(null), 1800);
        setSelectedUnitUid(null);
        return;
      }
    }

    setUnits((prev) =>
      prev.map((u) => {
        if (u.uid === first.uid) {
          return {
            ...u,
            location: clicked.location,
            row: clicked.row,
            col: clicked.col,
            benchIndex: clicked.benchIndex,
          };
        }
        if (u.uid === clicked.uid) {
          return {
            ...u,
            location: first.location,
            row: first.row,
            col: first.col,
            benchIndex: first.benchIndex,
          };
        }
        return u;
      })
    );
    setSelectedUnitUid(null);
  };

  // 빈 보드 칸 클릭 -> 선택 기물 배치
  const handleCellClick = (row: number, col: number) => {
    if (phase !== 'prep' || !selectedUnitUid) return;
    const unit = units.find((u) => u.uid === selectedUnitUid);
    if (!unit) return;
    const unitSlots = DIGIMONS[unit.defId].slots;

    if (unit.location === 'bench' && usedSlots + unitSlots > level) {
      setBattleBanner(
        unitSlots === 2
          ? `오메가몬은 2칸을 차지합니다! (현재 ${usedSlots}/${level})`
          : `배치 한도(${level})에 도달했습니다! 레벨업하세요.`
      );
      window.setTimeout(() => setBattleBanner(null), 1800);
      return;
    }

    setUnits((prev) =>
      prev.map((u) =>
        u.uid === unit.uid
          ? { ...u, location: 'board', row, col, benchIndex: undefined }
          : u
      )
    );
    setSelectedUnitUid(null);
  };

  // 빈 벤치 클릭 -> 보드 기물 내리기
  const handleBenchClick = (benchIndex: number) => {
    if (phase !== 'prep' || !selectedUnitUid) return;
    setUnits((prev) =>
      prev.map((u) =>
        u.uid === selectedUnitUid
          ? { ...u, location: 'bench', benchIndex, row: undefined, col: undefined }
          : u
      )
    );
    setSelectedUnitUid(null);
  };

  const handleSellSelected = () => {
    if (!selectedUnitUid || phase !== 'prep') return;
    const unit = units.find((u) => u.uid === selectedUnitUid);
    if (!unit) return;
    const refund = getSellValue(unit);
    setGold((g) => g + refund);
    if (unit.items.length > 0) {
      setCrestInventory((prev) => [...prev, ...unit.items]);
    }
    setUnits((prev) => prev.filter((u) => u.uid !== selectedUnitUid));
    setSelectedUnitUid(null);
  };

  const handleJogress = () => {
    if (phase !== 'prep') return;
    const res = performJogressOmnimon(units, level);
    if (!res) return;
    setUnits(res.units);
    setSelectedUnitUid(null);
    showEvolutionToast(res.event);
  };

  // 전투 시작
  const startCombat = () => {
    if (phase !== 'prep') return;
    if (boardUnits.length === 0) {
      setBattleBanner('필드에 최소 1마리의 디지몬을 배치하세요!');
      window.setTimeout(() => setBattleBanner(null), 1600);
      return;
    }
    setSelectedUnitUid(null);
    setSelectedCrestIdx(null);
    const initial = initCombatState(boardUnits, currentWave);
    combatRef.current = initial;
    tickRef.current = 0;
    elapsedRef.current = 0;
    setCombatUnits(initial);
    setFloats([]);
    setBeams([]);
    setPhase('combat');
  };

  // 전투 루프
  useEffect(() => {
    if (phase !== 'combat') return;

    const frontierActive = getTraitTier(synergies, 'frontier') > 0;
    const tickMs = speedMult === 2 ? 50 : 100;
    const dt = 0.1;

    const timer = window.setInterval(() => {
      tickRef.current += 1;
      elapsedRef.current += dt;

      const res = stepCombat(combatRef.current, dt, tickRef.current, frontierActive);
      combatRef.current = res.units;
      setCombatUnits(res.units);

      const now = Date.now();
      setFloats((prev) => [...prev.filter((f) => now - f.createdAt < 850), ...res.floats]);
      setBeams((prev) => [...prev.filter((b) => now - b.createdAt < 260), ...res.beams]);

      // 45초 타임아웃 방지
      let finalWinner = res.winner;
      if (!finalWinner && elapsedRef.current >= 45) {
        const pHp = res.units.filter((u) => u.alive && u.team === 'player').reduce((s, u) => s + u.hp, 0);
        const eHp = res.units.filter((u) => u.alive && u.team === 'enemy').reduce((s, u) => s + u.hp, 0);
        finalWinner = pHp >= eHp ? 'player' : 'enemy';
      }

      if (finalWinner) {
        window.clearInterval(timer);

        const aliveEnemies = res.units.filter((u) => u.alive && u.team === 'enemy').length;
        const dmgTaken = finalWinner === 'enemy' ? 6 + aliveEnemies * 4 : 0;
        const nextHp = Math.max(0, playerHp - dmgTaken);

        setBattleBanner(
          finalWinner === 'player'
            ? `전투 승리! (${currentWave.label} 클리어)`
            : `전투 패배... HP -${dmgTaken}`
        );

        window.setTimeout(() => {
          setBattleBanner(null);
          setPlayerHp(nextHp);

          if (nextHp <= 0) {
            setPhase('defeat');
            return;
          }

          if (finalWinner === 'player' && stageIdx >= STAGE_WAVES.length - 1) {
            setPhase('victory');
            return;
          }

          // 라운드 정산: 기본 +5G + 이자(최대 +5G) + 연승/연패 보너스
          const interest = Math.min(5, Math.floor(gold / 10));
          const nextStreak =
            finalWinner === 'player'
              ? streak >= 0
                ? streak + 1
                : 1
              : streak <= 0
              ? streak - 1
              : -1;
          const absStreak = Math.abs(nextStreak);
          const streakBonus = absStreak >= 5 ? 3 : absStreak >= 3 ? 2 : absStreak >= 2 ? 1 : 0;
          const winBonus = finalWinner === 'player' ? 1 : 0;

          setStreak(nextStreak);
          setGold((g) => g + 5 + interest + streakBonus + winBonus);

          // 라운드당 자동 경험치 +2
          let nextXp = xp + 2;
          let nextLvl = level;
          while (nextLvl < 8 && nextXp >= LEVEL_XP_REQUIRED[nextLvl]) {
            nextXp -= LEVEL_XP_REQUIRED[nextLvl];
            nextLvl += 1;
          }
          setLevel(nextLvl);
          setXp(nextLvl >= 8 ? 0 : nextXp);

          // 문장 보상 드롭
          if (finalWinner === 'player' && currentWave.rewardCrest) {
            const pick = CREST_LIST[Math.floor(Math.random() * CREST_LIST.length)];
            setCrestInventory((prev) => [...prev, pick.id]);
          }

          const nextStage = finalWinner === 'player' ? stageIdx + 1 : stageIdx;
          setStageIdx(nextStage);
          if (!shopLocked) {
            setShop(rollShop(nextLvl));
          } else {
            setShopLocked(false);
          }
          setBeams([]);
          setFloats([]);
          setPhase('prep');
        }, 1200);
      }
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [phase, speedMult]);

  // 실시간 DPS 미터기 (플레이어 팀)
  const dpsList = useMemo(() => {
    return combatUnits
      .filter((u) => u.team === 'player')
      .sort((a, b) => b.damageDealt - a.damageDealt)
      .slice(0, 6);
  }, [combatUnits]);
  const maxDps = Math.max(1, dpsList[0]?.damageDealt ?? 1);

  const interestPreview = Math.min(5, Math.floor(gold / 10));

  return (
    <div className="h-screen w-screen flex flex-col bg-[#070b14] text-slate-100 overflow-hidden">
      {/* 상단 HUD */}
      <header className="h-14 bg-slate-950/90 border-b border-slate-800 px-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_10px_#38bdf8]" />
            <h1 className="text-base font-black tracking-wider bg-gradient-to-r from-cyan-300 via-sky-200 to-amber-300 bg-clip-text text-transparent">
              DIGI-CHESS
            </h1>
          </div>
          <div className="h-5 w-px bg-slate-800" />
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded bg-cyan-950/90 border border-cyan-500/40 font-mono font-bold text-cyan-300">
              {currentWave.label}
            </span>
            <span className="font-bold text-slate-200">{currentWave.title}</span>
            {currentWave.isBoss && (
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-rose-600 text-white">BOSS</span>
            )}
            {currentWave.rewardCrest && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                보상: 문장 드롭
              </span>
            )}
          </div>
        </div>

        {/* 중앙: HP / 배치 슬롯 / 골드 */}
        <div className="flex items-center gap-4 text-xs font-bold">
          <div className="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
            <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
            <span className="font-mono text-sm text-rose-200">{playerHp}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
            <Swords className="w-4 h-4 text-cyan-400" />
            <span className="font-mono text-sm text-cyan-200">
              {usedSlots} / {level}
            </span>
          </div>
          <div
            className="flex items-center gap-1.5 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800"
            title={`다음 라운드 이자: +${interestPreview}G (최대 +5G)`}
          >
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono text-sm text-amber-300">{gold}G</span>
            <span className="text-[10px] text-amber-400/80 font-mono">(+{interestPreview})</span>
          </div>
          {streak !== 0 && (
            <span
              className={`text-[11px] px-2 py-1 rounded-md border ${
                streak > 0
                  ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-950/70 border-rose-500/40 text-rose-300'
              }`}
            >
              {streak > 0 ? `${streak}연승` : `${Math.abs(streak)}연패`}
            </span>
          )}
        </div>

        {/* 우측: 전투 시작 / 배속 / 리셋 */}
        <div className="flex items-center gap-2">
          {phase === 'prep' ? (
            <button
              onClick={startCombat}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-[0_0_18px_rgba(56,189,248,0.4)]"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              전투 시작!
            </button>
          ) : phase === 'combat' ? (
            <button
              onClick={() => setSpeedMult((s) => (s === 1 ? 2 : 1))}
              className={`px-3.5 py-2 rounded-xl border text-xs font-black flex items-center gap-1.5 ${
                speedMult === 2
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-slate-900 border-slate-700 text-slate-200'
              }`}
            >
              <FastForward className="w-4 h-4" />
              {speedMult}x 속도
            </button>
          ) : null}

          <button
            onClick={resetGame}
            title="새 게임 시작"
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-100"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 중단: 시너지(좌) + 육각 전장(중앙) + 인스펙터/문장/DPS(우) */}
      <main className="flex-1 flex min-h-0 relative">
        <SynergySidebar synergies={synergies} />

        <section className="flex-1 relative flex items-center justify-center bg-[radial-gradient(ellipse_at_center,rgba(14,116,144,0.12),transparent_70%)]">
          <HexBoard
            phase={phase}
            playerBoardUnits={boardUnits}
            combatUnits={combatUnits}
            nextWave={currentWave}
            selectedUnitUid={selectedUnitUid}
            selectedCrestIdx={selectedCrestIdx}
            floats={floats}
            beams={beams}
            onCellClick={handleCellClick}
            onUnitClick={handleUnitClick}
            onHoverUnit={(defId, star) => setHoverInfo(defId ? { defId, star: star ?? 1 } : null)}
          />

          {/* 알림 배너 */}
          {battleBanner && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 px-5 py-2 rounded-xl bg-slate-950/95 border border-cyan-400/70 text-cyan-200 font-extrabold text-sm shadow-xl">
              {battleBanner}
            </div>
          )}

          {/* 조작 힌트 */}
          {phase === 'prep' && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[11px] text-slate-400 bg-slate-950/75 px-3 py-1 rounded-full border border-slate-800">
              {selectedCrestIdx !== null
                ? '✨ 문장을 장착할 디지몬을 클릭하세요!'
                : selectedUnitUid
                ? '이동할 아군 진영(하단 3줄) 육각 칸 또는 대기석을 클릭하세요'
                : '기물 클릭 후 배치 · 동일 기물 3마리 자동 진화 · 워그레이몬 3★ + 메탈가루루몬 3★ = 오메가몬!'}
            </div>
          )}
        </section>

        {/* 우측 패널: 조그레스 가이드 + 문장 인벤토리 + DPS / 호버 정보 */}
        <aside className="w-60 bg-slate-950/80 border-l border-slate-800/80 p-3 flex flex-col gap-3 overflow-y-auto custom-scroll">
          {/* ★ 오메가몬 조그레스 트래커 */}
          <div className="rounded-xl p-2.5 bg-gradient-to-br from-amber-950/40 via-slate-900/90 to-cyan-950/40 border border-amber-500/35">
            <div className="flex items-center gap-1.5 text-[11px] font-black text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              히든 조그레스: 오메가몬 (2칸)
            </div>
            <div className="mt-1.5 flex flex-col gap-1 text-[11px]">
              <div className="flex items-center justify-between">
                <span className={hasWarGreymon ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                  워그레이몬 (아구몬 3★)
                </span>
                <span>{hasWarGreymon ? '✅' : '⬜'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={hasMetalGarurumon ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
                  메탈가루루몬 (파피몬 3★)
                </span>
                <span>{hasMetalGarurumon ? '✅' : '⬜'}</span>
              </div>
            </div>
          </div>

          {/* 문장 인벤토리 */}
          <div className="rounded-xl p-2.5 bg-slate-900/80 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" />
                문장 인벤토리
              </span>
              <span className="text-[10px] text-slate-400">{crestInventory.length}개</span>
            </div>
            {crestInventory.length === 0 ? (
              <p className="text-[11px] text-slate-500">보스/PvE 승리 시 문장을 획득합니다.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {crestInventory.map((id, idx) => {
                  const item = CREST_ITEMS[id];
                  const active = selectedCrestIdx === idx;
                  return (
                    <button
                      key={`${id}-${idx}`}
                      onClick={() => {
                        setSelectedUnitUid(null);
                        setSelectedCrestIdx(active ? null : idx);
                      }}
                      title={`${item.name}: ${item.desc}`}
                      className={`px-2 py-1 rounded-lg border text-xs flex items-center gap-1 transition-all ${
                        active
                          ? 'bg-amber-500/30 border-amber-300 text-amber-100 scale-105'
                          : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-amber-400/60'
                      }`}
                    >
                      <span>{item.icon}</span>
                      <span className="text-[10px] font-bold">{item.name.replace('의 문장', '')}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 호버 디지몬 상세 정보 */}
          {hoverInfo && DIGIMONS[hoverInfo.defId] && (() => {
            const def = DIGIMONS[hoverInfo.defId];
            const st = def.stages[hoverInfo.star - 1];
            const mult = hoverInfo.star === 1 ? 1 : hoverInfo.star === 2 ? 1.85 : 3.25;
            return (
              <div className="rounded-xl p-2.5 bg-slate-900/95 border border-cyan-500/40">
                <div className="flex items-center gap-2">
                  <DigimonSprite defId={def.id} star={hoverInfo.star} size={42} />
                  <div>
                    <div className="text-xs font-black text-white">{st.name}</div>
                    <div className="text-[10px] text-cyan-300">{st.title}</div>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1 text-[10px] font-mono bg-slate-950/80 p-1.5 rounded">
                  <div>HP {Math.round(def.baseHp * mult)}</div>
                  <div>ATK {Math.round(def.baseAtk * mult)}</div>
                  <div>사거리 {def.range}</div>
                </div>
                <div className="mt-2 text-[11px]">
                  <span className="font-bold text-amber-300">★ {st.skillName}</span>
                  <p className="text-[10px] text-slate-300 mt-0.5 leading-snug">{st.skillDesc}</p>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {[...def.origins, ...def.classes].map((tr) => (
                    <span key={tr} className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                      {TRAITS[tr]?.name}
                    </span>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* 실시간 딜량 미터기 */}
          <div className="rounded-xl p-2.5 bg-slate-900/75 border border-slate-800 flex-1">
            <div className="text-xs font-bold text-slate-300 mb-2">전투 피해량 (DPS)</div>
            {dpsList.length === 0 ? (
              <p className="text-[11px] text-slate-500 break-keep">전투가 시작되면 실시간 딜량이 표시됩니다.</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {dpsList.map((u) => {
                  const st = DIGIMONS[u.defId].stages[u.star - 1];
                  const pct = Math.max(4, Math.round((u.damageDealt / maxDps) * 100));
                  return (
                    <div key={u.uid} className="text-[10px]">
                      <div className="flex justify-between text-slate-200 font-semibold">
                        <span className="truncate">{st.name}</span>
                        <span className="font-mono text-amber-300">{u.damageDealt}</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden mt-0.5">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-500 to-amber-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </main>

      {/* 하단: 대기석 + 상점 */}
      <ShopAndBench
        phase={phase}
        gold={gold}
        level={level}
        xp={xp}
        shop={shop}
        shopLocked={shopLocked}
        benchUnits={benchUnits}
        allUnits={units}
        selectedUnitUid={selectedUnitUid}
        canJogress={jogressReady}
        onBuyShop={handleBuyShop}
        onReroll={handleReroll}
        onBuyXp={handleBuyXp}
        onToggleLock={() => setShopLocked((l) => !l)}
        onBenchClick={handleBenchClick}
        onUnitClick={handleUnitClick}
        onSellSelected={handleSellSelected}
        onJogress={handleJogress}
        onHoverUnit={(defId, star) => setHoverInfo(defId ? { defId, star: star ?? 1 } : null)}
      />

      {/* 진화 연출 오버레이 */}
      <EvolutionOverlay event={evoEvent} />

      {/* 승리 / 패배 모달 */}
      {(phase === 'victory' || phase === 'defeat') && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center">
          <div className="w-96 rounded-2xl bg-slate-900 border-2 border-cyan-400/60 p-6 text-center shadow-2xl">
            <Trophy
              className={`w-12 h-12 mx-auto mb-3 ${
                phase === 'victory' ? 'text-amber-400' : 'text-rose-500'
              }`}
            />
            <h2 className="text-2xl font-black text-white">
              {phase === 'victory' ? '디지털 월드 수호 완료!' : '패배했습니다...'}
            </h2>
            <p className="text-xs text-slate-300 mt-2">
              {phase === 'victory'
                ? '모든 스테이지를 클리어했습니다! 새로운 시너지와 오메가몬 조그레스에도 도전해보세요.'
                : `도달 스테이지: ${currentWave.label} (${currentWave.title})`}
            </p>
            <button
              onClick={resetGame}
              className="mt-5 w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 font-black text-sm text-slate-950 hover:brightness-110"
            >
              새 게임 다시 시작
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
