import React from 'react';
import { RefreshCw, ArrowUpCircle, Lock, Unlock, Trash2, Sparkles, Coins } from 'lucide-react';
import { COST_COLORS, DIGIMONS, LEVEL_ODDS, LEVEL_XP_REQUIRED } from '../data/digimons';
import { getDigimonImageUrl } from '../data/digimonImages';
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
    <div className="bg-slate-950/95 border-t border-slate-800 px-4 py-2 flex flex-col gap-2 shrink-0">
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
                className={`w-[72px] h-[62px] rounded-lg border flex flex-col items-center justify-center relative cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-amber-500/25 border-amber-400 scale-105'
                    : unit
                    ? 'bg-slate-900/90 border-slate-700 hover:border-cyan-400/70'
                    : 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                {unit && def && st ? (
                  <>
                    <span className="text-[9px] font-bold text-amber-300 leading-none mb-0.5">
                      {def.slots === 2 ? 'Ω 2칸' : '★'.repeat(unit.star)}
                    </span>
                    <DigimonSprite defId={unit.defId} star={unit.star} size={32} />
                    <span className="text-[9px] text-slate-200 truncate max-w-[66px] leading-tight mt-0.5">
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

      {/* 하단: 레벨업/리롤 컨트롤 + TFT 스타일 5슬롯 상점 */}
      <div className="flex items-stretch gap-2.5">
        {/* 좌측 컨트롤 패널 */}
        <div className="w-48 bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 flex flex-col justify-between gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-black text-cyan-300">Lv.{level}</span>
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
              className="py-2 px-1.5 rounded-lg bg-indigo-600/90 hover:bg-indigo-500 disabled:opacity-40 text-[11px] font-extrabold flex items-center justify-center gap-1"
            >
              <ArrowUpCircle className="w-3.5 h-3.5" />
              EXP 4G
            </button>
            <button
              onClick={onReroll}
              disabled={gold < 2}
              className="py-2 px-1.5 rounded-lg bg-amber-600/90 hover:bg-amber-500 disabled:opacity-40 text-[11px] font-extrabold flex items-center justify-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              리롤 2G
            </button>
          </div>
        </div>

        {/* 롤토체스(TFT) 스타일 상점 5슬롯 */}
        <div className="flex-1 grid grid-cols-5 gap-2">
          {shop.map((defId, idx) => {
            if (!defId) {
              return (
                <div
                  key={idx}
                  className="h-[114px] rounded-xl border border-slate-800/70 bg-slate-900/30 flex items-center justify-center text-[11px] text-slate-600"
                >
                  구매 완료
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
                onMouseEnter={() => onHoverUnit(defId, 1)}
                onMouseLeave={() => onHoverUnit(null)}
                style={{
                  borderColor: willEvolve ? '#facc15' : costColor,
                }}
                className={`group h-[114px] text-left rounded-xl border-2 overflow-hidden relative flex flex-col justify-end transition-all disabled:opacity-45 hover:-translate-y-0.5 ${
                  willEvolve
                    ? 'ring-2 ring-amber-400/80 shadow-[0_0_18px_rgba(250,204,21,0.35)]'
                    : 'shadow-lg'
                }`}
              >
                {/* 카드 상단 일러스트 배경 (TFT 스타일) */}
                <div
                  className="absolute inset-0 bg-slate-900"
                  style={{
                    background: `radial-gradient(circle at 75% 40%, ${st1.colorPrimary}55 0%, #0f172a 78%)`,
                  }}
                />
                {imgUrl && (
                  <img
                    src={imgUrl}
                    alt={st1.name}
                    draggable={false}
                    className="absolute right-1 top-1 h-[84px] w-[84px] object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)] group-hover:scale-110 transition-transform duration-200 pointer-events-none"
                  />
                )}
                {/* 좌측 & 하단 가독성 그라데이션 */}
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/45 to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950 via-slate-950/85 to-transparent pointer-events-none" />

                {/* 진화 가능 뱃지 */}
                {willEvolve && (
                  <span className="absolute top-1.5 right-1.5 z-20 text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 shadow">
                    ★ 진화 가능!
                  </span>
                )}

                {/* 좌측 세로 시너지 뱃지 (TFT 핵심 스타일!) */}
                <div className="relative z-10 flex flex-col gap-0.5 px-2 pb-1.5">
                  {allTraits.map((tr) => {
                    const trait = TRAITS[tr];
                    if (!trait) return null;
                    return (
                      <div key={tr} className="flex items-center gap-1">
                        <span
                          className="w-2 h-2 rounded-full shrink-0 border border-white/40"
                          style={{ backgroundColor: trait.color }}
                        />
                        <span className="text-[10px] font-bold text-slate-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] leading-tight">
                          {trait.name}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* 하단 이름 + 코스트 바 (TFT 스타일) */}
                <div
                  className="relative z-10 px-2 py-1 flex items-center justify-between border-t"
                  style={{
                    backgroundColor: `${costColor}26`,
                    borderColor: `${costColor}88`,
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-black text-white truncate leading-tight">
                      {st1.name}
                    </div>
                    <div className="text-[9px] text-slate-300/90 truncate leading-tight">
                      → {st3.name}
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-0.5 text-xs font-mono font-black shrink-0 ml-1"
                    style={{ color: '#fbbf24' }}
                  >
                    <Coins className="w-3 h-3 text-amber-400" />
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
