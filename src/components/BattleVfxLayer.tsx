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
    const jx = (i % 2 === 0 ? 1 : -1) * 14;
    const jy = (i % 2 === 0 ? -1 : 1) * 8;
    pts.push(`L ${x1 + (x2 - x1) * t + jx} ${y1 + (y2 - y1) * t + jy}`);
  }
  pts.push(`L ${x2} ${y2}`);
  return pts.join(' ');
}

export const BattleVfxLayer: React.FC<Props> = ({ beams, width, height, hexCenter }) => {
  return (
    <svg
      width={width}
      height={height}
      className="absolute inset-0 pointer-events-none z-40 overflow-visible"
    >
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
        const straightPath = `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;

        // 1. 일반 근접 공격: 3줄 발톱/참격 + 확장 충격파
        if (b.vfx === 'basic_melee') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              <g transform={`translate(${p2.x}, ${p2.y}) rotate(${angleDeg - 35})`}>
                <path d="M -22 -11 Q 0 -18 22 -7" stroke={b.color} strokeWidth="3.5" fill="none" strokeLinecap="round">
                  <animate attributeName="opacity" values="1;0" dur="0.24s" fill="freeze" />
                </path>
                <path d="M -24 0 Q 0 -7 24 4" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round">
                  <animate attributeName="opacity" values="1;0" dur="0.24s" fill="freeze" />
                </path>
                <path d="M -18 11 Q 0 5 18 15" stroke={b.accentColor} strokeWidth="3" fill="none" strokeLinecap="round">
                  <animate attributeName="opacity" values="1;0" dur="0.24s" fill="freeze" />
                </path>
              </g>
              <circle cx={p2.x} cy={p2.y} r="8" fill="none" stroke={b.accentColor} strokeWidth="3">
                <animate attributeName="r" values="6;26" dur="0.24s" fill="freeze" />
                <animate attributeName="opacity" values="0.9;0" dur="0.24s" fill="freeze" />
              </circle>
            </g>
          );
        }

        // 2. 일반 원거리 공격: 투사체가 시전자 -> 적으로 실제 비행 후 착탄 폭발!
        if (b.vfx === 'basic_ranged') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {/* 희미한 비행 궤적 */}
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={b.color} strokeWidth="2" strokeDasharray="5 5" opacity="0.35">
                <animate attributeName="opacity" values="0.45;0" dur="0.25s" fill="freeze" />
              </line>
              {/* 실제 날아가는 에너지 볼트 */}
              <g>
                <animateMotion dur="0.19s" fill="freeze" path={straightPath} />
                <circle cx="0" cy="0" r="8" fill={b.color} />
                <circle cx="0" cy="0" r="4" fill="#ffffff" />
              </g>
              {/* 착탄 스파크 */}
              <circle cx={p2.x} cy={p2.y} r="4" fill="none" stroke={b.accentColor} strokeWidth="3" opacity="0">
                <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.65;0.75;1" dur="0.28s" fill="freeze" />
                <animate attributeName="r" values="4;20" begin="0.16s" dur="0.14s" fill="freeze" />
              </circle>
            </g>
          );
        }

        // 3. ★ 오메가몬 전용: 가루루 캐논(절대영도 빔) + 그레이 소드(화염 X참격) 이중 필살기!
        if (b.vfx === 'omnimon_dual') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {targets.map((t, idx) => {
                const tp = hexCenter(t.row, t.col);
                const tPath = `M ${p1.x} ${p1.y} L ${tp.x} ${tp.y}`;
                return (
                  <g key={`omni-${idx}`}>
                    {/* 가루루 캐논: 절대영도 빔 + 비행 포탄 */}
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#38bdf8" strokeWidth="16" strokeLinecap="round" opacity="0.5">
                      <animate attributeName="stroke-width" values="4;18;6" dur="0.46s" fill="freeze" />
                      <animate attributeName="opacity" values="0.8;0.6;0" dur="0.48s" fill="freeze" />
                    </line>
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#ffffff" strokeWidth="5" strokeLinecap="round">
                      <animate attributeName="opacity" values="1;0.8;0" dur="0.46s" fill="freeze" />
                    </line>
                    <circle cx="0" cy="0" r="12" fill="#e0f2fe">
                      <animateMotion dur="0.22s" fill="freeze" path={tPath} />
                    </circle>
                    {/* 그레이 소드: 화염 X자 참격 + 폭발 링 */}
                    <path d={`M ${tp.x - 34} ${tp.y - 34} L ${tp.x + 34} ${tp.y + 34}`} stroke="#f97316" strokeWidth="9" strokeLinecap="round">
                      <animate attributeName="opacity" values="0;1;0" keyTimes="0;0.35;1" dur="0.48s" fill="freeze" />
                    </path>
                    <path d={`M ${tp.x + 34} ${tp.y - 34} L ${tp.x - 34} ${tp.y + 34}`} stroke="#fde047" strokeWidth="7" strokeLinecap="round">
                      <animate attributeName="opacity" values="0;1;0" keyTimes="0;0.4;1" dur="0.48s" fill="freeze" />
                    </path>
                    <circle cx={tp.x} cy={tp.y} r="14" fill="none" stroke="#facc15" strokeWidth="4">
                      <animate attributeName="r" values="12;52" dur="0.45s" fill="freeze" />
                      <animate attributeName="opacity" values="1;0" dur="0.45s" fill="freeze" />
                    </circle>
                  </g>
                );
              })}
            </g>
          );
        }

        // 4. 테라 광선 / 가이아 포스 제로 / 글로리어스 버스트: 거대 화염구 비행 투하 -> 대폭발!
        if (b.vfx === 'terra_force') {
          const arcPath = `M ${p1.x} ${p1.y - 26} Q ${(p1.x + p2.x) / 2} ${Math.min(p1.y, p2.y) - 65} ${p2.x} ${p2.y}`;
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {/* 날아가는 거대 태양구 */}
              <g>
                <animateMotion dur="0.26s" fill="freeze" path={arcPath} />
                <circle cx="0" cy="0" r="22" fill={b.color} opacity="0.9" />
                <circle cx="0" cy="0" r="13" fill={b.accentColor} />
                <circle cx="0" cy="0" r="6" fill="#ffffff" />
              </g>
              {/* 착탄 대폭발 링 */}
              <circle cx={p2.x} cy={p2.y} r="10" fill={b.color} opacity="0">
                <animate attributeName="opacity" values="0;0;0.55;0" keyTimes="0;0.48;0.6;1" dur="0.5s" fill="freeze" />
                <animate attributeName="r" values="12;60" begin="0.23s" dur="0.26s" fill="freeze" />
              </circle>
              <circle cx={p2.x} cy={p2.y} r="8" fill="none" stroke={b.accentColor} strokeWidth="5" opacity="0">
                <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.48;0.58;1" dur="0.5s" fill="freeze" />
                <animate attributeName="r" values="10;68" begin="0.23s" dur="0.26s" fill="freeze" />
              </circle>
            </g>
          );
        }

        // 5. 코큐토스 브레스: 냉기 구체 비행 + 빙결 결정 확장
        if (b.vfx === 'cocytus_breath') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                const tPath = `M ${p1.x} ${p1.y} L ${tp.x} ${tp.y}`;
                return (
                  <g key={`ice-${i}`}>
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#38bdf8" strokeWidth="14" opacity="0.4" strokeLinecap="round">
                      <animate attributeName="opacity" values="0.55;0" dur="0.46s" fill="freeze" />
                    </line>
                    <g>
                      <animateMotion dur="0.22s" fill="freeze" path={tPath} />
                      <circle cx="0" cy="0" r="11" fill="#38bdf8" />
                      <circle cx="0" cy="0" r="6" fill="#ffffff" />
                    </g>
                    <polygon
                      points={`${tp.x},${tp.y - 28} ${tp.x + 24},${tp.y - 14} ${tp.x + 24},${tp.y + 14} ${tp.x},${tp.y + 28} ${tp.x - 24},${tp.y + 14} ${tp.x - 24},${tp.y - 14}`}
                      fill="#0ea5e9"
                      fillOpacity="0.35"
                      stroke="#e0f2fe"
                      strokeWidth="3"
                    >
                      <animate attributeName="opacity" values="0;1;0" keyTimes="0;0.45;1" dur="0.48s" fill="freeze" />
                    </polygon>
                  </g>
                );
              })}
            </g>
          );
        }

        // 6. 세븐 헤븐즈 / 홀리 애로우: 성광 구체 곡선 비행 + 아군 치유 빛기둥
        if (b.vfx === 'seven_heavens') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {(b.allies || []).map((a, i) => {
                const ap = hexCenter(a.row, a.col);
                return (
                  <g key={`heal-${i}`}>
                    <ellipse cx={ap.x} cy={ap.y + 12} rx="30" ry="11" fill="none" stroke="#4ade80" strokeWidth="3.5">
                      <animate attributeName="opacity" values="1;0" dur="0.48s" fill="freeze" />
                    </ellipse>
                    <rect x={ap.x - 18} y={ap.y - 42} width="36" height="58" fill="#fde047" opacity="0.28" rx="14">
                      <animate attributeName="opacity" values="0.35;0" dur="0.48s" fill="freeze" />
                    </rect>
                  </g>
                );
              })}
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                const cPath1 = `M ${p1.x} ${p1.y} Q ${(p1.x + tp.x) / 2 - 26} ${(p1.y + tp.y) / 2 - 30} ${tp.x} ${tp.y}`;
                const cPath2 = `M ${p1.x} ${p1.y} Q ${(p1.x + tp.x) / 2 + 26} ${(p1.y + tp.y) / 2 - 30} ${tp.x} ${tp.y}`;
                return (
                  <g key={`holy-${i}`}>
                    <circle cx="0" cy="0" r="9" fill="#fef08a" stroke="#38bdf8" strokeWidth="2.5">
                      <animateMotion dur="0.24s" fill="freeze" path={cPath1} />
                    </circle>
                    <circle cx="0" cy="0" r="9" fill="#fef08a" stroke="#38bdf8" strokeWidth="2.5">
                      <animateMotion dur="0.28s" fill="freeze" path={cPath2} />
                    </circle>
                    <circle cx={tp.x} cy={tp.y} r="10" fill="none" stroke="#fde047" strokeWidth="4" opacity="0">
                      <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.5;0.6;1" dur="0.48s" fill="freeze" />
                      <animate attributeName="r" values="10;38" begin="0.22s" dur="0.24s" fill="freeze" />
                    </circle>
                  </g>
                );
              })}
            </g>
          );
        }

        // 7. 포지트론 레이저: 초고출력 관통 빔
        if (b.vfx === 'positron_laser') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={b.color} strokeWidth="24" opacity="0.45" strokeLinecap="round">
                <animate attributeName="stroke-width" values="6;26;4" dur="0.45s" fill="freeze" />
                <animate attributeName="opacity" values="0.7;0" dur="0.45s" fill="freeze" />
              </line>
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={b.accentColor} strokeWidth="10" strokeLinecap="round">
                <animate attributeName="opacity" values="1;0" dur="0.45s" fill="freeze" />
              </line>
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#ffffff" strokeWidth="4" strokeLinecap="round">
                <animate attributeName="opacity" values="1;0" dur="0.42s" fill="freeze" />
              </line>
            </g>
          );
        }

        // 8. 로얄 세이버 / 오메가 블레이드
        if (b.vfx === 'royal_saber') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={b.color} strokeWidth="12" strokeLinecap="round">
                <animate attributeName="opacity" values="0.9;0" dur="0.45s" fill="freeze" />
              </line>
              <g transform={`translate(${p2.x}, ${p2.y})`}>
                <path d="M -42 0 L 42 0 M 0 -42 L 0 42" stroke="#fef08a" strokeWidth="6" strokeLinecap="round">
                  <animate attributeName="opacity" values="1;0" dur="0.46s" fill="freeze" />
                </path>
                <circle cx="0" cy="0" r="14" fill="none" stroke={b.accentColor} strokeWidth="4">
                  <animate attributeName="r" values="14;46" dur="0.44s" fill="freeze" />
                  <animate attributeName="opacity" values="1;0" dur="0.44s" fill="freeze" />
                </circle>
              </g>
            </g>
          );
        }

        // 9. 자이언트 미사일 / 카오스 플레어: 다중 유도 미사일 비행 -> 연쇄 폭발
        if (b.vfx === 'barrage') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                const mPath = `M ${p1.x} ${p1.y} Q ${(p1.x + tp.x) / 2 + (i % 2 === 0 ? -35 : 35)} ${Math.min(p1.y, tp.y) - 45} ${tp.x} ${tp.y}`;
                return (
                  <g key={`bar-${i}`}>
                    <g>
                      <animateMotion dur="0.24s" fill="freeze" path={mPath} />
                      <circle cx="0" cy="0" r="9" fill={b.color} />
                      <circle cx="0" cy="0" r="4" fill="#ffffff" />
                    </g>
                    <circle cx={tp.x} cy={tp.y} r="10" fill={b.accentColor} opacity="0">
                      <animate attributeName="opacity" values="0;0;0.8;0" keyTimes="0;0.45;0.55;1" dur="0.46s" fill="freeze" />
                      <animate attributeName="r" values="10;38" begin="0.22s" dur="0.24s" fill="freeze" />
                    </circle>
                  </g>
                );
              })}
            </g>
          );
        }

        // 10. 꼬마 번개 / 기가 블래스터: 지그재그 황금 벼락
        if (b.vfx === 'lightning') {
          const bolt = buildLightningPath(p1.x, p1.y, p2.x, p2.y);
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              <path d={bolt} stroke="#facc15" strokeWidth="9" fill="none" strokeLinejoin="round">
                <animate attributeName="opacity" values="1;0.3;1;0" dur="0.42s" fill="freeze" />
              </path>
              <path d={bolt} stroke="#ffffff" strokeWidth="3.5" fill="none" strokeLinejoin="round">
                <animate attributeName="opacity" values="1;0" dur="0.42s" fill="freeze" />
              </path>
              <circle cx={p2.x} cy={p2.y} r="12" fill="none" stroke="#fde047" strokeWidth="3.5" strokeDasharray="6 4">
                <animate attributeName="r" values="10;36" dur="0.42s" fill="freeze" />
                <animate attributeName="opacity" values="1;0" dur="0.42s" fill="freeze" />
              </circle>
            </g>
          );
        }

        // 11. 금강계 만다라 / 범필섬
        if (b.vfx === 'mandala') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {(b.allies || []).map((a, i) => {
                const ap = hexCenter(a.row, a.col);
                return (
                  <g key={`man-${i}`}>
                    <circle cx={ap.x} cy={ap.y} r="34" fill="#facc15" fillOpacity="0.2" stroke="#facc15" strokeWidth="3" strokeDasharray="8 4">
                      <animate attributeName="opacity" values="1;0" dur="0.48s" fill="freeze" />
                    </circle>
                  </g>
                );
              })}
              <g>
                <animateMotion dur="0.22s" fill="freeze" path={straightPath} />
                <circle cx="0" cy="0" r="8" fill="#c084fc" />
              </g>
            </g>
          );
        }

        // 12. 카타스트로피 캐논 / 얼티밋 플레어
        if (b.vfx === 'catastrophe') {
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                return (
                  <g key={`cat-${i}`}>
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#a855f7" strokeWidth="16" opacity="0.55">
                      <animate attributeName="opacity" values="0.8;0" dur="0.46s" fill="freeze" />
                    </line>
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#f43f5e" strokeWidth="6">
                      <animate attributeName="opacity" values="1;0" dur="0.46s" fill="freeze" />
                    </line>
                    <rect x={tp.x - 26} y={tp.y - 26} width="52" height="52" fill="#7e22ce" fillOpacity="0.4" stroke="#f43f5e" strokeWidth="3" transform={`rotate(45 ${tp.x} ${tp.y})`}>
                      <animate attributeName="opacity" values="1;0" dur="0.46s" fill="freeze" />
                    </rect>
                  </g>
                );
              })}
            </g>
          );
        }

        // 13. 크로스 슬래시
        return (
          <g key={b.id} filter="url(#vfx-glow)">
            <path d={`M ${p2.x - 32} ${p2.y - 26} L ${p2.x + 32} ${p2.y + 26}`} stroke={b.accentColor} strokeWidth="7" strokeLinecap="round">
              <animate attributeName="opacity" values="1;0" dur="0.42s" fill="freeze" />
            </path>
            <path d={`M ${p2.x + 32} ${p2.y - 26} L ${p2.x - 32} ${p2.y + 26}`} stroke="#ffffff" strokeWidth="5" strokeLinecap="round">
              <animate attributeName="opacity" values="1;0" dur="0.42s" fill="freeze" />
            </path>
          </g>
        );
      })}
    </svg>
  );
};
