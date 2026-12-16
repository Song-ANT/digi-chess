import React from 'react';
import { TRAITS } from '../data/synergies';
import { ActiveSynergy } from '../types/game';

interface Props {
  synergies: ActiveSynergy[];
}

export const SynergySidebar: React.FC<Props> = ({ synergies }) => {
  return (
    <aside className="w-56 bg-slate-950/80 border-r border-slate-800/80 p-3 flex flex-col gap-2 overflow-y-auto custom-scroll">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <h2 className="text-xs font-bold tracking-wider text-cyan-400 uppercase">시너지 현황</h2>
        <span className="text-[11px] text-slate-400">{synergies.filter((s) => s.activeTier > 0).length} 활성</span>
      </div>

      {synergies.length === 0 ? (
        <div className="text-xs text-slate-500 py-6 text-center leading-relaxed">
          필드에 디지몬을 배치하면
          <br />
          작품 & 속성 시너지가
          <br />
          자동으로 활성화됩니다.
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {synergies.map((s) => {
            const def = TRAITS[s.traitId];
            const isActive = s.activeTier > 0;
            return (
              <div
                key={s.traitId}
                title={`${def.description}\n${def.thresholds
                  .map((t, idx) => `(${t}) ${def.tierDesc[idx]}`)
                  .join('\n')}`}
                className={`rounded-lg px-2.5 py-2 border transition-all ${
                  isActive
                    ? 'bg-slate-900/95 border-cyan-500/40 shadow-[0_0_12px_rgba(56,189,248,0.08)]'
                    : 'bg-slate-900/40 border-slate-800/70 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: isActive ? s.color : '#475569',
                        boxShadow: isActive ? `0 0 8px ${s.color}` : 'none',
                      }}
                    />
                    <span className={`text-xs font-bold ${isActive ? 'text-slate-100' : 'text-slate-400'}`}>
                      {s.name}
                    </span>
                    <span className="text-[9px] px-1 rounded bg-slate-800 text-slate-400">
                      {s.category === 'origin' ? '작품' : '속성'}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold text-cyan-300">{s.count}</span>
                </div>
                <div className="flex items-center gap-1 mt-1 text-[10px] font-mono">
                  {s.thresholds.map((t, idx) => {
                    const reached = s.count >= t;
                    return (
                      <React.Fragment key={t}>
                        {idx > 0 && <span className="text-slate-600">/</span>}
                        <span className={reached ? 'text-amber-300 font-bold' : 'text-slate-500'}>{t}</span>
                      </React.Fragment>
                    );
                  })}
                </div>
                {isActive && (
                  <p className="text-[10px] text-slate-300 mt-1 leading-snug">
                    {def.tierDesc[s.activeTier - 1]}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
};
