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
  const steps = 6;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sign = (i + seed) % 2 === 0 ? 1 : -1;
    const jx = sign * 16;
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

  const currentNow = Math.max(now, Date.now());

  return (
    <svg
      width={width}
      height={height}
      className="absolute inset-0 pointer-events-none z-40 overflow-visible"
    >
      <defs>
        <filter id="vfx-glow" x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur stdDeviation="3.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {beams.map((b, bIdx) => {
        const dur = b.isSkill ? 860 : 400;
        const p = Math.max(0, Math.min(1, (currentNow - b.createdAt) / dur));
        const fadeOut = p > 0.78 ? Math.max(0, 1 - (p - 0.78) / 0.22) : 1;

        const p1 = hexCenter(b.fromRow, b.fromCol);
        const p2 = hexCenter(b.toRow, b.toCol);
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
        const targets = b.targets && b.targets.length > 0 ? b.targets : [{ row: b.toRow, col: b.toCol }];

        // 1. 일반 근접 공격: 빠른 충격파 + 3줄 발톱 할퀴기
        if (b.vfx === 'basic_melee') {
          const slashP = Math.min(1, p / 0.65);
          const ringR = 8 + p * 26;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={1 - p * 0.85}>
              <g transform={`translate(${p2.x}, ${p2.y}) rotate(${angleDeg - 35}) scale(${0.6 + slashP * 0.65})`}>
                <path d="M -24 -12 Q 0 -20 24 -8" stroke={b.color} strokeWidth="4.5" fill="none" strokeLinecap="round" />
                <path d="M -26 0 Q 0 -8 26 4" stroke="#ffffff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                <path d="M -20 12 Q 0 5 20 16" stroke={b.accentColor} strokeWidth="3.5" fill="none" strokeLinecap="round" />
              </g>
              <circle cx={p2.x} cy={p2.y} r={ringR} fill="none" stroke={b.accentColor} strokeWidth="3" />
            </g>
          );
        }

        // 2. 일반 원거리 공격: 발광 꼬리가 달린 투사체가 시전자 -> 적으로 선명하게 비행 후 착탄!
        if (b.vfx === 'basic_ranged') {
          const flyT = Math.min(1, p / 0.68);
          const bx = p1.x + dx * flyT;
          const by = p1.y + dy * flyT;
          const tailT = Math.max(0, flyT - 0.32);
          const tx = p1.x + dx * tailT;
          const ty = p1.y + dy * tailT;
          const hitP = p > 0.64 ? (p - 0.64) / 0.36 : 0;

          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {flyT < 1 && (
                <>
                  <line x1={tx} y1={ty} x2={bx} y2={by} stroke={b.color} strokeWidth="7" strokeLinecap="round" opacity="0.55" />
                  <line x1={tx} y1={ty} x2={bx} y2={by} stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.9" />
                  <circle cx={bx} cy={by} r="9" fill={b.color} />
                  <circle cx={bx} cy={by} r="4.5" fill="#ffffff" />
                </>
              )}
              {hitP > 0 && (
                <g opacity={1 - hitP}>
                  <circle cx={p2.x} cy={p2.y} r={8 + hitP * 22} fill="none" stroke={b.accentColor} strokeWidth="3.5" />
                  <circle cx={p2.x} cy={p2.y} r={5 + hitP * 12} fill={b.color} opacity="0.55" />
                </g>
              )}
            </g>
          );
        }

        // 3. ★ 오메가몬 이중 필살기: 가루루 캐논(비행 빙결 포탄+빔) + 그레이 소드(비행 화염 검기+X참격)
        if (b.vfx === 'omnimon_dual') {
          const flyT = Math.min(1, p / 0.52);
          const boomP = p > 0.45 ? Math.min(1, (p - 0.45) / 0.55) : 0;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              {targets.map((t, idx) => {
                const tp = hexCenter(t.row, t.col);
                const bx = p1.x + (tp.x - p1.x) * flyT;
                const by = p1.y + (tp.y - p1.y) * flyT;
                const arcPos = quadBezier(
                  flyT,
                  p1.x,
                  p1.y - 16,
                  (p1.x + tp.x) / 2 - 42,
                  Math.min(p1.y, tp.y) - 55,
                  tp.x,
                  tp.y
                );
                return (
                  <g key={`omni-${idx}`}>
                    {/* 가루루 캐논: 푸른 에너지 포탄 + 빔 */}
                    <line x1={p1.x} y1={p1.y} x2={bx} y2={by} stroke="#38bdf8" strokeWidth="14" strokeLinecap="round" opacity="0.55" />
                    <line x1={p1.x} y1={p1.y} x2={bx} y2={by} stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
                    {flyT < 1 && (
                      <>
                        <circle cx={bx} cy={by} r="14" fill="#38bdf8" />
                        <circle cx={bx} cy={by} r="7" fill="#ffffff" />
                        {/* 그레이 소드 화염구 비행 */}
                        <circle cx={arcPos.x} cy={arcPos.y} r="13" fill="#f97316" />
                        <circle cx={arcPos.x} cy={arcPos.y} r="6" fill="#fef08a" />
                      </>
                    )}
                    {boomP > 0 && (
                      <g opacity={1 - boomP * 0.65}>
                        <path
                          d={`M ${tp.x - 40 * boomP} ${tp.y - 40 * boomP} L ${tp.x + 40 * boomP} ${tp.y + 40 * boomP}`}
                          stroke="#f97316"
                          strokeWidth="10"
                          strokeLinecap="round"
                        />
                        <path
                          d={`M ${tp.x + 40 * boomP} ${tp.y - 40 * boomP} L ${tp.x - 40 * boomP} ${tp.y + 40 * boomP}`}
                          stroke="#fde047"
                          strokeWidth="7"
                          strokeLinecap="round"
                        />
                        <circle cx={tp.x} cy={tp.y} r={16 + boomP * 48} fill="none" stroke="#facc15" strokeWidth="4.5" />
                        <circle cx={tp.x} cy={tp.y} r={12 + boomP * 32} fill="#38bdf8" opacity="0.35" />
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          );
        }

        // 4. 테라 광선 / 가이아 포스 제로 / 글로리어스 버스트: 머리 위 응축 -> 높은 포물선 투하 비행 -> 화염 대폭발!
        if (b.vfx === 'terra_force') {
          const chargeT = Math.min(1, p / 0.22);
          const flyT = p <= 0.22 ? 0 : Math.min(1, (p - 0.22) / 0.42);
          const boomP = p > 0.62 ? (p - 0.62) / 0.38 : 0;

          const startX = p1.x;
          const startY = p1.y - 36;
          const ctrlX = (startX + p2.x) / 2;
          const ctrlY = Math.min(startY, p2.y) - 95;
          const pos = quadBezier(flyT, startX, startY, ctrlX, ctrlY, p2.x, p2.y);
          const tailPos = quadBezier(Math.max(0, flyT - 0.22), startX, startY, ctrlX, ctrlY, p2.x, p2.y);

          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {flyT < 1 && (
                <g>
                  {flyT > 0.05 && (
                    <line
                      x1={tailPos.x}
                      y1={tailPos.y}
                      x2={pos.x}
                      y2={pos.y}
                      stroke={b.color}
                      strokeWidth="16"
                      strokeLinecap="round"
                      opacity="0.45"
                    />
                  )}
                  <circle cx={pos.x} cy={pos.y} r={10 + chargeT * 14 + flyT * 4} fill={b.color} opacity="0.95" />
                  <circle cx={pos.x} cy={pos.y} r={6 + chargeT * 9} fill={b.accentColor} />
                  <circle cx={pos.x} cy={pos.y} r={3 + chargeT * 4} fill="#ffffff" />
                </g>
              )}
              {boomP > 0 && (
                <g opacity={1 - boomP * 0.85}>
                  <circle cx={p2.x} cy={p2.y} r={16 + boomP * 64} fill={b.color} opacity="0.45" />
                  <circle cx={p2.x} cy={p2.y} r={12 + boomP * 44} fill={b.accentColor} opacity="0.65" />
                  <circle cx={p2.x} cy={p2.y} r={18 + boomP * 72} fill="none" stroke={b.accentColor} strokeWidth="5" strokeDasharray="12 6" />
                </g>
              )}
            </g>
          );
        }

        // 5. 코큐토스 브레스: 푸른 냉기 구체 비행 + 얼음 결정 확장
        if (b.vfx === 'cocytus_breath') {
          const flyT = Math.min(1, p / 0.56);
          const iceP = p > 0.5 ? (p - 0.5) / 0.5 : 0;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                const bx = p1.x + (tp.x - p1.x) * flyT;
                const by = p1.y + (tp.y - p1.y) * flyT;
                const tx = p1.x + (tp.x - p1.x) * Math.max(0, flyT - 0.35);
                const ty = p1.y + (tp.y - p1.y) * Math.max(0, flyT - 0.35);
                const r = 12 + iceP * 24;
                return (
                  <g key={`ice-${i}`}>
                    {flyT < 1 && (
                      <>
                        <line x1={tx} y1={ty} x2={bx} y2={by} stroke="#38bdf8" strokeWidth="14" opacity="0.55" strokeLinecap="round" />
                        <circle cx={bx} cy={by} r="12" fill="#38bdf8" />
                        <circle cx={bx} cy={by} r="6" fill="#ffffff" />
                      </>
                    )}
                    {iceP > 0 && (
                      <polygon
                        points={`${tp.x},${tp.y - r} ${tp.x + r * 0.86},${tp.y - r * 0.5} ${tp.x + r * 0.86},${tp.y + r * 0.5} ${tp.x},${tp.y + r} ${tp.x - r * 0.86},${tp.y + r * 0.5} ${tp.x - r * 0.86},${tp.y - r * 0.5}`}
                        fill="#0ea5e9"
                        fillOpacity="0.4"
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

        // 6. 세븐 헤븐즈 / 홀리 애로우: 3발 성광 구체 곡선 비행 + 아군 치유 빛기둥
        if (b.vfx === 'seven_heavens') {
          const flyT = Math.min(1, p / 0.6);
          const boomP = p > 0.56 ? (p - 0.56) / 0.44 : 0;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              {(b.allies || []).map((a, i) => {
                const ap = hexCenter(a.row, a.col);
                return (
                  <g key={`heal-${i}`}>
                    <ellipse cx={ap.x} cy={ap.y + 12} rx={22 + p * 14} ry="10" fill="none" stroke="#4ade80" strokeWidth="3.5" />
                    <rect x={ap.x - 18} y={ap.y - 44} width="36" height="60" fill="#fde047" opacity={0.35 * (1 - p * 0.6)} rx="14" />
                  </g>
                );
              })}
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                const o1 = quadBezier(flyT, p1.x, p1.y, (p1.x + tp.x) / 2 - 40, Math.min(p1.y, tp.y) - 55, tp.x, tp.y);
                const o2 = quadBezier(flyT, p1.x, p1.y, (p1.x + tp.x) / 2 + 40, Math.min(p1.y, tp.y) - 55, tp.x, tp.y);
                const o3 = quadBezier(flyT, p1.x, p1.y, (p1.x + tp.x) / 2, Math.min(p1.y, tp.y) - 80, tp.x, tp.y);
                return (
                  <g key={`holy-${i}`}>
                    {flyT < 1 && (
                      <>
                        <circle cx={o1.x} cy={o1.y} r="9" fill="#fef08a" stroke="#38bdf8" strokeWidth="2.5" />
                        <circle cx={o2.x} cy={o2.y} r="9" fill="#fef08a" stroke="#38bdf8" strokeWidth="2.5" />
                        <circle cx={o3.x} cy={o3.y} r="10" fill="#ffffff" stroke="#fde047" strokeWidth="2.5" />
                      </>
                    )}
                    {boomP > 0 && (
                      <circle cx={tp.x} cy={tp.y} r={10 + boomP * 38} fill="none" stroke="#fde047" strokeWidth="4.5" opacity={1 - boomP} />
                    )}
                  </g>
                );
              })}
            </g>
          );
        }

        // 7. 포지트론 레이저: 에너지 코어가 날아가며 초고출력 빔 관통
        if (b.vfx === 'positron_laser') {
          const ext = Math.min(1, p / 0.45);
          const ex = p1.x + dx * ext;
          const ey = p1.y + dy * ext;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              <line x1={p1.x} y1={p1.y} x2={ex} y2={ey} stroke={b.color} strokeWidth={24 * (1 - p * 0.35)} opacity="0.55" strokeLinecap="round" />
              <line x1={p1.x} y1={p1.y} x2={ex} y2={ey} stroke={b.accentColor} strokeWidth="10" strokeLinecap="round" />
              <line x1={p1.x} y1={p1.y} x2={ex} y2={ey} stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
              <circle cx={ex} cy={ey} r="13" fill="#ffffff" opacity={ext < 1 ? 1 : 0.4} />
              {ext >= 1 && <circle cx={p2.x} cy={p2.y} r={14 + p * 34} fill="none" stroke={b.accentColor} strokeWidth="4" />}
            </g>
          );
        }

        // 8. 로얄 세이버 / 오메가 블레이드: 광휘 검기 비행 -> 십자 참격 폭발
        if (b.vfx === 'royal_saber') {
          const flyT = Math.min(1, p / 0.45);
          const boomP = p > 0.4 ? (p - 0.4) / 0.6 : 0;
          const bx = p1.x + dx * flyT;
          const by = p1.y + dy * flyT;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              <line x1={p1.x} y1={p1.y} x2={bx} y2={by} stroke={b.color} strokeWidth="12" strokeLinecap="round" opacity="0.7" />
              {flyT < 1 && <circle cx={bx} cy={by} r="12" fill="#fef08a" />}
              {boomP > 0 && (
                <g transform={`translate(${p2.x}, ${p2.y}) scale(${0.5 + boomP * 0.9})`}>
                  <path d="M -40 0 L 40 0 M 0 -40 L 0 40" stroke="#fef08a" strokeWidth="6" strokeLinecap="round" />
                  <circle cx="0" cy="0" r="28" fill="none" stroke={b.accentColor} strokeWidth="4" />
                </g>
              )}
            </g>
          );
        }

        // 9. 자이언트 미사일 / 카오스 플레어: 유도탄 2발씩 곡선 비행 + 꼬리 + 연쇄 폭발!
        if (b.vfx === 'barrage') {
          const flyT = Math.min(1, p / 0.58);
          const boomP = p > 0.54 ? (p - 0.54) / 0.46 : 0;
          return (
            <g key={b.id} filter="url(#vfx-glow)">
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                const cx = (p1.x + tp.x) / 2 + (i % 2 === 0 ? -50 : 50);
                const cy = Math.min(p1.y, tp.y) - 65;
                const pos = quadBezier(flyT, p1.x, p1.y, cx, cy, tp.x, tp.y);
                const tail = quadBezier(Math.max(0, flyT - 0.2), p1.x, p1.y, cx, cy, tp.x, tp.y);
                return (
                  <g key={`bar-${i}`}>
                    {flyT < 1 && (
                      <>
                        <line x1={tail.x} y1={tail.y} x2={pos.x} y2={pos.y} stroke={b.accentColor} strokeWidth="6" strokeLinecap="round" opacity="0.65" />
                        <circle cx={pos.x} cy={pos.y} r="10" fill={b.color} />
                        <circle cx={pos.x} cy={pos.y} r="5" fill="#ffffff" />
                      </>
                    )}
                    {boomP > 0 && (
                      <g opacity={1 - boomP}>
                        <circle cx={tp.x} cy={tp.y} r={12 + boomP * 40} fill={b.accentColor} opacity="0.65" />
                        <circle cx={tp.x} cy={tp.y} r={8 + boomP * 48} fill="none" stroke="#ffffff" strokeWidth="3.5" />
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          );
        }

        // 10. 꼬마 번개 / 기가 블래스터: 지그재그 황금 벼락 + 전기구 비행
        if (b.vfx === 'lightning') {
          const seed = Math.floor(p * 8) + bIdx;
          const bolt = buildLightningPath(p1.x, p1.y, p2.x, p2.y, seed);
          const flyT = Math.min(1, p / 0.45);
          const bx = p1.x + dx * flyT;
          const by = p1.y + dy * flyT;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              <path d={bolt} stroke="#facc15" strokeWidth="10" fill="none" strokeLinejoin="round" opacity="0.75" />
              <path d={bolt} stroke="#ffffff" strokeWidth="3.5" fill="none" strokeLinejoin="round" />
              {flyT < 1 && <circle cx={bx} cy={by} r="11" fill="#fef08a" />}
              <circle cx={p2.x} cy={p2.y} r={12 + p * 30} fill="none" stroke="#fde047" strokeWidth="3.5" strokeDasharray="6 4" />
            </g>
          );
        }

        // 11. 금강계 만다라 / 범필섬
        if (b.vfx === 'mandala') {
          const flyT = Math.min(1, p / 0.62);
          const bx = p1.x + dx * flyT;
          const by = p1.y + dy * flyT;
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              {(b.allies || []).map((a, i) => {
                const ap = hexCenter(a.row, a.col);
                return (
                  <g key={`man-${i}`} transform={`translate(${ap.x}, ${ap.y}) rotate(${p * 110})`}>
                    <circle cx="0" cy="0" r={26 + p * 14} fill="#facc15" fillOpacity="0.22" stroke="#facc15" strokeWidth="3" strokeDasharray="8 4" />
                  </g>
                );
              })}
              <circle cx={bx} cy={by} r="11" fill="#c084fc" />
              <circle cx={bx} cy={by} r="5" fill="#ffffff" />
            </g>
          );
        }

        // 12. 카타스트로피 캐논 / 얼티밋 플레어
        if (b.vfx === 'catastrophe') {
          const flyT = Math.min(1, p / 0.48);
          return (
            <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
              {targets.map((t, i) => {
                const tp = hexCenter(t.row, t.col);
                const bx = p1.x + (tp.x - p1.x) * flyT;
                const by = p1.y + (tp.y - p1.y) * flyT;
                const r = 18 + p * 30;
                return (
                  <g key={`cat-${i}`}>
                    <line x1={p1.x} y1={p1.y} x2={bx} y2={by} stroke="#a855f7" strokeWidth="16" opacity="0.6" />
                    <line x1={p1.x} y1={p1.y} x2={bx} y2={by} stroke="#f43f5e" strokeWidth="6" />
                    {flyT < 1 && <circle cx={bx} cy={by} r="12" fill="#f43f5e" />}
                    {flyT >= 0.9 && (
                      <rect
                        x={tp.x - r}
                        y={tp.y - r}
                        width={r * 2}
                        height={r * 2}
                        fill="#7e22ce"
                        fillOpacity="0.38"
                        stroke="#f43f5e"
                        strokeWidth="3.5"
                        transform={`rotate(${45 + p * 60} ${tp.x} ${tp.y})`}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          );
        }

        // 13. 크로스 슬래시: 검기 비행 -> X자 참격
        const flyT = Math.min(1, p / 0.45);
        const bx = p1.x + dx * flyT;
        const by = p1.y + dy * flyT;
        const sLen = 22 + p * 24;
        return (
          <g key={b.id} filter="url(#vfx-glow)" opacity={fadeOut}>
            {flyT < 1 && <circle cx={bx} cy={by} r="10" fill={b.accentColor} />}
            <path d={`M ${p2.x - sLen} ${p2.y - sLen * 0.8} L ${p2.x + sLen} ${p2.y + sLen * 0.8}`} stroke={b.accentColor} strokeWidth="8" strokeLinecap="round" />
            <path d={`M ${p2.x + sLen} ${p2.y - sLen * 0.8} L ${p2.x - sLen} ${p2.y + sLen * 0.8}`} stroke="#ffffff" strokeWidth="5" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
};
