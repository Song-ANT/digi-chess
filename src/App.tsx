import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Coins, Heart, Play, FastForward, RotateCcw, Shield, Swords, Trophy, Sparkles, Crown, Volume2, VolumeX, Layers, BarChart3, X } from 'lucide-react';
import { DIGIMONS, LEVEL_XP_REQUIRED } from './data/digimons';
import { CREST_ITEMS, CREST_LIST } from './data/items';
import { STAGE_WAVES } from './data/stages';
import { initCombatState, stepCombat } from './engine/combatEngine';
import { sfx } from './engine/sfx';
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
import { EvolutionOverlay } from './components/EvolutionOverlay';
import { HexBoard } from './components/HexBoard';
import { HoverTooltip, TooltipTarget } from './components/HoverTooltip';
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
  const [stageIdx, setStageIdx] = useState(0);
  const [stageResults, setStageResults] = useState<Record<number, 'win' | 'loss'>>({});
  const [playerHp, setPlayerHp] = useState(100);
  const [gold, setGold] = useState(10);
  const [level, setLevel] = useState(3);
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(0);
  const [units, setUnits] = useState<UnitInstance[]>(createInitialUnits);
  const [shop, setShop] = useState<Array<string | null>>(() => rollShop(3));
  const [shopLocked, setShopLocked] = useState(false);
  const [crestInventory, setCrestInventory] = useState<string[]>(['courage']);
  const [selectedUnitUid, setSelectedUnitUid] = useState<string | null>(null);
  const [selectedCrestIdx, setSelectedCrestIdx] = useState<number | null>(null);

  // TFT 스타일 통합 마우스 호버 툴팁 상태
  const [tooltipTarget, setTooltipTarget] = useState<TooltipTarget | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // 전투 상태
  const [combatUnits, setCombatUnits] = useState<CombatUnit[]>([]);
  const [floats, setFloats] = useState<FloatingEffect[]>([]);
  const [beams, setBeams] = useState<BeamEffect[]>([]);
  const [speedMult, setSpeedMult] = useState<1 | 2>(1);
  const [muted, setMuted] = useState(false);
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'synergy' | 'info'>('none');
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

  const hasWarGreymon = useMemo(() => units.some((u) => u.defId === 'agumon' && u.star === 3), [units]);
  const hasMetalGarurumon = useMemo(() => units.some((u) => u.defId === 'gabumon' && u.star === 3), [units]);

  const handleHover = (target: TooltipTarget | null, e?: React.MouseEvent) => {
    setTooltipTarget(target);
    if (e) {
      setTooltipPos({ x: e.clientX, y: e.clientY });
    }
  };

  const showEvolutionToast = (ev: EvolutionEvent) => {
    setEvoEvent(ev);
    window.setTimeout(() => {
      setEvoEvent((cur) => (cur?.id === ev.id ? null : cur));
    }, 1800);
  };

  const resetGame = () => {
    setPhase('prep');
    setStageIdx(0);
    setStageResults({});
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
    setTooltipTarget(null);
    setCombatUnits([]);
    setFloats([]);
    setBeams([]);
    setBattleBanner(null);
    setEvoEvent(null);
  };

  const handleBuyShop = (idx: number) => {
    const defId = shop[idx];
    if (!defId) return;
    const def = DIGIMONS[defId];
    if (gold < def.cost) return;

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
    setTooltipTarget(null);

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

  const moveOrSwapToBoard = (unitUid: string, row: number, col: number) => {
    const unit = units.find((u) => u.uid === unitUid);
    if (!unit) return;
    const targetUnit = boardUnits.find((u) => u.row === row && u.col === col);
    if (targetUnit && targetUnit.uid === unit.uid) return;

    const unitSlots = DIGIMONS[unit.defId].slots;
    if (targetUnit) {
      const targetSlots = DIGIMONS[targetUnit.defId].slots;
      if (unit.location === 'bench' && usedSlots + unitSlots - targetSlots > level) {
        setBattleBanner('배치 슬롯이 부족합니다! (오메가몬은 2칸 차지)');
        window.setTimeout(() => setBattleBanner(null), 1800);
        return;
      }
      setUnits((prev) =>
        prev.map((u) => {
          if (u.uid === unit.uid) {
            return { ...u, location: 'board', row, col, benchIndex: undefined };
          }
          if (u.uid === targetUnit.uid) {
            return {
              ...u,
              location: unit.location,
              row: unit.row,
              col: unit.col,
              benchIndex: unit.benchIndex,
            };
          }
          return u;
        })
      );
      return;
    }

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
        u.uid === unit.uid ? { ...u, location: 'board', row, col, benchIndex: undefined } : u
      )
    );
  };

  const moveOrSwapToBench = (unitUid: string, benchIndex: number) => {
    const unit = units.find((u) => u.uid === unitUid);
    if (!unit) return;
    const targetUnit = benchUnits.find((u) => u.benchIndex === benchIndex);
    if (targetUnit && targetUnit.uid === unit.uid) return;

    if (targetUnit) {
      const targetSlots = DIGIMONS[targetUnit.defId].slots;
      const unitSlots = DIGIMONS[unit.defId].slots;
      if (unit.location === 'board' && usedSlots - unitSlots + targetSlots > level) {
        setBattleBanner('배치 슬롯이 부족합니다! (오메가몬은 2칸 차지)');
        window.setTimeout(() => setBattleBanner(null), 1800);
        return;
      }
      setUnits((prev) =>
        prev.map((u) => {
          if (u.uid === unit.uid) {
            return { ...u, location: 'bench', benchIndex, row: undefined, col: undefined };
          }
          if (u.uid === targetUnit.uid) {
            return {
              ...u,
              location: unit.location,
              row: unit.row,
              col: unit.col,
              benchIndex: unit.benchIndex,
            };
          }
          return u;
        })
      );
      return;
    }

    setUnits((prev) =>
      prev.map((u) =>
        u.uid === unit.uid
          ? { ...u, location: 'bench', benchIndex, row: undefined, col: undefined }
          : u
      )
    );
  };

  const handleUnitClick = (clicked: UnitInstance) => {
    if (phase !== 'prep') return;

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

    if (clicked.location === 'board' && clicked.row !== undefined && clicked.col !== undefined) {
      moveOrSwapToBoard(selectedUnitUid, clicked.row, clicked.col);
    } else if (clicked.location === 'bench' && clicked.benchIndex !== undefined) {
      moveOrSwapToBench(selectedUnitUid, clicked.benchIndex);
    }
    setSelectedUnitUid(null);
  };

  const handleCellClick = (row: number, col: number) => {
    if (phase !== 'prep' || !selectedUnitUid) return;
    moveOrSwapToBoard(selectedUnitUid, row, col);
    setSelectedUnitUid(null);
  };

  const handleBenchClick = (benchIndex: number) => {
    if (phase !== 'prep' || !selectedUnitUid) return;
    moveOrSwapToBench(selectedUnitUid, benchIndex);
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

  const startCombat = () => {
    if (phase !== 'prep') return;
    if (boardUnits.length === 0) {
      setBattleBanner('필드에 최소 1마리의 디지몬을 배치하세요!');
      window.setTimeout(() => setBattleBanner(null), 1600);
      return;
    }
    setSelectedUnitUid(null);
    setSelectedCrestIdx(null);
    setTooltipTarget(null);
    const initial = initCombatState(boardUnits, currentWave);
    combatRef.current = initial;
    tickRef.current = 0;
    elapsedRef.current = 0;
    setCombatUnits(initial);
    setFloats([]);
    setBeams([]);
    setPhase('combat');
  };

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
      setFloats((prev) => [...prev.filter((f) => now - f.createdAt < 900), ...res.floats]);
      setBeams((prev) => [
        ...prev.filter((b) => now - b.createdAt < (b.isSkill ? 880 : 420)),
        ...res.beams,
      ]);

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

        setStageResults((prev) => ({ ...prev, [stageIdx]: finalWinner === 'player' ? 'win' : 'loss' }));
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

          let nextXp = xp + 2;
          let nextLvl = level;
          while (nextLvl < 8 && nextXp >= LEVEL_XP_REQUIRED[nextLvl]) {
            nextXp -= LEVEL_XP_REQUIRED[nextLvl];
            nextLvl += 1;
          }
          setLevel(nextLvl);
          setXp(nextLvl >= 8 ? 0 : nextXp);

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

  const dpsList = useMemo(() => {
    return combatUnits
      .filter((u) => u.team === 'player')
      .sort((a, b) => b.damageDealt - a.damageDealt)
      .slice(0, 6);
  }, [combatUnits]);
  const maxDps = Math.max(1, dpsList[0]?.damageDealt ?? 1);

  return (
    <div className="h-[100dvh] w-screen flex flex-col bg-[#060a13] text-slate-100 overflow-hidden">
      {/* 상단 TFT 스타일 HUD (모바일 슬림 대응 + 데스크톱 풀 스테이지 트랙) */}
      <header className="h-12 lg:h-14 bg-[#090f1d]/95 border-b border-slate-800 px-2.5 lg:px-4 flex items-center justify-between shrink-0 gap-2">
        {/* 좌측 타이틀 + 모바일 스테이지 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="w-2 h-2 lg:w-2.5 lg:h-2.5 rounded-full bg-amber-400 shadow-[0_0_10px_#f59e0b]" />
          <h1 className="text-xs lg:text-sm font-black tracking-wider bg-gradient-to-r from-amber-300 via-cyan-200 to-sky-400 bg-clip-text text-transparent">
            DIGI-CHESS
          </h1>
          <span className="lg:hidden text-[11px] font-mono font-black text-amber-300 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
            {currentWave.label}
          </span>
        </div>

        {/* 중앙: 데스크톱 TFT 스테이지 진행 트랙 */}
        <div className="hidden lg:flex items-center gap-1.5 bg-slate-950/90 px-3 py-1.5 rounded-xl border border-slate-800">
          <span className="text-xs font-mono font-black text-amber-300 mr-1">{currentWave.label}</span>
          <div className="flex items-center gap-1">
            {STAGE_WAVES.map((w, i) => {
              const res = stageResults[i];
              const isCurrent = i === stageIdx;
              return (
                <div
                  key={w.stage}
                  title={`${w.label} · ${w.title}`}
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black border transition-all ${
                    isCurrent
                      ? 'bg-amber-400 text-slate-950 border-white scale-110 shadow-[0_0_10px_#f59e0b]'
                      : res === 'win'
                      ? 'bg-emerald-600/80 text-white border-emerald-400'
                      : res === 'loss'
                      ? 'bg-rose-700/80 text-white border-rose-400'
                      : w.isBoss
                      ? 'bg-rose-950 text-rose-300 border-rose-500/60'
                      : 'bg-slate-900 text-slate-500 border-slate-700'
                  }`}
                >
                  {w.isBoss ? <Crown className="w-2.5 h-2.5" /> : w.stage}
                </div>
              );
            })}
          </div>
          <span className="text-[11px] font-bold text-slate-300 ml-1.5 hidden xl:inline truncate max-w-[190px]">
            {currentWave.title}
          </span>
        </div>

        {/* 우측: HP / 슬롯 / 골드 / 전투 시작 */}
        <div className="flex items-center gap-1.5 lg:gap-2.5 shrink-0">
          <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800 text-[11px] lg:text-xs font-bold">
            <Heart className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-rose-500 fill-rose-500" />
            <span className="font-mono text-rose-200">{playerHp}</span>
          </div>
          <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800 text-[11px] lg:text-xs font-bold">
            <Swords className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-cyan-400" />
            <span className="font-mono text-cyan-200">
              {usedSlots}/{level}
            </span>
          </div>
          <div className="flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800 text-[11px] lg:text-xs font-bold">
            <Coins className="w-3 h-3 lg:w-3.5 lg:h-3.5 text-amber-400" />
            <span className="font-mono text-amber-300">{gold}G</span>
          </div>
          {streak !== 0 && (
            <span
              className={`hidden sm:inline text-[10px] font-bold px-2 py-1 rounded-md border ${
                streak > 0
                  ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                  : 'bg-rose-950/80 border-rose-500/50 text-rose-300'
              }`}
            >
              {streak > 0 ? `🔥${streak}연승` : `${Math.abs(streak)}연패`}
            </span>
          )}

          {phase === 'prep' ? (
            <button
              onClick={startCombat}
              className="px-2.5 lg:px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-slate-950 font-black text-[11px] lg:text-xs flex items-center gap-1 shadow-[0_0_16px_rgba(245,158,11,0.45)]"
            >
              <Play className="w-3 h-3 lg:w-3.5 lg:h-3.5 fill-slate-950" />
              전투!
            </button>
          ) : phase === 'combat' ? (
            <button
              onClick={() => setSpeedMult((s) => (s === 1 ? 2 : 1))}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] lg:text-xs font-black flex items-center gap-1 ${
                speedMult === 2
                  ? 'bg-amber-500/25 border-amber-400 text-amber-300'
                  : 'bg-slate-900 border-slate-700 text-slate-200'
              }`}
            >
              <FastForward className="w-3 h-3 lg:w-3.5 lg:h-3.5" />
              {speedMult}x
            </button>
          ) : null}

          <button
            onClick={() => {
              const next = !muted;
              setMuted(next);
              sfx.muted = next;
            }}
            title={muted ? '효과음 켜기' : '효과음 끄기'}
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-100"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-cyan-300" />}
          </button>

          <button
            onClick={resetGame}
            title="새 게임 시작"
            className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-100"
          >
            <RotateCcw className="w-3.5 h-3.5 lg:w-4 lg:h-4" />
          </button>
        </div>
      </header>

      {/* 중단: 시너지(좌) + TFT 육각 아레나(중앙) + 문장/조그레스/DPS(우) */}
      <main className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* 데스크톱 좌측 시너지 바 */}
        <div className="hidden lg:flex">
          <SynergySidebar synergies={synergies} onHover={handleHover} />
        </div>

        {/* TFT Mobile 좌/우 플로팅 드로어 버튼 (< lg) */}
        <button
          onClick={() => setMobileDrawer((d) => (d === 'synergy' ? 'none' : 'synergy'))}
          className="lg:hidden absolute top-2 left-2 z-30 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-cyan-500/50 text-[11px] font-black text-cyan-200 flex items-center gap-1 shadow-lg"
        >
          <Layers className="w-3.5 h-3.5 text-amber-300" />
          시너지 ({synergies.filter((s) => s.activeTier > 0).length})
        </button>

        <button
          onClick={() => setMobileDrawer((d) => (d === 'info' ? 'none' : 'info'))}
          className="lg:hidden absolute top-2 right-2 z-30 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-amber-500/50 text-[11px] font-black text-amber-200 flex items-center gap-1 shadow-lg"
        >
          <BarChart3 className="w-3.5 h-3.5 text-amber-300" />
          문장·DPS
        </button>

        {/* TFT Mobile 좌측 시너지 드로어 오버레이 */}
        {mobileDrawer === 'synergy' && (
          <div className="lg:hidden absolute inset-y-0 left-0 z-40 flex shadow-2xl">
            <div className="relative flex h-full">
              <SynergySidebar synergies={synergies} onHover={handleHover} />
              <button
                onClick={() => setMobileDrawer('none')}
                className="absolute top-2 right-2 p-1 rounded-lg bg-slate-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <section className="flex-1 relative flex items-center justify-center bg-[#060a13] min-w-0">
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
            onDropUnitOnCell={(uid, r, c) => moveOrSwapToBoard(uid, r, c)}
            onHover={handleHover}
          />

          {battleBanner && (
            <div className="absolute top-12 lg:top-3 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-xl bg-slate-950/95 border border-amber-400/80 text-amber-200 font-extrabold text-xs lg:text-sm shadow-2xl whitespace-nowrap">
              {battleBanner}
            </div>
          )}

          {phase === 'prep' && (
            <div className="hidden sm:block absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[10px] lg:text-[11px] text-slate-300 bg-slate-950/85 px-3 py-1 rounded-full border border-slate-700/80 whitespace-nowrap">
              {selectedCrestIdx !== null
                ? '✨ 문장을 장착할 디지몬을 클릭하세요!'
                : selectedUnitUid
                ? '이동할 아군 진영(파란 육각 칸) 또는 대기석을 클릭하세요'
                : '드래그/클릭 배치 · 마우스 호버 상세 · 워그레이몬 3★ + 메탈가루루몬 3★ = 오메가몬!'}
            </div>
          )}
        </section>

        {/* 우측 패널: 데스크톱 상시 표시 + 모바일 드로어 오버레이 */}
        <aside
          className={`${
            mobileDrawer === 'info'
              ? 'flex absolute inset-y-0 right-0 z-40 shadow-2xl'
              : 'hidden'
          } lg:static lg:flex w-56 bg-slate-950/95 lg:bg-slate-950/85 border-l border-slate-800/80 p-2.5 flex-col gap-2.5 overflow-y-auto custom-scroll shrink-0`}
        >
          <div className="lg:hidden flex justify-end">
            <button
              onClick={() => setMobileDrawer('none')}
              className="p-1 rounded-lg bg-slate-800 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {/* ★ 오메가몬 조그레스 트래커 */}
          <div className="rounded-xl p-2.5 bg-gradient-to-br from-amber-950/45 via-slate-900/95 to-cyan-950/45 border border-amber-500/45">
            <div className="flex items-center gap-1.5 text-[11px] font-black text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              히든 조그레스: 오메가몬
            </div>
            <div className="mt-1.5 flex flex-col gap-1 text-[11px]">
              <div className="flex items-center justify-between">
                <span className={hasWarGreymon ? 'text-emerald-300 font-bold' : 'text-slate-300'}>
                  워그레이몬 (3★)
                </span>
                <span>{hasWarGreymon ? '✅' : '⬜'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={hasMetalGarurumon ? 'text-emerald-300 font-bold' : 'text-slate-300'}>
                  메탈가루루몬 (3★)
                </span>
                <span>{hasMetalGarurumon ? '✅' : '⬜'}</span>
              </div>
            </div>
          </div>

          {/* 문장 인벤토리 */}
          <div className="rounded-xl p-2.5 bg-slate-900/85 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" />
                문장 인벤토리
              </span>
              <span className="text-[10px] text-slate-400">{crestInventory.length}개</span>
            </div>
            {crestInventory.length === 0 ? (
              <p className="text-[11px] text-slate-500 break-keep">보스/PvE 승리 시 문장을 획득합니다.</p>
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
                      onMouseEnter={(e) => handleHover({ kind: 'crest', crestId: id }, e)}
                      onMouseMove={(e) => handleHover({ kind: 'crest', crestId: id }, e)}
                      onMouseLeave={() => handleHover(null)}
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

          {/* 실시간 딜량 미터기 */}
          <div className="rounded-xl p-2.5 bg-slate-900/80 border border-slate-800 flex-1">
            <div className="text-xs font-bold text-slate-200 mb-2">전투 피해량 (DPS)</div>
            {dpsList.length === 0 ? (
              <p className="text-[11px] text-slate-500 break-keep">
                전투가 시작되면 실시간 딜량이 표시됩니다.
              </p>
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

      {/* 하단: 대기석 + TFT 상점 */}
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
        onDropUnitOnBench={(uid, idx) => moveOrSwapToBench(uid, idx)}
        onUnitClick={handleUnitClick}
        onSellSelected={handleSellSelected}
        onJogress={handleJogress}
        onHover={handleHover}
      />

      {/* TFT 스타일 마우스 호버 플로팅 툴팁 */}
      <HoverTooltip target={tooltipTarget} pos={tooltipPos} boardUnits={boardUnits} />

      {/* 진화 연출 오버레이 */}
      <EvolutionOverlay event={evoEvent} />

      {/* 승리 / 패배 모달 */}
      {(phase === 'victory' || phase === 'defeat') && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center">
          <div className="w-96 rounded-2xl bg-slate-900 border-2 border-amber-400/70 p-6 text-center shadow-2xl">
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
              className="mt-5 w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 font-black text-sm text-slate-950 hover:brightness-110"
            >
              새 게임 다시 시작
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
