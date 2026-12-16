import React, { useState } from 'react';
import { DIGIMONS } from '../data/digimons';
import { getDigimonArtUrl, getDigimonDotUrl } from '../data/digimonImages';

interface Props {
  defId: string;
  star: 1 | 2 | 3;
  size?: number;
  variant?: 'dot' | 'art';
  className?: string;
}

export const DigimonSprite: React.FC<Props> = ({
  defId,
  star,
  size = 50,
  variant = 'dot',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const def = DIGIMONS[defId];
  if (!def) return null;

  const stage = def.stages[star - 1];
  const imgUrl = variant === 'art' ? getDigimonArtUrl(defId, star) : getDigimonDotUrl(defId, star);
  const isOmnimon = def.icon === 'omnimon';

  const glowFilter = isOmnimon
    ? 'drop-shadow(0 0 8px rgba(250,204,21,0.9)) drop-shadow(0 4px 6px rgba(0,0,0,0.85))'
    : star === 3
    ? 'drop-shadow(0 0 7px rgba(245,158,11,0.85)) drop-shadow(0 3px 5px rgba(0,0,0,0.85))'
    : star === 2
    ? 'drop-shadow(0 0 5px rgba(56,189,248,0.75)) drop-shadow(0 3px 5px rgba(0,0,0,0.8))'
    : 'drop-shadow(0 3px 4px rgba(0,0,0,0.85))';

  if (!imgFailed) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`relative shrink-0 flex items-center justify-center ${className}`}
      >
        {/* 발밑 그림자 (필드 도트 입체감) */}
        {variant === 'dot' && (
          <div
            className="absolute bottom-0.5 w-[72%] h-2 rounded-full blur-[2px] pointer-events-none"
            style={{
              background: isOmnimon
                ? 'rgba(250,204,21,0.5)'
                : star === 3
                ? 'rgba(245,158,11,0.45)'
                : 'rgba(0,0,0,0.65)',
            }}
          />
        )}
        <img
          src={imgUrl}
          alt={stage.name}
          draggable={false}
          onError={() => setImgFailed(true)}
          style={{
            filter: glowFilter,
            imageRendering: variant === 'dot' ? 'pixelated' : 'auto',
          }}
          className="w-full h-full object-contain relative z-10"
        />
      </div>
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle, ${stage.colorSecondary}, ${stage.colorPrimary})`,
      }}
      className={`rounded-full flex items-center justify-center text-white font-black text-xs border border-white/40 ${className}`}
    >
      {stage.name.slice(0, 2)}
    </div>
  );
};
