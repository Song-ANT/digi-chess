import React, { useEffect, useRef, useState } from 'react';
import { DIGIMONS } from '../data/digimons';
import { CREST_ITEMS } from '../data/items';
import { BOARD_COLS, BOARD_ROWS } from '../engine/combatEngine';
import { BeamEffect, CombatUnit, FloatingEffect, StageWaveDef, UnitInstance } from '../types/game';
import { BattleVfxLayer } from './BattleVfxLayer';
import { DigimonSprite } from './DigimonSprite';
import { TooltipTarget } from './HoverTooltip';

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
  onDropUnitOnCell: (unitUid: string, row: number, col: number) => void;
  onHover: (target: TooltipTarget | null, e?: React.MouseEvent) => void;
}

const HEX_W = 86;
const HEX_H = 88;
const ROW_STEP = 68;
const COL_STEP = 90;

function hexCenter(row: number, col: number) {
  const offsetX = row % 2 === 1 ? COL_STEP / 2 : 0;
  return {
    x: 56 + col * COL_STEP + offsetX,
    y: 52 + row * ROW_STEP,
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
  onDropUnitOnCell,
  onHover,
}) => {
  const boardW = 56 + BOARD_COLS * COL_STEP + COL_STEP / 2 + 8;
  const boardH = 52 + (BOARD_ROWS - 1) * ROW_STEP + 60;

  // TFT Mobile & Desktop 자동 반응형 스케일링 (어떤 화면 크기에서도 보드 잘림 0%)
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.9);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const sx = (rect.width - 12) / boardW;
      const sy = (rect.height - 12) / boardH;
      setScale(Math.max(0.42, Math.min(1.05, Math.min(sx, sy))));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [boardW, boardH]);

  const renderStars = (star: 1 | 2 | 3, isOmnimon: boolean) => {
    if (isOmnimon) {
      return (
        <span className="text-[10px] font-black tracking-tight px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-400 via-rose-500 to-cyan-400 text-slate-950 shadow">
          Ω 2칸
        </span>
      );
    }
    const color =
      star === 3 ? 'text-amber-300 drop-shadow-[0_0_5px_#f59e0b]' : star === 2 ? 'text-sky-200' : 'text-slate-200';
    return <span className={`text-[11px] leading-none font-bold ${color}`}>{'★'.repeat(star)}</span>;
  };

  return (
    <div ref={wrapRef} className="relative flex items-center justify-center w-full h-full overflow-hidden touch-manipulation">
      {/* TFT 스타일 아레나 바닥 프레임 (배경과 확실히 대비!) */}
      <div
        className="relative select-none rounded-3xl border border-slate-600/50 shadow-[0_20px_70px_rgba(0,0,0,0.85)] shrink-0"
        style={{
          width: boardW,
          height: boardH,
          background:
            'linear-gradient(180deg, rgba(127,29,29,0.28) 0%, rgba(30,27,46,0.92) 48%, rgba(14,58,82,0.92) 52%, rgba(8,47,73,0.42) 100%)',
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
        }}
      >
        {/* 적군/아군 구역 라벨 */}
        <div className="absolute top-2 left-4 z-10 flex items-center gap-1.5 text-[10px] font-black tracking-wider text-rose-300/90 bg-rose-950/75 px-2 py-0.5 rounded-full border border-rose-500/40 pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-rose-500" />
          ENEMY ZONE · 적 진영
        </div>
        <div className="absolute bottom-2 left-4 z-10 flex items-center gap-1.5 text-[10px] font-black tracking-wider text-cyan-200 bg-cyan-950/80 px-2 py-0.5 rounded-full border border-cyan-400/50 pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-cyan-400" />
          ALLY ZONE · 아군 배치 가능
        </div>

        {/* 중앙 진영 경계선 + VS 배지 */}
        <div
          className="absolute left-5 right-5 flex items-center pointer-events-none z-10"
          style={{ top: 52 + 2.5 * ROW_STEP - 9 }}
        >
          <div className="flex-1 h-[2px] bg-gradient-to-r from-transparent via-rose-500/60 to-cyan-400/80" />
          <span className="mx-2 px-2 py-0.5 rounded-full bg-slate-950 border border-slate-600 text-[10px] font-black text-amber-300 shadow">
            VS
          </span>
          <div className="flex-1 h-[2px] bg-gradient-to-r from-cyan-400/80 via-rose-500/60 to-transparent" />
        </div>

        {/* 육각 타일들 (적군 = 선명한 크림슨 테두리 / 아군 = 선명한 시안 테두리) */}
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
                onDragOver={(e) => {
                  if (phase === 'prep' && isPlayerZone) e.preventDefault();
                }}
                onDrop={(e) => {
                  if (phase !== 'prep' || !isPlayerZone) return;
                  e.preventDefault();
                  const uid = e.dataTransfer.getData('text/plain');
                  if (uid) onDropUnitOnCell(uid, row, col);
                }}
                style={{
                  left: x - HEX_W / 2,
                  top: y - HEX_H / 2,
                  width: HEX_W,
                  height: HEX_H,
                }}
                className={`absolute hex-cell transition-all duration-150 flex items-center justify-center ${
                  isPlayerZone
                    ? isSelected
                      ? 'bg-amber-400'
                      : canPlaceHighlight
                      ? 'bg-cyan-400 hover:bg-amber-300 cursor-pointer'
                      : 'bg-cyan-500/70 hover:bg-cyan-300 cursor-pointer'
                    : 'bg-rose-500/55'
                }`}
              >
                <div
                  className={`hex-cell w-[80px] h-[82px] flex items-center justify-center transition-colors ${
                    isPlayerZone
                      ? isSelected
                        ? 'bg-amber-900/70'
                        : canPlaceHighlight
                        ? 'bg-[#0f344d] hover:bg-[#164e63]'
                        : 'bg-[#122a40] hover:bg-[#1a3a57]'
                      : 'bg-[#2a121c]'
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
                onMouseEnter={(ev) => onHover({ kind: 'unit', defId: e.defId, star: e.star }, ev)}
                onMouseMove={(ev) => onHover({ kind: 'unit', defId: e.defId, star: e.star }, ev)}
                onMouseLeave={() => onHover(null)}
                style={{ left: x - 40, top: y - 44, width: 80, height: 88 }}
                className="absolute flex flex-col items-center justify-center pointer-events-auto opacity-90 hover:opacity-100 hover:scale-105 transition-all z-10"
              >
                <div className="mb-0.5 shrink-0">{renderStars(e.star, def.slots === 2)}</div>
                <DigimonSprite defId={e.defId} star={e.star} size={46} />
                <span className="text-[10px] leading-tight py-0.5 font-bold text-rose-100 bg-rose-950/95 px-1.5 rounded truncate max-w-[82px] border border-rose-400/70 shrink-0 shadow">
                  {st.name}
                </span>
              </div>
            );
          })}

        {/* 준비 페이즈: 플레이어 보드 유닛 (드래그&드롭 + 클릭 + 호버 툴팁!) */}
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
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', u.uid);
                  onHover(null);
                }}
                onClick={(ev) => {
                  ev.stopPropagation();
                  onUnitClick(u);
                }}
                onMouseEnter={(ev) => onHover({ kind: 'unit', defId: u.defId, star: u.star, items: u.items }, ev)}
                onMouseMove={(ev) => onHover({ kind: 'unit', defId: u.defId, star: u.star, items: u.items }, ev)}
                onMouseLeave={() => onHover(null)}
                style={{ left: x - 40, top: y - 44, width: 80, height: 88 }}
                className={`absolute flex flex-col items-center justify-center cursor-grab active:cursor-grabbing transition-transform ${
                  isSelected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
                }`}
              >
                <div className="flex items-center gap-0.5 mb-0.5 shrink-0">{renderStars(u.star, isOmnimon)}</div>
                <div className={`relative ${isOmnimon ? 'animate-pulse-glow' : ''}`}>
                  <DigimonSprite defId={u.defId} star={u.star} size={isOmnimon ? 56 : 48} />
                </div>
                <span
                  className={`text-[10px] leading-tight py-0.5 font-bold px-1.5 rounded truncate max-w-[84px] border shrink-0 shadow ${
                    isOmnimon
                      ? 'bg-amber-950/95 text-amber-200 border-amber-400'
                      : 'bg-slate-950/95 text-cyan-100 border-cyan-400/70'
                  }`}
                >
                  {st.name}
                </span>
                {u.items.length > 0 && (
                  <div className="flex gap-0.5 mt-0.5">
                    {u.items.map((itemId, i) => (
                      <span
                        key={i}
                        className="text-[10px] bg-slate-950/95 rounded px-0.5 border border-amber-400/60"
                      >
                        {CREST_ITEMS[itemId]?.icon}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

        {/* 전투 페이즈: 실시간 유닛 (idle / walking / attack 돌진 / hit 피격 / faint 사망 모션!) */}
        {phase !== 'prep' &&
          combatUnits.map((u) => {
            if (!u.alive && u.deathTimer <= 0) return null;
            const { x, y } = hexCenter(u.row, u.col);
            const def = DIGIMONS[u.defId];
            const st = def.stages[u.star - 1];
            const hpPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
            const shieldPct = Math.max(0, Math.min(100, (u.shield / u.maxHp) * 100));
            const manaPct = Math.max(0, Math.min(100, (u.mana / u.maxMana) * 100));
            const isOmnimon = u.slots === 2;
            const isDying = !u.alive;
            const dotAnim = isDying
              ? 'faint'
              : u.animState === 'hit'
              ? 'idle'
              : u.animState;

            return (
              <div
                key={u.uid}
                onMouseEnter={(ev) => onHover({ kind: 'unit', defId: u.defId, star: u.star, items: u.items }, ev)}
                onMouseMove={(ev) => onHover({ kind: 'unit', defId: u.defId, star: u.star, items: u.items }, ev)}
                onMouseLeave={() => onHover(null)}
                style={{
                  left: x - 40,
                  top: y - 46,
                  width: 80,
                  height: 92,
                  transform: `translate(${u.lungeDx}px, ${u.lungeDy}px)`,
                  opacity: isDying ? Math.max(0.1, u.deathTimer / 0.9) : 1,
                }}
                className="absolute flex flex-col items-center justify-center transition-all duration-150 ease-out z-10"
              >
                {!isDying && (
                  <div className="w-[68px] mb-0.5">
                    <div className="flex justify-between items-center mb-0.5 px-0.5">
                      {renderStars(u.star, isOmnimon)}
                      {u.stunTimer > 0 && <span className="text-[9px] text-yellow-300 font-bold">⚡기절</span>}
                    </div>
                    <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-600 relative">
                      <div
                        className={`h-full transition-all duration-150 ${
                          u.team === 'player' ? 'bg-emerald-400' : 'bg-rose-500'
                        }`}
                        style={{ width: `${hpPct}%` }}
                      />
                      {shieldPct > 0 && (
                        <div
                          className="absolute top-0 right-0 h-full bg-sky-300/85"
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
                )}

                <div
                  className={`transition-transform duration-150 ${
                    u.lastAction === 'skill' && u.animState === 'attack' ? 'scale-120' : ''
                  }`}
                >
                  <DigimonSprite
                    defId={u.defId}
                    star={u.star}
                    size={isOmnimon ? 56 : 48}
                    anim={dotAnim}
                    isHit={u.animState === 'hit'}
                  />
                </div>

                {!isDying && (
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded truncate max-w-[80px] border ${
                      u.team === 'player'
                        ? 'bg-slate-950/95 text-cyan-200 border-cyan-500/50'
                        : 'bg-rose-950/95 text-rose-200 border-rose-500/60'
                    }`}
                  >
                    {st.name}
                  </span>
                )}
              </div>
            );
          })}

        {/* 원작 고증 전투 VFX 오버레이 */}
        <BattleVfxLayer beams={beams} width={boardW} height={boardH} hexCenter={hexCenter} />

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
