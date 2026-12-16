import React from 'react';
import { EvolutionEvent } from '../types/game';
import { DigimonSprite } from './DigimonSprite';

interface Props {
  event: EvolutionEvent | null;
}

export const EvolutionOverlay: React.FC<Props> = ({ event }) => {
  if (!event) return null;

  return (
    <div className="fixed inset-x-0 top-20 z-50 flex justify-center pointer-events-none">
      <div
        className={`animate-evolve-pop px-6 py-3.5 rounded-2xl border-2 backdrop-blur-md flex items-center gap-4 shadow-2xl ${
          event.isJogress
            ? 'bg-gradient-to-r from-amber-950/95 via-slate-950/95 to-cyan-950/95 border-amber-400 shadow-[0_0_40px_rgba(250,204,21,0.5)]'
            : 'bg-slate-950/92 border-cyan-400 shadow-[0_0_30px_rgba(56,189,248,0.4)]'
        }`}
      >
        <DigimonSprite defId={event.defId} star={event.isJogress ? 1 : event.toStar} size={68} variant="art" />
        <div>
          <div className="text-[11px] font-black tracking-widest uppercase text-amber-300">
            {event.isJogress ? '⚡ JOGRESS EVOLUTION ⚡' : `★ ${event.toStar}성 디지몬 진화!`}
          </div>
          <div className="text-lg font-black text-white mt-0.5">
            <span className="text-slate-400 text-sm font-semibold">{event.fromName}</span>
            <span className="mx-2 text-cyan-400">→</span>
            <span className={event.isJogress ? 'text-amber-300' : 'text-cyan-200'}>{event.toName}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
