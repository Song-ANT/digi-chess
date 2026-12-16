import React from 'react';
import { ActiveSynergy } from '../types/game';
import { TooltipTarget } from './HoverTooltip';

interface Props {
  synergies: ActiveSynergy[];
  onHover: (target: TooltipTarget | null, e?: React.MouseEvent) => void;
}

function getTierBadgeColors(activeTier: number, maxTiers: number) {
  if (activeTier === 0) return { bg: '#1e293b', border: '#475569', text: '#94a3b8' };
  if (activeTier >= maxTiers && maxTiers >= 2) {
    // 골드 / 프리즘
    return { bg: '#78350f', border: '#facc15', text: '#fef08a' };
  }
  if (activeTier === 2) {
    // 실버
    return { bg: '#334155', border: '#cbd5e1', text: '#f8fafc' };
  }
  // 브론즈
  return { bg: '#451a03', border: '#d97706', text: '#fed7aa' };
}

export const SynergySidebar: React.FC<Props> = ({ synergies, onHover }) => {
  return (
    <aside className="w-52 bg-slate-950/85 border-r border-slate-800/80 p-2.5 flex flex-col gap-2 overflow-y-auto custom-scroll shrink-0">
      <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 px-1">
        <h2 className="text-[11px] font-black tracking-wider text-amber-300 uppercase">시너지 (호버 상세)</h2>
        <span className="text-[10px] font-mono text-cyan-300">
          {synergies.filter((s) => s.activeTier > 0).length} 활성
        </span>
      </div>

      {synergies.length === 0 ? (
        <div className="text-[11px] text-slate-500 py-8 text-center leading-relaxed break-keep">
          필드에 디지몬을 배치하면
          <br />
          작품 & 속성 시너지가
          <br />
          표시됩니다.
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {synergies.map((s) => {
            const isActive = s.activeTier > 0;
            const badge = getTierBadgeColors(s.activeTier, s.thresholds.length);

            return (
              <div
                key={s.traitId}
                onMouseEnter={(e) => onHover({ kind: 'synergy', traitId: s.traitId, activeSynergy: s }, e)}
                onMouseMove={(e) => onHover({ kind: 'synergy', traitId: s.traitId, activeSynergy: s }, e)}
                onMouseLeave={() => onHover(null)}
                className={`rounded-lg px-2 py-1.5 border flex items-center gap-2 cursor-help transition-all ${
                  isActive
                    ? 'bg-slate-900/95 border-slate-700 hover:border-amber-400/70 shadow'
                    : 'bg-slate-900/35 border-slate-800/60 opacity-60 hover:opacity-95'
                }`}
              >
                {/* TFT 스타일 육각 티어 뱃지 */}
                <div
                  style={{ backgroundColor: badge.border }}
                  className="hex-cell w-8 h-8 flex items-center justify-center shrink-0"
                >
                  <div
                    style={{ backgroundColor: badge.bg }}
                    className="hex-cell w-7 h-7 flex items-center justify-center"
                  >
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{
                        backgroundColor: isActive ? s.color : '#64748b',
                        boxShadow: isActive ? `0 0 8px ${s.color}` : 'none',
                      }}
                    />
                  </div>
                </div>

                {/* 카운트 박스 */}
                <div
                  className={`w-6 h-6 rounded text-xs font-mono font-black flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-slate-800 text-white border border-slate-600' : 'bg-slate-950 text-slate-500'
                  }`}
                >
                  {s.count}
                </div>

                {/* 이름 + 티어 숫자 */}
                <div className="min-w-0 flex-1">
                  <div className={`text-xs font-extrabold truncate ${isActive ? 'text-white' : 'text-slate-400'}`}>
                    {s.name}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-mono">
                    {s.thresholds.map((t, idx) => {
                      const reached = s.count >= t;
                      return (
                        <React.Fragment key={t}>
                          {idx > 0 && <span className="text-slate-600">›</span>}
                          <span className={reached ? 'text-amber-300 font-black' : 'text-slate-500'}>{t}</span>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
};
