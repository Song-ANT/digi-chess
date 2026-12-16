import React, { useState } from 'react';
import { DIGIMONS } from '../data/digimons';
import { getDigimonImageUrl } from '../data/digimonImages';

interface Props {
  defId: string;
  star: 1 | 2 | 3;
  size?: number;
  className?: string;
}

export const DigimonSprite: React.FC<Props> = ({ defId, star, size = 48, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const def = DIGIMONS[defId];
  if (!def) return null;

  const stage = def.stages[star - 1];
  const imgUrl = getDigimonImageUrl(defId, star);
  const isOmnimon = def.icon === 'omnimon';

  if (imgUrl && !imgFailed) {
    const ringStyle = isOmnimon
      ? 'ring-2 ring-amber-400 shadow-[0_0_16px_rgba(250,204,21,0.75)]'
      : star === 3
      ? 'ring-2 ring-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.65)]'
      : star === 2
      ? 'ring-2 ring-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.45)]'
      : 'ring-1 ring-slate-500/70';

    return (
      <div
        style={{ width: size, height: size }}
        className={`relative rounded-full overflow-hidden bg-white/95 shrink-0 flex items-center justify-center ${ringStyle} ${className}`}
      >
        <img
          src={imgUrl}
          alt={stage.name}
          draggable={false}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain p-0.5"
        />
      </div>
    );
  }

  // 오프라인/로드 실패 시 기본 벡터 Fallback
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
