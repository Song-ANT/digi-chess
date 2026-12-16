import React from 'react';
import { DIGIMONS } from '../data/digimons';
import { CREST_ITEMS } from '../data/items';
import { BOARD_COLS, BOARD_ROWS } from '../engine/combatEngine';
import { BeamEffect, CombatUnit, FloatingEffect, StageWaveDef, UnitInstance } from '../types/game';
import { DigimonSprite } from './DigimonSprite';

interface Props {
  phase: 'prep' | 'combat' | 'victory' | 'defeat';
  playerBoardUnits: UnitInstance[];
  combatUnits: CombatUnit[];
  nextWave: StageWaveDef;
  selectedUnitUid: string | null;
  selectedCrestIdx: number | null;
  floats: FloatingEffect[];
  beams: BeamEffect[];
  onCellClick: (row: number, col: number) => void;
  onUnitClick: (unit: UnitInstance) => void;
  onHoverUnit: (defId: string | null, star?: 1 | 2 | 3) => void;
}

const HEX_W = 86;
const HEX_H = 88;
const ROW_STEP = 68;
const COL_STEP = 90;

function hexCenter(row: number, col: number) {
  const offsetX = row % 2 === 1 ? COL_STEP / 2 : 0;
  return {
    x: 52 + col * COL_STEP + offsetX,
    y: 48 + row * ROW_STEP,
  };
}

