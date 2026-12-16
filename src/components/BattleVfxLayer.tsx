import React from 'react';
import { BeamEffect } from '../types/game';

interface Props {
  beams: BeamEffect[];
  width: number;
  height: number;
  hexCenter: (row: number, col: number) => { x: number; y: number };
}

function buildLightningPath(x1: number, y1: number, x2: number, y2: number): string {
  const pts = [`M ${x1} ${y1}`];
  const steps = 5;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const jx = ((i % 2 === 0 ? 1 : -1) * 14);
    const jy = ((i % 2 === 0 ? -1 : 1) * 8);
    pts.push(`L ${x1 + (x2 - x1) * t + jx} ${y1 + (y2 - y1) * t + jy}`);
  }
  pts.push(`L ${x2} ${y2}`);
  return pts.join(' ');
}

export const BattleVfxLayer: React.FC<Props> = ({ beams, width, height, hexCenter }) => {
  return (
    <svg width={width} height={height} className="absolute inset-0 pointer-events-none z-25 overflow-visible">
      <defs>
        <filter id="vfx-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {beams.map((b) => {
        const p1 = hexCenter(b.fromRow, b.fromCol);
        const p2 = hexCenter(b.toRow, b.toCol);
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        const targets = b.targets && b.targets.length > 0 ? b.targets : [{ row: b.toRow, col: b.toCol }];

        // 1. 일반 근접 공격: 3줄 발톱 할퀴기 + 충격 링
        if (b.vfx === 'basic_melee') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              <g transform={`translate(${p2.x}, ${p2.y}) rotate(${angleDeg - 35})`}>
                <path d="M -18 -10 Q 0 -16 18 -6" stroke={b.color} strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M -20 0 Q 0 -6 20 4" stroke="#ffffff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <path d="M -16 10 Q 0 4 16 14" stroke={b.accentColor} strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </g>
              <circle cx={p2.x} cy={p2.y} r="14" fill="none" stroke={b.accentColor} strokeWidth="2" opacity="0.7" />
            </g>
          );
        }

        // 2. 일반 원거리 공격: 에너지 볼트 투사체 + 궤적
        if (b.vfx === 'basic_ranged') {
          const midX = p1.x + dx * 0.72;
          const midY = p1.y + dy * 0.72;
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={b.color} strokeWidth="2.5" strokeDasharray="8 6" opacity="0.75" />
              <circle cx={midX} cy={midY} r="6" fill={b.color} />
              <circle cx={midX} cy={midY} r="3" fill="#ffffff" />
              <circle cx={p2.x} cy={p2.y} r="10" fill={b.accentColor} opacity="0.45" />
            </g>
          );
        }

        // 3. ★ 오메가몬 전용: 그레이 소드(화염 X참격) + 가루루 캐논(절대영도 빔) 이중 필살기!
        if (b.vfx === 'omnimon_dual') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {/* 가루루 캐논: 절대영도 초고출력 빔 */}
              {targets.map((t, idx) => {
                const tp = hexCenter(t.row, t.col);
                return (
                  <g key={`omni-${idx}`}>
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#38bdf8" strokeWidth="14" strokeLinecap="round" opacity="0.45" />
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#e0f2fe" strokeWidth="5" strokeLinecap="round" />
                    {/* 그레이 소드: 화염 X자 참격 */}
                    <path d={`M ${tp.x - 28} ${tp.y - 28} L ${tp.x + 28} ${tp.y + 28}`} stroke="#f97316" strokeWidth="7" strokeLinecap="round" />
                    <path d={`M ${tp.x + 28} ${tp.y - 28} L ${tp.x - 28} ${tp.y + 28}`} stroke="#fde047" strokeWidth="6" strokeLinecap="round" />
                    <circle cx={tp.x} cy={tp.y} r="32" fill="none" stroke="#facc15" strokeWidth="3" opacity="0.8" />
                    <circle cx={tp.x} cy={tp.y} r="20" fill="#38bdf8" opacity="0.35" />
                  </g>
                );
              })}
            </g>
          );
        }

        // 4. 테라 광선 / 가이아 포스 제로 / 글로리어스 버스트 / 염룡격: 초대형 태양 화염구 + 폭발 링
        if (b.vfx === 'terra_force') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {/* 시전자 머리 위 에너지 구체 */}
              <circle cx={p1.x} cy={p1.y - 22} r="18" fill={b.color} opacity="0.85" />
              <circle cx={p1.x} cy={p1.y - 22} r="10" fill="#fef08a" />
              {/* 투하 궤적 */}
              <line x1={p1.x} y1={p1.y - 22} x2={p2.x} y2={p2.y} stroke={b.color} strokeWidth="12" opacity="0.45" strokeLinecap="round" />
              <line x1={p1.x} y1={p1.y - 22} x2={p2.x} y2={p2.y} stroke={b.accentColor} strokeWidth="4" strokeLinecap="round" />
              {/* 착탄 거대 화염 폭발 */}
              <circle cx={p2.x} cy={p2.y} r="46" fill={b.color} opacity="0.32" />
              <circle cx={p2.x} cy={p2.y} r="32" fill={b.accentColor} opacity="0.5" />
              <circle cx={p2.x} cy={p2.y} r="18" fill="#ffffff" opacity="0.85" />
              <circle cx={p2.x} cy={p2.y} r="54" fill="none" stroke={b.accentColor} strokeWidth="3" strokeDasharray="10 6" />
            </g>
          );
        }

        // 5. 코큐토스 브레스 / 절대영도 빙결 파동: 냉기 원뿔 + 얼음 결정
        if (b.vfx === 'cocytus_breath') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                return (
                  <g key={`ice-${i}`}>
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#38bdf8" strokeWidth="16" opacity="0.35" strokeLinecap="round" />
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#bae6fd" strokeWidth="5" strokeLinecap="round" />
                    {/* 6각 얼음 결정 */}
                    <polygon
                      points={`${tp.x},${tp.y - 24} ${tp.x + 20},${tp.y - 12} ${tp.x + 20},${tp.y + 12} ${tp.x},${tp.y + 24} ${tp.x - 20},${tp.y + 12} ${tp.x - 20},${tp.y - 12}`}
                      fill="#0ea5e9"
                      fillOpacity="0.3"
                      stroke="#e0f2fe"
                      strokeWidth="2.5"
                    />
                  </g>
                );
              })}
            </g>
          );
        }

        // 6. 세븐 헤븐즈 / 홀리 애로우 / 에덴즈 자벨린: 7개 성광 구체 + 아군 치유 빛기둥
        if (b.vfx === 'seven_heavens') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {/* 아군 치유 성광 링 */}
              {(b.allies || []).map((a, i) => {
                const ap = hexCenter(a.row, a.col);
                return (
                  <g key={`heal-${i}`}>
                    <ellipse cx={ap.x} cy={ap.y + 12} rx="28" ry="10" fill="none" stroke="#4ade80" strokeWidth="3" />
                    <rect x={ap.x - 16} y={ap.y - 36} width="32" height="50" fill="#fde047" opacity="0.22" rx="12" />
                  </g>
                );
              })}
              {/* 적 타격 성광 구체들 */}
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                return (
                  <g key={`holy-${i}`}>
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#fde047" strokeWidth="5" opacity="0.7" />
                    {[-16, 0, 16].map((ox, k) => (
                      <circle key={k} cx={tp.x + ox} cy={tp.y + (k === 1 ? -14 : 6)} r="8" fill="#fef08a" stroke="#38bdf8" strokeWidth="2" />
                    ))}
                  </g>
                );
              })}
            </g>
          );
        }

        // 7. 포지트론 레이저 / 트라이던트 리볼버: 다중 코어 초고출력 직선 레이저
        if (b.vfx === 'positron_laser') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={b.color} strokeWidth="20" opacity="0.35" strokeLinecap="round" />
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={b.accentColor} strokeWidth="9" opacity="0.85" strokeLinecap="round" />
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                return <circle key={i} cx={tp.x} cy={tp.y} r="22" fill="none" stroke={b.accentColor} strokeWidth="3" />;
              })}
            </g>
          );
        }

        // 8. 로얄 세이버 / 오메가 블레이드: 초대형 성창/성검 광휘 참격
        if (b.vfx === 'royal_saber') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={b.color} strokeWidth="10" strokeLinecap="round" opacity="0.75" />
              <g transform={`translate(${p2.x}, ${p2.y})`}>
                <path d="M -38 0 L 38 0 M 0 -38 L 0 38" stroke="#fef08a" strokeWidth="5" strokeLinecap="round" />
                <circle cx="0" cy="0" r="28" fill="none" stroke={b.accentColor} strokeWidth="3" />
                <circle cx="0" cy="0" r="14" fill="#ffffff" opacity="0.7" />
              </g>
            </g>
          );
        }

        // 9. 자이언트 미사일 / 카오스 플레어 / 더블 임팩트: 다중 탄막 폭발
        if (b.vfx === 'barrage') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                return (
                  <g key={`bar-${i}`}>
                    <path
                      d={`M ${p1.x} ${p1.y} Q ${(p1.x + tp.x) / 2} ${Math.min(p1.y, tp.y) - 35} ${tp.x} ${tp.y}`}
                      stroke={b.accentColor}
                      strokeWidth="3.5"
                      fill="none"
                      strokeDasharray="6 4"
                    />
                    <circle cx={tp.x - 10} cy={tp.y - 8} r="14" fill={b.color} opacity="0.65" />
                    <circle cx={tp.x + 12} cy={tp.y + 8} r="16" fill={b.accentColor} opacity="0.55" />
                    <circle cx={tp.x} cy={tp.y} r="9" fill="#ffffff" opacity="0.85" />
                  </g>
                );
              })}
            </g>
          );
        }

        // 10. 꼬마 번개 / 기가 블래스터: 지그재그 황금 벼락 + 감전 링
        if (b.vfx === 'lightning') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              <path d={buildLightningPath(p1.x, p1.y, p2.x, p2.y)} stroke="#facc15" strokeWidth="7" fill="none" opacity="0.55" strokeLinejoin="round" />
              <path d={buildLightningPath(p1.x, p1.y, p2.x, p2.y)} stroke="#ffffff" strokeWidth="2.8" fill="none" strokeLinejoin="round" />
              <circle cx={p2.x} cy={p2.y} r="24" fill="none" stroke="#fde047" strokeWidth="3" strokeDasharray="5 5" />
            </g>
          );
        }

        // 11. 금강계 만다라 / 범필섬: 황금 결계 마법진
        if (b.vfx === 'mandala') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {(b.allies || []).map((a, i) => {
                const ap = hexCenter(a.row, a.col);
                return (
                  <g key={`man-${i}`}>
                    <circle cx={ap.x} cy={ap.y} r="32" fill="#facc15" fillOpacity="0.16" stroke="#facc15" strokeWidth="2.5" strokeDasharray="8 4" />
                    <circle cx={ap.x} cy={ap.y} r="22" fill="none" stroke="#c084fc" strokeWidth="2" />
                  </g>
                );
              })}
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#c084fc" strokeWidth="5" opacity="0.8" />
            </g>
          );
        }

        // 12. 카타스트로피 캐논 / 얼티밋 플레어: 바이러스 파괴 빔 + 글리치 파편
        if (b.vfx === 'catastrophe') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                return (
                  <g key={`cat-${i}`}>
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#a855f7" strokeWidth="14" opacity="0.45" />
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#f43f5e" strokeWidth="5" />
                    <rect x={tp.x - 22} y={tp.y - 22} width="44" height="44" fill="#7e22ce" fillOpacity="0.32" stroke="#f43f5e" strokeWidth="2.5" transform={`rotate(45 ${tp.x} ${tp.y})`} />
                  </g>
                );
              })}
            </g>
          );
        }

        // 13. 크로스 슬래시 (디멘션 시저 / 펜리르 소드 / 풀 문 블래스터)
        return (
          <g key={b.id} filter="url(#vfx-glow)">
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={b.color} strokeWidth="6" opacity="0.6" />
            <path d={`M ${p2.x - 26} ${p2.y - 22} L ${p2.x + 26} ${p2.y + 22}`} stroke={b.accentColor} strokeWidth="6" strokeLinecap="round" />
            <path d={`M ${p2.x + 26} ${p2.y - 22} L ${p2.x - 26} ${p2.y + 22}`} stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
};
