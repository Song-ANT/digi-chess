import React from 'react';
import { DIGIMONS } from '../data/digimons';

interface Props {
  defId: string;
  star: 1 | 2 | 3;
  size?: number;
  className?: string;
}

export const DigimonSprite: React.FC<Props> = ({ defId, star, size = 48, className = '' }) => {
  const def = DIGIMONS[defId];
  if (!def) return null;
  const stage = def.stages[star - 1];
  const p = stage.colorPrimary;
  const s = stage.colorSecondary;
  const a = stage.accentColor;

  const isOmnimon = def.icon === 'omnimon';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`overflow-visible drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] ${className}`}
    >
      <defs>
        <radialGradient id={`aura-${defId}-${star}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={a} stopOpacity={star === 3 || isOmnimon ? '0.65' : '0.25'} />
          <stop offset="100%" stopColor={p} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 진화 오라 (2성 실버, 3성 골드/초월) */}
      {(star >= 2 || isOmnimon) && (
        <circle
          cx="32"
          cy="34"
          r={isOmnimon ? 31 : star === 3 ? 29 : 25}
          fill={`url(#aura-${defId}-${star})`}
        />
      )}

      {isOmnimon ? (
        // ★ 오메가몬 전용: 좌측 그레이소드(화염) + 우측 가루루캐논(빙결) + 성기사 망토
        <g>
          <path d="M14 54 L22 24 L42 24 L50 54 L32 48 Z" fill="#dc2626" opacity="0.85" />
          <path d="M22 22 L42 22 L45 44 L32 50 L19 44 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
          {/* 투구 */}
          <path d="M24 14 L32 6 L40 14 L38 24 L26 24 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
          <path d="M22 10 L18 4 L26 12 Z" fill="#facc15" />
          <path d="M42 10 L46 4 L38 12 Z" fill="#facc15" />
          <rect x="27" y="16" width="10" height="3" rx="1.5" fill="#38bdf8" />
          {/* 왼팔: 워그레이몬 그레이 소드 */}
          <path d="M8 26 L21 24 L20 38 L10 36 Z" fill="#f97316" stroke="#fde047" strokeWidth="1.2" />
          <path d="M2 14 L12 28 L8 31 L0 16 Z" fill="#fef08a" stroke="#f97316" strokeWidth="1.5" />
          {/* 오른팔: 메탈가루루몬 가루루 캐논 */}
          <path d="M43 24 L56 26 L54 36 L44 38 Z" fill="#0ea5e9" stroke="#bae6fd" strokeWidth="1.2" />
          <circle cx="57" cy="31" r="5" fill="#1e3a8a" stroke="#38bdf8" strokeWidth="2" />
          <circle cx="57" cy="31" r="2" fill="#e0f2fe" />
          {/* 가슴 디지털 코어 */}
          <polygon points="32,27 37,33 32,39 27,33" fill="#38bdf8" stroke="#facc15" strokeWidth="1.2" />
        </g>
      ) : def.icon === 'dragon' ? (
        <g>
          {/* 날개 (2성 이상) */}
          {star >= 2 && (
            <path d="M8 22 L22 30 L14 44 Z M56 22 L42 30 L50 44 Z" fill={s} opacity="0.9" />
          )}
          {/* 몸통 */}
          <ellipse cx="32" cy="40" rx="14" ry="13" fill={p} stroke={a} strokeWidth={star === 3 ? 2 : 1} />
          <ellipse cx="32" cy="42" rx="8" ry="8" fill={s} opacity="0.8" />
          {/* 용 머리 + 뿔 */}
          <path d="M20 26 C20 14, 44 14, 44 26 L40 34 L24 34 Z" fill={p} />
          <path d="M22 18 L15 8 L27 16 Z" fill={a} />
          <path d="M42 18 L49 8 L37 16 Z" fill={a} />
          {star === 3 && <path d="M32 14 L32 4 L36 14 Z" fill="#facc15" />}
          {/* 눈 */}
          <polygon points="24,23 29,25 25,27" fill="#fef08a" />
          <polygon points="40,23 35,25 39,27" fill="#fef08a" />
        </g>
      ) : def.icon === 'wolf' ? (
        <g>
          {star >= 2 && <path d="M10 38 L22 26 L20 48 Z M54 38 L42 26 L44 48 Z" fill={s} opacity="0.85" />}
          <path d="M18 48 L22 26 L42 26 L46 48 Z" fill={p} stroke={a} strokeWidth={star === 3 ? 2 : 1} />
          {/* 늑대 귀 */}
          <polygon points="20,24 16,8 28,18" fill={p} stroke={s} strokeWidth="1.5" />
          <polygon points="44,24 48,8 36,18" fill={p} stroke={s} strokeWidth="1.5" />
          <polygon points="21,24 43,24 32,37" fill={s} />
          {/* 바이저 눈 */}
          <rect x="23" y="21" width="7" height="3" rx="1" fill={a} />
          <rect x="34" y="21" width="7" height="3" rx="1" fill={a} />
        </g>
      ) : def.icon === 'angel' ? (
        <g>
          {/* 천사 날개 */}
          <path d="M6 20 C12 10, 22 18, 24 34 C14 34, 8 28, 6 20 Z" fill="#f8fafc" opacity="0.92" />
          <path d="M58 20 C52 10, 42 18, 40 34 C50 34, 56 28, 58 20 Z" fill="#f8fafc" opacity="0.92" />
          {star === 3 && (
            <ellipse cx="32" cy="9" rx="11" ry="3" fill="none" stroke="#facc15" strokeWidth="2.5" />
          )}
          <path d="M22 26 L42 26 L46 52 L18 52 Z" fill={p} stroke={a} strokeWidth="1.5" />
          <circle cx="32" cy="20" r="9" fill={s} stroke={p} strokeWidth="1.5" />
          <rect x="26" y="18" width="12" height="3" rx="1.5" fill={a} />
        </g>
      ) : def.icon === 'insect' ? (
        <g>
          {/* 갑충 껍질 */}
          <ellipse cx="32" cy="39" rx="16" ry="14" fill={p} stroke={a} strokeWidth="1.5" />
          <line x1="32" y1="26" x2="32" y2="52" stroke={s} strokeWidth="2.5" />
          {/* 거대 뿔 */}
          <path d="M24 22 C18 8, 28 6, 32 16 C36 6, 46 8, 40 22 Z" fill={a} stroke={s} strokeWidth="1.2" />
          <circle cx="26" cy="28" r="2.8" fill="#fef08a" />
          <circle cx="38" cy="28" r="2.8" fill="#fef08a" />
        </g>
      ) : def.icon === 'fox' ? (
        <g>
          <path d="M20 50 L25 26 L39 26 L44 50 Z" fill={p} stroke={a} strokeWidth="1.5" />
          <polygon points="22,26 14,6 30,18" fill={p} stroke={s} strokeWidth="1.5" />
          <polygon points="42,26 50,6 34,18" fill={p} stroke={s} strokeWidth="1.5" />
          <polygon points="22,24 42,24 32,38" fill={s} />
          <path d="M24 24 L29 26" stroke="#1e293b" strokeWidth="2.2" />
          <path d="M40 24 L35 26" stroke="#1e293b" strokeWidth="2.2" />
        </g>
      ) : def.icon === 'gunner' ? (
        <g>
          <rect x="18" y="26" width="28" height="24" rx="6" fill={p} stroke={a} strokeWidth="1.5" />
          {/* 긴 귀 / 미사일 포드 */}
          <rect x="10" y="14" width="9" height="26" rx="4" fill={s} stroke={p} strokeWidth="1.5" />
          <rect x="45" y="14" width="9" height="26" rx="4" fill={s} stroke={p} strokeWidth="1.5" />
          <circle cx="27" cy="34" r="2.5" fill="#0f172a" />
          <circle cx="37" cy="34" r="2.5" fill="#0f172a" />
          <circle cx="14.5" cy="18" r="2.5" fill="#ef4444" />
          <circle cx="49.5" cy="18" r="2.5" fill="#ef4444" />
        </g>
      ) : def.icon === 'bird' ? (
        <g>
          <path d="M6 26 L24 28 L16 44 Z M58 26 L40 28 L48 44 Z" fill={p} stroke={a} strokeWidth="1.2" />
          <ellipse cx="32" cy="36" rx="12" ry="14" fill={s} stroke={p} strokeWidth="1.5" />
          <polygon points="26,22 38,22 32,12" fill={p} />
          <polygon points="29,26 35,26 32,32" fill="#facc15" />
        </g>
      ) : def.icon === 'demon' ? (
        <g>
          {/* 악마 날개 */}
          <path d="M6 16 L22 28 L12 42 L4 30 Z" fill={s} opacity="0.9" />
          <path d="M58 16 L42 28 L52 42 L60 30 Z" fill={s} opacity="0.9" />
          <polygon points="22,22 42,22 46,50 18,50" fill={p} stroke={a} strokeWidth="1.5" />
          <path d="M22 18 L14 6 L28 16 Z" fill={a} />
          <path d="M42 18 L50 6 L36 16 Z" fill={a} />
          <polygon points="24,25 30,27 25,29" fill="#f43f5e" />
          <polygon points="40,25 34,27 39,29" fill="#f43f5e" />
        </g>
      ) : (
        // knight
        <g>
          <path d="M18 52 L22 22 L42 22 L46 52 Z" fill={p} stroke={a} strokeWidth="1.8" />
          <path d="M24 12 L32 4 L40 12 L38 24 L26 24 Z" fill={s} stroke={a} strokeWidth="1.5" />
          <rect x="26" y="16" width="12" height="3" rx="1" fill={a} />
          <line x1="50" y1="10" x2="48" y2="48" stroke={a} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};
