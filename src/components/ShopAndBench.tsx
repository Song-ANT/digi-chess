import React from 'react';
import { RefreshCw, ArrowUpCircle, Lock, Unlock, Trash2, Sparkles } from 'lucide-react';
import { COST_COLORS, DIGIMONS, LEVEL_ODDS, LEVEL_XP_REQUIRED } from '../data/digimons';
import { CREST_ITEMS } from '../data/items';
import { TRAITS } from '../data/synergies';
import { getSellValue } from '../engine/shopLogic';
import { UnitInstance } from '../types/game';
import { DigimonSprite } from './DigimonSprite';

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
  onUnitClick: (unit: UnitInstance) => void;
  onSellSelected: () => void;
  onJogress: () => void;
  onHoverUnit: (defId: string | null, star?: 1 | 2 | 3) => void;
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
  onUnitClick,
  onSellSelected,
  onJogress,
  onHoverUnit,
}) => {
  const odds = LEVEL_ODDS[Math.min(8, level)] ?? LEVEL_ODDS[1];
  const reqXp = LEVEL_XP_REQUIRED[level] ?? 999;
  const selectedUnit = allUnits.find((u) => u.uid === selectedUnitUid);

  const countOwned = (defId: string) =>
    allUnits.filter((u) => u.defId === defId && u.star === 1).length;

  return (
    <div className="bg-slate-950/95 border-t border-slate-800 px-4 py-2.5 flex flex-col gap-2">
      {/* 상단: 대기석(벤치 8칸) + 조그레스 버튼 + 판매 버튼 */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-400 mr-1">대기석</span>
          {Array.from({ length: 8 }).map((_, idx) => {
            const unit = benchUnits.find((u) => u.benchIndex === idx);
            const isSelected = unit && unit.uid === selectedUnitUid;
            const def = unit ? DIGIMONS[unit.defId] : null;
            const st = def && unit ? def.stages[unit.star - 1] : null;

            return (
              <div
                key={idx}
                onClick={() => {
                  if (unit) onUnitClick(unit);
                  else onBenchClick(idx);
                }}
                onMouseEnter={() => unit && onHoverUnit(unit.defId, unit.star)}
                onMouseLeave={() => onHoverUnit(null)}
                className={`w-[72px] h-[64px] rounded-lg border flex flex-col items-center justify-center relative cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-amber-500/25 border-amber-400 scale-105'
                    : unit
                    ? 'bg-slate-900/90 border-slate-700 hover:border-cyan-400/70'
                    : 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                {unit && def && st ? (
                  <>
                    <span className="text-[9px] font-bold text-amber-300 leading-none">
                      {def.slots === 2 ? 'Ω 2칸' : '★'.repeat(unit.star)}
                    </span>
                    <DigimonSprite defId={unit.defId} star={unit.star} size={34} />
                    <span className="text-[9px] text-slate-200 truncate max-w-[66px] leading-tight">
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
                  <span className="text-[10px] text-slate-700">{idx + 1}</span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {/* ★ 오메가몬 조그레스 합체 버튼 */}
          {canJogress && phase === 'prep' && (
            <button
              onClick={onJogress}
              className="jogress-btn px-3.5 py-2.5 rounded-xl font-black text-xs text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.7)] flex items-center gap-1.5 hover:scale-105 transition-transform"
            >
              <Sparkles className="w-4 h-4" />
              조그레스 진화: 오메가몬!
            </button>
          )}

          {/* 선택 기물 판매 */}
          {selectedUnit && phase === 'prep' && (
            <button
              onClick={onSellSelected}
              className="px-3 py-2 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/60 text-rose-200 text-xs font-bold flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              판매 (+{getSellValue(selectedUnit)}G)
            </button>
          )}
        </div>
      </div>

      {/* 하단: 레벨업/리롤 컨트롤 + 5슬롯 상점 */}
      <div className="flex items-stretch gap-3">
        {/* 좌측 컨트롤 패널 */}
        <div className="w-52 bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-cyan-300">Lv.{level}</span>
            <span className="text-[10px] font-mono text-slate-400">
              {level >= 8 ? 'MAX' : `EXP ${xp}/${reqXp}`}
            </span>
          </div>

          <div className="flex gap-1 text-[9px] font-mono">
            {odds.map((o, idx) => (
              <span
                key={idx}
                className="flex-1 text-center rounded py-0.5 bg-slate-950/90"
                style={{ color: COST_COLORS[idx + 1] }}
              >
                {o}%
              </span>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-1.5 mt-0.5">
            <button
              onClick={onBuyXp}
              disabled={gold < 4 || level >= 8}
              className="py-1.5 px-2 rounded-lg bg-indigo-600/90 hover:bg-indigo-500 disabled:opacity-40 text-xs font-bold flex items-center justify-center gap-1"
            >
              <ArrowUpCircle className="w-3.5 h-3.5" />
              EXP (4G)
            </button>
            <button
              onClick={onReroll}
              disabled={gold < 2}
              className="py-1.5 px-2 rounded-lg bg-amber-600/90 hover:bg-amber-500 disabled:opacity-40 text-xs font-bold flex items-center justify-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              리롤 (2G)
            </button>
          </div>
        </div>

        {/* 상점 5슬롯 */}
        <div className="flex-1 grid grid-cols-5 gap-2">
          {shop.map((defId, idx) => {
            if (!defId) {
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-800/70 bg-slate-900/30 flex items-center justify-center text-[11px] text-slate-600"
                >
                  구매 완료
                </div>
              );
            }
            const def = DIGIMONS[defId];
            const st1 = def.stages[0];
            const st3 = def.stages[2];
            const costColor = COST_COLORS[def.cost];
            const owned1 = countOwned(defId);
            const willEvolve = owned1 === 2;
            const canAfford = gold >= def.cost;

            return (
              <button
                key={idx}
                onClick={() => onBuyShop(idx)}
                disabled={!canAfford}
                onMouseEnter={() => onHoverUnit(defId, 1)}
                onMouseLeave={() => onHoverUnit(null)}
                style={{ borderColor: willEvolve ? '#facc15' : `${costColor}66` }}
                className={`text-left rounded-xl border p-2 bg-slate-900/90 hover:bg-slate-800/95 transition-all relative flex flex-col justify-between disabled:opacity-45 ${
                  willEvolve ? 'ring-2 ring-amber-400/70 shadow-[0_0_15px_rgba(250,204,21,0.25)]' : ''
                }`}
              >
                {willEvolve && (
                  <span className="absolute -top-2 right-2 text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">
                    진화 가능!
                  </span>
                )}
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <DigimonSprite defId={defId} star={1} size={38} />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-100 truncate">{st1.name}</div>
                      <div className="text-[9px] text-slate-400 truncate">→ {st3.name}</div>
                    </div>
                  </div>
                  <span
                    className="text-xs font-mono font-black px-1.5 py-0.5 rounded bg-slate-950 shrink-0"
                    style={{ color: costColor }}
                  >
                    {def.cost}G
                  </span>
                </div>

                <div className="flex flex-wrap gap-1 mt-1.5">
                  {[...def.origins, ...def.classes].map((tr) => (
                    <span
                      key={tr}
                      className="text-[9px] px-1.5 py-0.5 rounded bg-slate-950/90 text-slate-300 border border-slate-800"
                    >
                      {TRAITS[tr]?.name}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* 잠금 버튼 */}
        <button
          onClick={onToggleLock}
          title="상점 잠금 (다음 라운드 자동 리롤 방지)"
          className={`w-11 rounded-xl border flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-colors ${
            shopLocked
              ? 'bg-amber-500/20 border-amber-400 text-amber-300'
              : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
        >
          {shopLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          {shopLocked ? '잠금' : '열림'}
        </button>
      </div>
    </div>
  );
};
