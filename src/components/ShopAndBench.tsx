import React, { useState } from 'react';
import { RefreshCw, ArrowUpCircle, Lock, Unlock, Trash2, Sparkles, Coins, Store, ChevronDown } from 'lucide-react';
import { COST_COLORS, DIGIMONS, LEVEL_ODDS, LEVEL_XP_REQUIRED } from '../data/digimons';
import { getDigimonImageUrl } from '../data/digimonImages';
import { CREST_ITEMS } from '../data/items';
import { TRAITS } from '../data/synergies';
import { getSellValue } from '../engine/shopLogic';
import { UnitInstance } from '../types/game';
import { DigimonSprite } from './DigimonSprite';
import { TooltipTarget } from './HoverTooltip';

interface Props {
  phase: 'prep' | 'combat' | 'victory' | 'defeat';
  gold: number;
  level: number;
  xp: number;
  shop: Array<string | null>;
  shopLocked: boolean;
  benchUnits: UnitInstance[];
  allUnits: UnitInstance[];
  selectedUnitUid: string | null;
  canJogress: boolean;
  onBuyShop: (index: number) => void;
  onReroll: () => void;
  onBuyXp: () => void;
  onToggleLock: () => void;
  onBenchClick: (benchIndex: number) => void;
  onDropUnitOnBench: (unitUid: string, benchIndex: number) => void;
  onUnitClick: (unit: UnitInstance) => void;
  onSellSelected: () => void;
  onJogress: () => void;
  onHover: (target: TooltipTarget | null, e?: React.MouseEvent) => void;
}

