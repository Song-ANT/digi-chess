import React, { useEffect, useState } from 'react';
import { BeamEffect } from '../types/game';

interface Props {
  beams: BeamEffect[];
  width: number;
  height: number;
  hexCenter: (row: number, col: number) => { x: number; y: number };
}

function buildLightningPath(x1: number, y1: number, x2: number, y2: number, seed: number): string {
  const pts = [`M ${x1} ${y1}`];
  const steps = 5;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sign = (i + seed) % 2 === 0 ? 1 : -1;
    const jx = sign * 15;
    const jy = -sign * 9;
    pts.push(`L ${x1 + (x2 - x1) * t + jx} ${y1 + (y2 - y1) * t + jy}`);
  }
  pts.push(`L ${x2} ${y2}`);
  return pts.join(' ');
}

function quadBezier(
  t: number,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number
) {
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}

export const BattleVfxLayer: React.FC<Props> = ({ beams, width, height, hexCenter }) => {
  const [now, setNow] = useState(() => Date.now());

  // 60fps smooth projectile flight & explosion interpolation (only runs while beams exist)
  useEffect(() => {
    if (beams.length === 0) return;
    let raf = 0;
    const loop = () => {
      setNow(Date.now());
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [beams.length > 0]);

  if (beams.length === 0) return null;

  return (
    <svg
      width={width}
      height={height}
      className="absolute inset-0 pointer-events-none z-40 overflow-visible"
    >
      <defs>
        <filter id="vfx-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {beams.map((b, bIdx) => {
        const dur = b.isSkill ? 620 : 320;
        const p = Math.max(0, Math.min(1, (now - b.createdAt) / dur));
        const fadeOut = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;

        const p1 = hexCenter(b.fromRow, b.fromCol);
        const p2 = hexCenter(b.toRow, b.toCol);
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        const targets = b.targets && b.targets.length > 0 ? b.targets : [{ row: b.toRow, col: b.toCol }];

        // 1. 일반 근접 공격: 3줄 발톱/참격 + 확장 충격파
        if (b.vfx === 'basic_melee') {
          const ringR = 8 + p * 22;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={1 - p * 0.85}>
              <g transform={`translate(${p2.x}, ${p2.y}) rotate(${angleDeg - 35}) scale(${0.7 + p * 0.55})`}>
                <path d="M -22 -11 Q 0 -18 22 -7" stroke={b.color} strokeWidth="4" fill="none" strokeLinecap="round" />
                <path d="M -24 0 Q 0 -7 24 4" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round" />
                <path d="M -18 11 Q 0 5 18 15" stroke={b.accentColor} strokeWidth="3" fill="none" strokeLinecap="round" />
              </g>
              <circle cx={p2.x} cy={p2.y} r={ringR} fill="none" stroke={b.accentColor} strokeWidth="3" />
            </g>
          );
        }

        // 2. 일반 원거리 공격: 투사체가 시전자 -> 적으로 60fps 실제 비행 후 착탄 폭발!
        if (b.vfx === 'basic_ranged') {
          const flyT = Math.min(1, p / 0.68);
          const bx = p1.x + dx * flyT;
          const by = p1.y + dy * flyT;
          const tailT = Math.max(0, flyT - 0.25);
          const tx = p1.x + dx * tailT;
          const ty = p1.y + dy * tailT;
          const hitP = p > 0.6 ? (p - 0.6) / 0.4 : 0;

          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {flyT < 1 && (
                <>
                  <line x1={tx} y1={ty} x2={bx} y2={by} stroke={b.color} strokeWidth="5" strokeLinecap="round" opacity="0.7" />
                  <circle cx={bx} cy={by} r="8" fill={b.color} />
                  <circle cx={bx} cy={by} r="4" fill="#ffffff" />
                </>
              )}
              {hitP > 0 && (
                <g opacity={1 - hitP}>
                  <circle cx={p2.x} cy={p2.y} r={6 + hitP * 20} fill="none" stroke={b.accentColor} strokeWidth="3.5" />
                  <circle cx={p2.x} cy={p2.y} r={4 + hitP * 10} fill={b.color} opacity="0.5" />
                </g>
              )}
            </g>
          );
        }

        // 3. ★ 오메가몬 전용: 가루루 캐논(절대영도 빔) + 그레이 소드(화염 X참격) 이중 필살기!
        if (b.vfx === 'omnimon_dual') {
          const flyT = Math.min(1, p / 0.45);
          const boomP = p > 0.35 ? Math.min(1, (p - 0.35) / 0.65) : 0;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              {targets.map((t, idx) => {
                const tp = hexCenter(t.row, t.col);
                const bx = p1.x + (tp.x - p1.x) * flyT;
                const by = p1.y + (tp.y - p1.y) * flyT;
                return (
                  <g key={`omni-${idx}`}>
                    {/* 가루루 캐논 빔 */}
                    <line x1={p1.x} y1={p1.y} x2={bx} y2={by} stroke="#38bdf8" strokeWidth={18 * (1 - p * 0.4)} strokeLinecap="round" opacity="0.65" />
                    <line x1={p1.x} y1={p1.y} x2={bx} y2={by} stroke="#ffffff" strokeWidth="6" strokeLinecap="round" />
                    {flyT < 1 && <circle cx={bx} cy={by} r="13" fill="#e0f2fe" />}
                    {/* 그레이 소드 화염 X참격 + 이중 폭발 */}
                    {boomP > 0 && (
                      <g opacity={1 - boomP * 0.7}>
                        <path
                          d={`M ${tp.x - 36 * boomP} ${tp.y - 36 * boomP} L ${tp.x + 36 * boomP} ${tp.y + 36 * boomP}`}
                          stroke="#f97316"
                          strokeWidth="10"
                          strokeLinecap="round"
                        />
                        <path
                          d={`M ${tp.x + 36 * boomP} ${tp.y - 36 * boomP} L ${tp.x - 36 * boomP} ${tp.y + 36 * boomP}`}
                          stroke="#fde047"
                          strokeWidth="7"
                          strokeLinecap="round"
                        />
                        <circle cx={tp.x} cy={tp.y} r={14 + boomP * 44} fill="none" stroke="#facc15" strokeWidth="4" />
                        <circle cx={tp.x} cy={tp.y} r={10 + boomP * 28} fill="#38bdf8" opacity="0.35" />
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          );
        }

        // 4. 테라 광선 / 가이아 포스 제로 / 글로리어스 버스트: 거대 태양구 포물선 투하 -> 대폭발!
        if (b.vfx === 'terra_force') {
          const flyT = Math.min(1, p / 0.52);
          const cx = (p1.x + p2.x) / 2;
          const cy = Math.min(p1.y, p2.y) - 70;
          const pos = quadBezier(flyT, p1.x, p1.y - 24, cx, cy, p2.x, p2.y);
          const boomP = p > 0.48 ? (p - 0.48) / 0.52 : 0;

          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {flyT < 1 && (
                <g>
                  <circle cx={pos.x} cy={pos.y} r={16 + flyT * 10} fill={b.color} opacity="0.95" />
                  <circle cx={pos.x} cy={pos.y} r={10 + flyT * 5} fill={b.accentColor} />
                  <circle cx={pos.x} cy={pos.y} r="6" fill="#ffffff" />
                </g>
              )}
              {boomP > 0 && (
                <g opacity={1 - boomP * 0.85}>
                  <circle cx={p2.x} cy={p2.y} r={14 + boomP * 58} fill={b.color} opacity="0.45" />
                  <circle cx={p2.x} cy={p2.y} r={10 + boomP * 40} fill={b.accentColor} opacity="0.65" />
                  <circle cx={p2.x} cy={p2.y} r={16 + boomP * 66} fill="none" stroke={b.accentColor} strokeWidth="5" strokeDasharray="12 6" />
                </g>
              )}
            </g>
          );
        }

        // 5. 코큐토스 브레스: 냉기 구체 비행 + 빙결 결정 폭발
        if (b.vfx === 'cocytus_breath') {
          const flyT = Math.min(1, p / 0.5);
          const iceP = p > 0.42 ? (p - 0.42) / 0.58 : 0;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                const bx = p1.x + (tp.x - p1.x) * flyT;
                const by = p1.y + (tp.y - p1.y) * flyT;
                const r = 12 + iceP * 22;
                return (
                  <g key={`ice-${i}`}>
                    <line x1={p1.x} y1={p1.y} x2={bx} y2={by} stroke="#38bdf8" strokeWidth="14" opacity="0.45" strokeLinecap="round" />
                    <line x1={p1.x} y1={p1.y} x2={bx} y2={by} stroke="#e0f2fe" strokeWidth="5" strokeLinecap="round" />
                    <circle cx={bx} cy={by} r="10" fill="#bae6fd" />
                    {iceP > 0 && (
                      <polygon
                        points={`${tp.x},${tp.y - r} ${tp.x + r * 0.86},${tp.y - r * 0.5} ${tp.x + r * 0.86},${tp.y + r * 0.5} ${tp.x},${tp.y + r} ${tp.x - r * 0.86},${tp.y + r * 0.5} ${tp.x - r * 0.86},${tp.y - r * 0.5}`}
                        fill="#0ea5e9"
                        fillOpacity="0.38"
                        stroke="#e0f2fe"
                        strokeWidth="3"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          );
        }

        // 6. 세븐 헤븐즈 / 홀리 애로우: 성광 구체 곡선 비행 + 아군 치유 빛기둥
        if (b.vfx === 'seven_heavens') {
          const flyT = Math.min(1, p / 0.55);
          const boomP = p > 0.5 ? (p - 0.5) / 0.5 : 0;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              {(b.allies || []).map((a, i) => {
                const ap = hexCenter(a.row, a.col);
                return (
                  <g key={`heal-${i}`}>
                    <ellipse cx={ap.x} cy={ap.y + 12} rx={22 + p * 12} ry="10" fill="none" stroke="#4ade80" strokeWidth="3.5" />
                    <rect x={ap.x - 18} y={ap.y - 44} width="36" height="60" fill="#fde047" opacity={0.35 * (1 - p * 0.6)} rx="14" />
                  </g>
                );
              })}
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                const o1 = quadBezier(flyT, p1.x, p1.y, (p1.x + tp.x) / 2 - 30, Math.min(p1.y, tp.y) - 35, tp.x, tp.y);
                const o2 = quadBezier(flyT, p1.x, p1.y, (p1.x + tp.x) / 2 + 30, Math.min(p1.y, tp.y) - 35, tp.x, tp.y);
                return (
                  <g key={`holy-${i}`}>
                    {flyT < 1 && (
                      <>
                        <circle cx={o1.x} cy={o1.y} r="9" fill="#fef08a" stroke="#38bdf8" strokeWidth="2.5" />
                        <circle cx={o2.x} cy={o2.y} r="9" fill="#fef08a" stroke="#38bdf8" strokeWidth="2.5" />
                      </>
                    )}
                    {boomP > 0 && (
                      <circle cx={tp.x} cy={tp.y} r={10 + boomP * 34} fill="none" stroke="#fde047" strokeWidth="4.5" opacity={1 - boomP} />
                    )}
                  </g>
                );
              })}
            </g>
          );
        }

        // 7. 포지트론 레이저: 초고출력 관통 빔
        if (b.vfx === 'positron_laser') {
          const ext = Math.min(1, p / 0.35);
          const ex = p1.x + dx * ext;
          const ey = p1.y + dy * ext;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              <line x1={p1.x} y1={p1.y} x2={ex} y2={ey} stroke={b.color} strokeWidth={24 * (1 - p * 0.35)} opacity="0.5" strokeLinecap="round" />
              <line x1={p1.x} y1={p1.y} x2={ex} y2={ey} stroke={b.accentColor} strokeWidth="10" strokeLinecap="round" />
              <line x1={p1.x} y1={p1.y} x2={ex} y2={ey} stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
              {ext >= 1 && <circle cx={p2.x} cy={p2.y} r={14 + p * 30} fill="none" stroke={b.accentColor} strokeWidth="4" />}
            </g>
          );
        }

        // 8. 로얄 세이버 / 오메가 블레이드
        if (b.vfx === 'royal_saber') {
          const s = 0.5 + p * 0.9;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={b.color} strokeWidth="11" strokeLinecap="round" opacity="0.7" />
              <g transform={`translate(${p2.x}, ${p2.y}) scale(${s})`}>
                <path d="M -38 0 L 38 0 M 0 -38 L 0 38" stroke="#fef08a" strokeWidth="6" strokeLinecap="round" />
                <circle cx="0" cy="0" r="28" fill="none" stroke={b.accentColor} strokeWidth="4" />
              </g>
            </g>
          );
        }

        // 9. 자이언트 미사일 / 카오스 플레어: 다중 유도 미사일 비행 -> 연쇄 폭발
        if (b.vfx === 'barrage') {
          const flyT = Math.min(1, p / 0.55);
          const boomP = p > 0.5 ? (p - 0.5) / 0.5 : 0;
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                const pos = quadBezier(
                  flyT,
                  p1.x,
                  p1.y,
                  (p1.x + tp.x) / 2 + (i % 2 === 0 ? -40 : 40),
                  Math.min(p1.y, tp.y) - 50,
                  tp.x,
                  tp.y
                );
                return (
                  <g key={`bar-${i}`}>
                    {flyT < 1 && (
                      <>
                        <circle cx={pos.x} cy={pos.y} r="9" fill={b.color} />
                        <circle cx={pos.x} cy={pos.y} r="4.5" fill="#ffffff" />
                      </>
                    )}
                    {boomP > 0 && (
                      <g opacity={1 - boomP}>
                        <circle cx={tp.x} cy={tp.y} r={10 + boomP * 38} fill={b.accentColor} opacity="0.6" />
                        <circle cx={tp.x} cy={tp.y} r={8 + boomP * 44} fill="none" stroke="#ffffff" strokeWidth="3" />
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          );
        }

        // 10. 꼬마 번개 / 기가 블래스터: 지그재그 황금 벼락
        if (b.vfx === 'lightning') {
          const seed = Math.floor(p * 6) + bIdx;
          const bolt = buildLightningPath(p1.x, p1.y, p2.x, p2.y, seed);
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              <path d={bolt} stroke="#facc15" strokeWidth="10" fill="none" strokeLinejoin="round" opacity="0.75" />
              <path d={bolt} stroke="#ffffff" strokeWidth="3.5" fill="none" strokeLinejoin="round" />
              <circle cx={p2.x} cy={p2.y} r={12 + p * 28} fill="none" stroke="#fde047" strokeWidth="3.5" strokeDasharray="6 4" />
            </g>
          );
        }

        // 11. 금강계 만다라 / 범필섬
        if (b.vfx === 'mandala') {
          const flyT = Math.min(1, p / 0.6);
          const bx = p1.x + dx * flyT;
          const by = p1.y + dy * flyT;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              {(b.allies || []).map((a, i) => {
                const ap = hexCenter(a.row, a.col);
                return (
                  <g key={`man-${i}`} transform={`translate(${ap.x}, ${ap.y}) rotate(${p * 90})`}>
                    <circle cx="0" cy="0" r={26 + p * 12} fill="#facc15" fillOpacity="0.2" stroke="#facc15" strokeWidth="3" strokeDasharray="8 4" />
                  </g>
                );
              })}
              <circle cx={bx} cy={by} r="9" fill="#c084fc" />
            </g>
          );
        }

        // 12. 카타스트로피 캐논 / 얼티밋 플레어
        if (b.vfx === 'catastrophe') {
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                const r = 18 + p * 28;
                return (
                  <g key={`cat-${i}`}>
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#a855f7" strokeWidth="16" opacity="0.55" />
                    <line x1={p1.x} y1={p1.y} x2={tp.x} y2={tp.y} stroke="#f43f5e" strokeWidth="6" />
                    <rect
                      x={tp.x - r}
                      y={tp.y - r}
                      width={r * 2}
                      height={r * 2}
                      fill="#7e22ce"
                      fillOpacity="0.35"
                      stroke="#f43f5e"
                      strokeWidth="3.5"
                      transform={`rotate(${45 + p * 45} ${tp.x} ${tp.y})`}
                    />
                  </g>
                );
              })}
            </g>
          );
        }

        // 13. 크로스 슬래시
        const sLen = 20 + p * 22;
        return (
          <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
            <path d={`M ${p2.x - sLen} ${p2.y - sLen * 0.8} L ${p2.x + sLen} ${p2.y + sLen * 0.8}`} stroke={b.accentColor} strokeWidth="8" strokeLinecap="round" />
            <path d={`M ${p2.x + sLen} ${p2.y - sLen * 0.8} L ${p2.x - sLen} ${p2.y + sLen * 0.8}`} stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
};