export const HexBoard: React.FC<Props> = ({
  phase,
  playerBoardUnits,
  combatUnits,
  nextWave,
  selectedUnitUid,
  selectedCrestIdx,
  floats,
  beams,
  onCellClick,
  onUnitClick,
  onHoverUnit,
}) => {
  const boardW = 52 + BOARD_COLS * COL_STEP + COL_STEP / 2;
  const boardH = 48 + (BOARD_ROWS - 1) * ROW_STEP + 58;

  const renderStars = (star: 1 | 2 | 3, isOmnimon: boolean) => {
    if (isOmnimon) {
      return (
        <span className="text-[10px] font-black tracking-tight px-1.5 py-0.2 rounded bg-gradient-to-r from-amber-400 via-rose-500 to-cyan-400 text-slate-950 shadow">
          Ω 2칸
        </span>
      );
    }
    const color =
      star === 3 ? 'text-amber-300 drop-shadow-[0_0_4px_#f59e0b]' : star === 2 ? 'text-sky-200' : 'text-slate-300';
    return <span className={`text-[11px] leading-none font-bold ${color}`}>{'★'.repeat(star)}</span>;
  };

  return (
    <div className="relative flex items-center justify-center w-full h-full overflow-hidden">
      <div
        className="relative select-none"
        style={{
          width: boardW,
          height: boardH,
          transform: 'scale(var(--board-scale, 0.92))',
          transformOrigin: 'center center',
        }}
      >
        {/* 진영 구분선 */}
        <div
          className="absolute left-6 right-6 border-t border-dashed border-cyan-500/30 pointer-events-none"
          style={{ top: 48 + 2.5 * ROW_STEP }}
        />

        {/* 육각 타일들 */}
        {Array.from({ length: BOARD_ROWS }).map((_, row) =>
          Array.from({ length: BOARD_COLS }).map((__, col) => {
            const { x, y } = hexCenter(row, col);
            const isPlayerZone = row >= 3;
            const occupiedPlayer =
              phase === 'prep'
                ? playerBoardUnits.find((u) => u.row === row && u.col === col)
                : undefined;

            const isSelected = occupiedPlayer && occupiedPlayer.uid === selectedUnitUid;
            const canPlaceHighlight =
              phase === 'prep' && isPlayerZone && (selectedUnitUid !== null || selectedCrestIdx !== null);

            return (
              <div
                key={`${row}-${col}`}
                onClick={() => {
                  if (phase !== 'prep') return;
                  if (occupiedPlayer && selectedCrestIdx !== null) {
                    onUnitClick(occupiedPlayer);
                  } else if (occupiedPlayer && selectedUnitUid !== occupiedPlayer.uid && !selectedUnitUid) {
                    onUnitClick(occupiedPlayer);
                  } else if (isPlayerZone) {
                    onCellClick(row, col);
                  }
                }}
                style={{
                  left: x - HEX_W / 2,
                  top: y - HEX_H / 2,
                  width: HEX_W,
                  height: HEX_H,
                }}
                className={`absolute hex-cell transition-all duration-150 flex items-center justify-center ${
                  isPlayerZone
                    ? canPlaceHighlight
                      ? 'bg-cyan-950/60 hover:bg-cyan-800/60 cursor-pointer ring-1 ring-cyan-400/40'
                      : 'bg-slate-800/65 hover:bg-slate-700/70 cursor-pointer'
                    : 'bg-rose-950/25'
                } ${isSelected ? '!bg-amber-500/35' : ''}`}
              >
                <div
                  className={`hex-cell w-[80px] h-[82px] flex items-center justify-center ${
                    isPlayerZone
                      ? isSelected
                        ? 'bg-amber-500/20'
                        : 'bg-[#0f172a]/85'
                      : 'bg-[#160d18]/75'
                  }`}
                />
              </div>
            );
          })
        )}

        {/* 준비 페이즈: 다음 웨이브 적군 미리보기 */}
        {phase === 'prep' &&
          nextWave.enemies.map((e, idx) => {
            const { x, y } = hexCenter(e.row, e.col);
            const def = DIGIMONS[e.defId];
            if (!def) return null;
            const st = def.stages[e.star - 1];
            return (
              <div
                key={`preview-${idx}`}
                onMouseEnter={() => onHoverUnit(e.defId, e.star)}
                onMouseLeave={() => onHoverUnit(null)}
                style={{ left: x - 40, top: y - 44, width: 80, height: 88 }}
                className="absolute flex flex-col items-center justify-center pointer-events-auto opacity-80 hover:opacity-100 transition-opacity"
              >
                <div className="mb-0.5 shrink-0">{renderStars(e.star, def.slots === 2)}</div>
                <DigimonSprite defId={e.defId} star={e.star} size={44} />
                <span className="text-[10px] leading-tight py-0.5 font-semibold text-rose-200 bg-rose-950/85 px-1.5 rounded truncate max-w-[82px] border border-rose-500/40 shrink-0">
                  {st.name}
                </span>
              </div>
            );
          })}

        {/* 준비 페이즈: 플레이어 보드 유닛 */}
        {phase === 'prep' &&
          playerBoardUnits.map((u) => {
            if (u.row === undefined || u.col === undefined) return null;
            const { x, y } = hexCenter(u.row, u.col);
            const def = DIGIMONS[u.defId];
            const st = def.stages[u.star - 1];
            const isSelected = u.uid === selectedUnitUid;
            const isOmnimon = def.slots === 2;
            return (
              <div
                key={u.uid}
                onClick={(ev) => {
                  ev.stopPropagation();
                  onUnitClick(u);
                }}
                onMouseEnter={() => onHoverUnit(u.defId, u.star)}
                onMouseLeave={() => onHoverUnit(null)}
                style={{ left: x - 40, top: y - 44, width: 80, height: 88 }}
                className={`absolute flex flex-col items-center justify-center cursor-pointer transition-transform ${
                  isSelected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
                }`}
              >
                <div className="flex items-center gap-0.5 mb-0.5">{renderStars(u.star, isOmnimon)}</div>
                <div className={`relative ${isOmnimon ? 'animate-pulse-glow' : ''}`}>
                  <DigimonSprite defId={u.defId} star={u.star} size={isOmnimon ? 58 : 48} />
                </div>
                <span
                  className={`text-[10px] font-bold px-1.5 rounded truncate max-w-[84px] border ${
                    isOmnimon
                      ? 'bg-amber-950/90 text-amber-200 border-amber-400/70'
                      : 'bg-slate-900/90 text-cyan-100 border-cyan-500/40'
                  }`}
                >
                  {st.name}
                </span>
                {u.items.length > 0 && (
                  <div className="flex gap-0.5 mt-0.5">
                    {u.items.map((itemId, i) => (
                      <span
                        key={i}
                        title={CREST_ITEMS[itemId]?.name}
                        className="text-[10px] bg-slate-900/90 rounded px-0.5 border border-slate-600"
                      >
                        {CREST_ITEMS[itemId]?.icon}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

        {/* 전투 페이즈: 실시간 유닛 */}
        {phase !== 'prep' &&
          combatUnits.map((u) => {
            if (!u.alive) return null;
            const { x, y } = hexCenter(u.row, u.col);
            const def = DIGIMONS[u.defId];
            const st = def.stages[u.star - 1];
            const hpPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
            const shieldPct = Math.max(0, Math.min(100, (u.shield / u.maxHp) * 100));
            const manaPct = Math.max(0, Math.min(100, (u.mana / u.maxMana) * 100));
            const isOmnimon = u.slots === 2;

            return (
              <div
                key={u.uid}
                onMouseEnter={() => onHoverUnit(u.defId, u.star)}
                onMouseLeave={() => onHoverUnit(null)}
                style={{
                  left: x - 40,
                  top: y - 46,
                  width: 80,
                  height: 92,
                }}
                className="absolute flex flex-col items-center justify-center transition-all duration-200 ease-out z-10"
              >
                {/* 성급 + HP/MP 바 */}
                <div className="w-[68px] mb-0.5">
                  <div className="flex justify-between items-center mb-0.5 px-0.5">
                    {renderStars(u.star, isOmnimon)}
                    {u.stunTimer > 0 && <span className="text-[9px] text-yellow-300 font-bold">⚡기절</span>}
                  </div>
                  <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-700 relative">
                    <div
                      className={`h-full transition-all duration-150 ${
                        u.team === 'player' ? 'bg-emerald-400' : 'bg-rose-500'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                    {shieldPct > 0 && (
                      <div
                        className="absolute top-0 right-0 h-full bg-sky-300/80"
                        style={{ width: `${Math.min(100, shieldPct)}%` }}
                      />
                    )}
                  </div>
                  <div className="w-full h-1 bg-slate-950 rounded-full overflow-hidden mt-[1px]">
                    <div
                      className="h-full bg-cyan-400 transition-all duration-150"
                      style={{ width: `${manaPct}%` }}
                    />
                  </div>
                </div>

                <div className={u.lastAction === 'skill' ? 'scale-110 transition-transform' : ''}>
                  <DigimonSprite defId={u.defId} star={u.star} size={isOmnimon ? 56 : 44} />
                </div>

                <span
                  className={`text-[9px] font-bold px-1 rounded truncate max-w-[80px] ${
                    u.team === 'player' ? 'bg-slate-900/90 text-cyan-200' : 'bg-rose-950/90 text-rose-200'
                  }`}
                >
                  {st.name}
                </span>
              </div>
            );
          })}

        {/* 전투 빔/투사체 오버레이 */}
        <svg
          width={boardW}
          height={boardH}
          className="absolute inset-0 pointer-events-none z-20"
        >
          {beams.map((b) => {
            const p1 = hexCenter(b.fromRow, b.fromCol);
            const p2 = hexCenter(b.toRow, b.toCol);
            return (
              <g key={b.id}>
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={b.color}
                  strokeWidth={b.isSkill ? 5 : 2}
                  strokeLinecap="round"
                  opacity={b.isSkill ? 0.88 : 0.65}
                />
                {b.isSkill && (
                  <circle cx={p2.x} cy={p2.y} r={16} fill={b.color} opacity={0.35} />
                )}
              </g>
            );
          })}
        </svg>

        {/* 데미지 / 스킬 플로팅 텍스트 */}
        {floats.map((f) => {
          const { x, y } = hexCenter(f.row, f.col);
          return (
            <div
              key={f.id}
              style={{ left: x - 48, top: y - 48, color: f.color, width: 96 }}
              className={`absolute text-center pointer-events-none z-30 font-extrabold animate-float-up drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${
                f.kind === 'skill' ? 'text-xs' : f.kind === 'crit' ? 'text-sm' : 'text-[11px]'
              }`}
            >
              {f.text}
            </div>
          );
        })}
      </div>
    </div>
  );
};