export const ShopAndBench: React.FC<Props> = ({
  phase,
  gold,
  level,
  xp,
  shop,
  shopLocked,
  benchUnits,
  allUnits,
  selectedUnitUid,
  canJogress,
  onBuyShop,
  onReroll,
  onBuyXp,
  onToggleLock,
  onBenchClick,
  onDropUnitOnBench,
  onUnitClick,
  onSellSelected,
  onJogress,
  onHover,
}) => {
  // TFT Mobile: 모바일에서는 상점을 1탭으로 접고 펼 수 있는 오버레이로 제공 (PC lg:에서는 항상 표시)
  const [mobileShopOpen, setMobileShopOpen] = useState(false);

  const odds = LEVEL_ODDS[Math.min(8, level)] ?? LEVEL_ODDS[1];
  const reqXp = LEVEL_XP_REQUIRED[level] ?? 999;
  const selectedUnit = allUnits.find((u) => u.uid === selectedUnitUid);
  const interestOrbs = Math.min(5, Math.floor(gold / 10));

  const countOwned = (defId: string) =>
    allUnits.filter((u) => u.defId === defId && u.star === 1).length;

  return (
    <div className="bg-[#090f1d]/98 border-t-2 border-slate-800 px-2 lg:px-4 py-1.5 lg:py-2 flex flex-col gap-1.5 lg:gap-2 shrink-0 relative z-30">
      {/* 상단: 대기석(벤치 8칸) + TFT 황금 이자 슬롯 + 조그레스/판매 + 모바일 상점 토글 */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 lg:gap-1.5 overflow-x-auto custom-scroll py-0.5 flex-1">
          {/* TFT 스타일 5개 황금 이자 구슬 */}
          <div
            title={`현재 보유 골드 이자: +${interestOrbs}G (10G당 +1G, 최대 +5G)`}
            className="hidden sm:flex flex-col items-center justify-center mr-0.5 px-2 py-1 rounded-lg bg-slate-900 border border-slate-800 shrink-0"
          >
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className={`w-2 h-2 lg:w-2.5 lg:h-2.5 rounded-full border ${
                    n <= interestOrbs
                      ? 'bg-amber-400 border-amber-200 shadow-[0_0_8px_#f59e0b]'
                      : 'bg-slate-800 border-slate-700'
                  }`}
                />
              ))}
            </div>
            <span className="text-[9px] font-mono font-bold text-amber-300 mt-0.5">+{interestOrbs}G</span>
          </div>

          {Array.from({ length: 8 }).map((_, idx) => {
            const unit = benchUnits.find((u) => u.benchIndex === idx);
            const isSelected = unit && unit.uid === selectedUnitUid;
            const def = unit ? DIGIMONS[unit.defId] : null;
            const st = def && unit ? def.stages[unit.star - 1] : null;

            return (
              <div
                key={idx}
                draggable={Boolean(unit && phase === 'prep')}
                onDragStart={(e) => {
                  if (unit) {
                    e.dataTransfer.setData('text/plain', unit.uid);
                    onHover(null);
                  }
                }}
                onDragOver={(e) => {
                  if (phase === 'prep') e.preventDefault();
                }}
                onDrop={(e) => {
                  if (phase !== 'prep') return;
                  e.preventDefault();
                  const uid = e.dataTransfer.getData('text/plain');
                  if (uid) onDropUnitOnBench(uid, idx);
                }}
                onClick={() => {
                  if (unit) onUnitClick(unit);
                  else onBenchClick(idx);
                }}
                onMouseEnter={(e) =>
                  unit && onHover({ kind: 'unit', defId: unit.defId, star: unit.star, items: unit.items }, e)
                }
                onMouseMove={(e) =>
                  unit && onHover({ kind: 'unit', defId: unit.defId, star: unit.star, items: unit.items }, e)
                }
                onMouseLeave={() => onHover(null)}
                className={`w-[54px] h-[54px] sm:w-[64px] sm:h-[58px] lg:w-[74px] lg:h-[64px] shrink-0 rounded-lg border flex flex-col items-center justify-center relative cursor-pointer transition-all touch-manipulation ${
                  isSelected
                    ? 'bg-amber-500/25 border-amber-400 scale-105'
                    : unit
                    ? 'bg-slate-900/95 border-cyan-500/45 hover:border-cyan-300'
                    : 'bg-slate-900/45 border-slate-800 hover:border-slate-600'
                }`}
              >
                {unit && def && st ? (
                  <>
                    <span className="text-[8px] lg:text-[9px] font-bold text-amber-300 leading-none mb-0.5">
                      {def.slots === 2 ? 'Ω 2칸' : '★'.repeat(unit.star)}
                    </span>
                    <DigimonSprite defId={unit.defId} star={unit.star} size={30} />
                    <span className="text-[8px] lg:text-[9px] text-slate-100 font-semibold truncate max-w-[50px] lg:max-w-[68px] leading-tight mt-0.5">
                      {st.name}
                    </span>
                    {unit.items.length > 0 && (
                      <div className="absolute top-0.5 right-0.5 flex flex-col">
                        {unit.items.map((it, i) => (
                          <span key={i} className="text-[8px] leading-none">
                            {CREST_ITEMS[it]?.icon}
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <span className="text-[10px] text-slate-700 font-mono">{idx + 1}</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {canJogress && phase === 'prep' && (
            <button
              onClick={onJogress}
              className="jogress-btn px-2.5 lg:px-3.5 py-2 rounded-xl font-black text-[11px] lg:text-xs text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.75)] flex items-center gap-1 hover:scale-105 transition-transform"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">조그레스:</span> 오메가몬!
            </button>
          )}

          {selectedUnit && phase === 'prep' && (
            <button
              onClick={onSellSelected}
              className="px-2.5 py-2 rounded-lg bg-rose-950/90 hover:bg-rose-900 border border-rose-500/70 text-rose-100 text-[11px] lg:text-xs font-bold flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              +{getSellValue(selectedUnit)}G
            </button>
          )}

          {/* TFT Mobile 전용 상점 열기/닫기 버튼 (< lg) */}
          <button
            onClick={() => setMobileShopOpen((o) => !o)}
            className={`lg:hidden px-3 py-2 rounded-xl border-2 font-black text-xs flex items-center gap-1.5 shadow-lg transition-all ${
              mobileShopOpen
                ? 'bg-slate-800 border-slate-500 text-slate-200'
                : 'bg-gradient-to-b from-amber-400 to-amber-600 border-amber-200 text-slate-950'
            }`}
          >
            {mobileShopOpen ? <ChevronDown className="w-4 h-4" /> : <Store className="w-4 h-4" />}
            {mobileShopOpen ? '닫기' : '상점'}
          </button>
        </div>
      </div>

      {/* 하단: TFT 스타일 레벨업/리롤 + 5슬롯 풀아트 상점 (PC는 상시 표시, 모바일은 오버레이 토글!) */}
      <div
        className={`${
          mobileShopOpen
            ? 'flex flex-col sm:flex-row absolute inset-x-0 bottom-full bg-[#090f1d]/98 border-t-2 border-amber-400/50 p-2.5 shadow-[0_-12px_40px_rgba(0,0,0,0.9)] z-40'
            : 'hidden'
        } lg:static lg:flex lg:flex-row lg:bg-transparent lg:border-0 lg:p-0 lg:shadow-none items-stretch gap-2`}
      >
        {/* 좌측 TFT 컨트롤 패널 */}
        <div className="w-full sm:w-44 lg:w-52 bg-slate-900/95 border border-slate-700/80 rounded-xl p-2 lg:p-2.5 flex flex-row sm:flex-col justify-between items-center sm:items-stretch gap-2 sm:gap-1.5 shrink-0">
          <div className="flex sm:w-full items-center justify-between gap-2 text-xs">
            <span className="font-black text-amber-300">Lv.{level}</span>
            <span className="text-[10px] font-mono text-slate-300">
              {level >= 8 ? 'MAX' : `${xp}/${reqXp}`}
            </span>
          </div>

          <div className="hidden sm:flex gap-1 text-[9px] font-mono">
            {odds.map((o, idx) => (
              <span
                key={idx}
                className="flex-1 text-center rounded py-0.5 bg-slate-950 border border-slate-800"
                style={{ color: COST_COLORS[idx + 1] }}
              >
                {o}%
              </span>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5 flex-1 sm:flex-none">
            <button
              onClick={onBuyXp}
              disabled={gold < 4 || level >= 8}
              className="py-1.5 lg:py-2 px-2 rounded-lg bg-gradient-to-b from-blue-600 to-indigo-700 hover:brightness-110 disabled:opacity-40 text-[11px] font-black flex items-center justify-center gap-1 border border-blue-400/40"
            >
              <ArrowUpCircle className="w-3.5 h-3.5" />
              EXP 4G
            </button>
            <button
              onClick={onReroll}
              disabled={gold < 2}
              className="py-1.5 lg:py-2 px-2 rounded-lg bg-gradient-to-b from-amber-500 to-amber-700 hover:brightness-110 disabled:opacity-40 text-[11px] font-black text-slate-950 flex items-center justify-center gap-1 border border-amber-300/60"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              리롤 2G
            </button>
          </div>
        </div>

        {/* TFT 스타일 상점 5슬롯 (모바일에서도 가로 스크롤 없이 5장 나란히!) */}
        <div className="flex-1 grid grid-cols-5 gap-1.5 lg:gap-2 overflow-x-auto">
          {shop.map((defId, idx) => {
            if (!defId) {
              return (
                <div
                  key={idx}
                  className="h-[104px] lg:h-[116px] rounded-xl border border-slate-800/70 bg-slate-900/25 flex items-center justify-center text-[10px] text-slate-600"
                >
                  완료
                </div>
              );
            }
            const def = DIGIMONS[defId];
            const st1 = def.stages[0];
            const st3 = def.stages[2];
            const costColor = COST_COLORS[def.cost];
            const imgUrl = getDigimonImageUrl(defId, 1);
            const owned1 = countOwned(defId);
            const willEvolve = owned1 === 2;
            const canAfford = gold >= def.cost;
            const allTraits = [...def.origins, ...def.classes];

            return (
              <button
                key={idx}
                onClick={() => onBuyShop(idx)}
                disabled={!canAfford}
                onMouseEnter={(e) => onHover({ kind: 'unit', defId, star: 1 }, e)}
                onMouseMove={(e) => onHover({ kind: 'unit', defId, star: 1 }, e)}
                onMouseLeave={() => onHover(null)}
                style={{ borderColor: willEvolve ? '#facc15' : costColor }}
                className={`group h-[104px] lg:h-[116px] text-left rounded-xl border-2 overflow-hidden relative flex flex-col justify-end transition-all disabled:opacity-45 hover:-translate-y-0.5 touch-manipulation ${
                  willEvolve
                    ? 'ring-2 ring-amber-400/85 shadow-[0_0_20px_rgba(250,204,21,0.4)]'
                    : 'shadow-lg'
                }`}
              >
                <div
                  className="absolute inset-0"
                  style={{
                    background: `radial-gradient(circle at 75% 40%, ${st1.colorPrimary}55 0%, #0f172a 78%)`,
                  }}
                />
                {imgUrl && (
                  <img
                    src={imgUrl}
                    alt={st1.name}
                    draggable={false}
                    className="absolute right-0.5 top-1 h-[70px] w-[70px] lg:h-[86px] lg:w-[86px] object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)] group-hover:scale-110 transition-transform duration-200 pointer-events-none"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/45 to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950 via-slate-950/85 to-transparent pointer-events-none" />

                {willEvolve && (
                  <span className="absolute top-1 right-1 z-20 text-[8px] lg:text-[9px] font-black px-1 py-0.5 rounded bg-amber-400 text-slate-950 shadow">
                    ★진화!
                  </span>
                )}

                {/* 좌측 세로 시너지 */}
                <div className="relative z-10 flex flex-col gap-0.5 px-1.5 lg:px-2 pb-1">
                  {allTraits.map((tr) => {
                    const trait = TRAITS[tr];
                    if (!trait) return null;
                    return (
                      <div key={tr} className="flex items-center gap-1">
                        <span
                          className="w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full shrink-0 border border-white/40"
                          style={{ backgroundColor: trait.color }}
                        />
                        <span className="text-[9px] lg:text-[10px] font-bold text-slate-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] leading-tight truncate">
                          {trait.name}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* 하단 이름 + 코스트 바 */}
                <div
                  className="relative z-10 px-1.5 lg:px-2 py-1 flex items-center justify-between border-t"
                  style={{
                    backgroundColor: `${costColor}2b`,
                    borderColor: `${costColor}99`,
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-[10px] lg:text-xs font-black text-white truncate leading-tight">
                      {st1.name}
                    </div>
                    <div className="hidden sm:block text-[8px] lg:text-[9px] text-slate-300/90 truncate leading-tight">
                      → {st3.name}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 text-[10px] lg:text-xs font-mono font-black text-amber-300 shrink-0 ml-0.5">
                    <Coins className="w-2.5 h-2.5 lg:w-3 lg:h-3 text-amber-400" />
                    {def.cost}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* 잠금 버튼 */}
        <button
          onClick={onToggleLock}
          title="상점 잠금"
          className={`hidden sm:flex w-10 lg:w-11 rounded-xl border flex-col items-center justify-center gap-1 text-[10px] font-bold transition-colors shrink-0 ${
            shopLocked
              ? 'bg-amber-500/25 border-amber-400 text-amber-300'
              : 'bg-slate-900/90 border-slate-700 text-slate-400 hover:text-slate-100'
          }`}
        >
          {shopLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          {shopLocked ? '잠금' : '열림'}
        </button>
      </div>
    </div>
  );
};
