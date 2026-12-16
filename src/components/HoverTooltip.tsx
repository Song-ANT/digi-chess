import React from 'react';
import { COST_COLORS, DIGIMONS } from '../data/digimons';
import { getDigimonImageUrl } from '../data/digimonImages';
import { CREST_ITEMS } from '../data/items';
import { TRAITS } from '../data/synergies';
import { ActiveSynergy, TraitId, UnitInstance } from '../types/game';
import { DigimonSprite } from './DigimonSprite';

export type TooltipTarget =
  | { kind: 'unit'; defId: string; star: 1 | 2 | 3; items?: string[] }
  | { kind: 'synergy'; traitId: TraitId; activeSynergy?: ActiveSynergy }
  | { kind: 'crest'; crestId: string };

interface Props {
  target: TooltipTarget | null;
  pos: { x: number; y: number };
  boardUnits: UnitInstance[];
}

export const HoverTooltip: React.FC<Props> = ({ target, pos, boardUnits }) => {
  if (!target) return null;

  // 화면 밖 잘림 방지 위치 보정
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const tooltipW = target.kind === 'crest' ? 230 : 300;
  const tooltipH = target.kind === 'crest' ? 110 : 280;

  let left = pos.x + 18;
  let top = pos.y - 20;
  if (left + tooltipW > vw - 12) left = pos.x - tooltipW - 18;
  if (top + tooltipH > vh - 12) top = Math.max(12, vh - tooltipH - 12);
  if (top < 12) top = 12;
  if (left < 12) left = 12;

  if (target.kind === 'crest') {
    const item = CREST_ITEMS[target.crestId];
    if (!item) return null;
    return (
      <div
        style={{ left, top, width: tooltipW }}
        className="fixed z-[100] pointer-events-none rounded-xl bg-[#0b1220]/97 border-2 border-amber-400/70 p-3 shadow-[0_12px_36px_rgba(0,0,0,0.85)] backdrop-blur-md"
      >
        <div className="flex items-center gap-2">
          <span className="text-xl">{item.icon}</span>
          <div>
            <div className="text-xs font-black text-amber-300">{item.name}</div>
            <div className="text-[10px] text-slate-400">디지바이스 문장 (장착 아이템)</div>
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-100 font-semibold leading-snug">{item.desc}</p>
      </div>
    );
  }

  if (target.kind === 'synergy') {
    const def = TRAITS[target.traitId];
    if (!def) return null;
    const activeTier = target.activeSynergy?.activeTier ?? 0;
    const count = target.activeSynergy?.count ?? 0;
    const boardDefIds = new Set(boardUnits.map((u) => u.defId));
    const members = Object.values(DIGIMONS).filter(
      (d) => d.origins.includes(target.traitId as never) || d.classes.includes(target.traitId as never)
    );

    return (
      <div
        style={{ left, top, width: tooltipW }}
        className="fixed z-[100] pointer-events-none rounded-xl bg-[#0b1220]/97 border-2 border-cyan-400/60 p-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.9)] backdrop-blur-md"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <span
              className="w-3.5 h-3.5 rounded-full border border-white/50"
              style={{ backgroundColor: def.color, boxShadow: `0 0 10px ${def.color}` }}
            />
            <span className="text-sm font-black text-white">{def.name}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
              {def.category === 'origin' ? '작품 시너지' : '속성·역할'}
            </span>
          </div>
          <span className="text-xs font-mono font-black text-cyan-300">{count}명 배치</span>
        </div>

        <p className="text-[11px] text-slate-300 mt-2 leading-relaxed">{def.description}</p>

        {/* 단계별 효과 */}
        <div className="mt-2.5 flex flex-col gap-1">
          {def.thresholds.map((t, idx) => {
            const isCurrent = activeTier === idx + 1;
            const reached = count >= t;
            return (
              <div
                key={t}
                className={`text-[11px] px-2 py-1 rounded flex items-center gap-2 ${
                  isCurrent
                    ? 'bg-amber-500/20 border border-amber-400/60 text-amber-200 font-bold'
                    : reached
                    ? 'text-slate-200'
                    : 'text-slate-500'
                }`}
              >
                <span className="font-mono font-black w-5 text-center">({t})</span>
                <span className="flex-1">{def.tierDesc[idx]}</span>
              </div>
            );
          })}
        </div>

        {/* 소속 디지몬 초상화 (TFT 시너지 툴팁 핵심!) */}
        <div className="mt-3 pt-2 border-t border-slate-800">
          <div className="text-[10px] font-bold text-slate-400 mb-1.5">소속 디지몬</div>
          <div className="flex flex-wrap gap-1.5">
            {members.map((m) => {
              const deployed = boardDefIds.has(m.id);
              const img = getDigimonImageUrl(m.id, 1);
              return (
                <div
                  key={m.id}
                  className={`flex flex-col items-center w-11 ${deployed ? 'opacity-100' : 'opacity-45 grayscale-[40%]'}`}
                >
                  <div
                    style={{ borderColor: COST_COLORS[m.cost] }}
                    className={`w-9 h-9 rounded-full border-2 overflow-hidden bg-slate-900/90 flex items-center justify-center ${
                      deployed ? 'ring-2 ring-cyan-400/70' : ''
                    }`}
                  >
                    {img && <img src={img} alt={m.stages[0].name} className="w-full h-full object-contain p-0.5" />}
                  </div>
                  <span className="text-[9px] text-slate-200 truncate w-full text-center mt-0.5">
                    {m.stages[0].name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // kind === 'unit'
  const def = DIGIMONS[target.defId];
  if (!def) return null;
  const st = def.stages[target.star - 1];
  const mult = target.star === 1 ? 1 : target.star === 2 ? 1.85 : 3.25;
  const costColor = COST_COLORS[def.cost];

  return (
    <div
      style={{ left, top, width: tooltipW, borderColor: costColor }}
      className="fixed z-[100] pointer-events-none rounded-xl bg-[#0b1220]/97 border-2 p-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.92)] backdrop-blur-md"
    >
      {/* 헤더 */}
      <div className="flex items-center gap-2.5 border-b border-slate-800 pb-2.5">
        <DigimonSprite defId={def.id} star={target.star} size={54} variant="art" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="text-sm font-black text-white truncate">{st.name}</span>
            <span
              className="text-xs font-mono font-black px-1.5 py-0.5 rounded bg-slate-900"
              style={{ color: costColor }}
            >
              {def.slots === 2 ? 'Ω 2칸' : `${def.cost}G`}
            </span>
          </div>
          <div className="text-[10px] text-cyan-300 font-semibold">{st.title}</div>
          <div className="flex flex-wrap gap-1 mt-1">
            {[...def.origins, ...def.classes].map((tr) => (
              <span
                key={tr}
                className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 flex items-center gap-1"
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: TRAITS[tr]?.color }} />
                {TRAITS[tr]?.name}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 스탯 그리드 */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-[10px] font-mono bg-slate-900/90 p-2 rounded-lg border border-slate-800">
        <div className="text-emerald-300">HP {Math.round(def.baseHp * mult)}</div>
        <div className="text-rose-300">ATK {Math.round(def.baseAtk * mult)}</div>
        <div className="text-sky-300">DEF {def.baseDef + (target.star - 1) * 10}</div>
        <div className="text-amber-300">AS {def.attackSpeed}</div>
        <div className="text-cyan-300">MP {def.startMana}/{def.maxMana}</div>
        <div className="text-slate-300">사거리 {def.range}</div>
      </div>

      {/* 필살기 박스 */}
      <div className="mt-2.5 p-2 rounded-lg bg-amber-950/25 border border-amber-500/35">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-black text-amber-300">★ {st.skillName}</span>
          <span className="font-mono text-[10px] text-amber-200/80">계수 {Math.round(st.skillPower * 100)}%</span>
        </div>
        <p className="text-[11px] text-slate-200 mt-1 leading-snug">{st.skillDesc}</p>
      </div>

      {/* 1성 -> 2성 -> 3성 진화 트리 */}
      <div className="mt-2.5 pt-2 border-t border-slate-800">
        <div className="text-[10px] font-bold text-slate-400 mb-1">진화 트리</div>
        <div className="flex items-center justify-between gap-1 text-[10px]">
          {def.stages.map((s, idx) => {
            const active = target.star === idx + 1;
            return (
              <React.Fragment key={s.name}>
                {idx > 0 && <span className="text-slate-600">→</span>}
                <span
                  className={`truncate px-1.5 py-0.5 rounded ${
                    active
                      ? 'bg-cyan-500/25 text-cyan-200 font-black border border-cyan-400/50'
                      : 'text-slate-400'
                  }`}
                >
                  {idx + 1}★ {s.name}
                </span>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* 장착 문장 */}
      {target.items && target.items.length > 0 && (
        <div className="mt-2 pt-2 border-t border-slate-800 flex flex-col gap-1">
          {target.items.map((id, idx) => {
            const it = CREST_ITEMS[id];
            if (!it) return null;
            return (
              <div key={idx} className="text-[10px] text-amber-200 flex items-center gap-1">
                <span>{it.icon}</span>
                <span className="font-bold">{it.name}:</span>
                <span className="text-slate-300 truncate">{it.desc}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
