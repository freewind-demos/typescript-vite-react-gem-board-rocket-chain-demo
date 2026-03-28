import { useCallback, useRef, useState } from 'react';
import {
  type Cell,
  type Dir,
  SIZE,
  cloneBoard,
  consumeAndWalk,
  createInitialBoard,
} from './rocket-logic';

const CELL = 44;
const GAP = 2;
const BOARD_PAD = 10;
const STEP_MS = 165;

const ROCKET_EMOJI = '🚀';

function dirToDeg(dir: Dir): number {
  switch (dir) {
    case 'right':
      return 0;
    case 'down':
      return 90;
    case 'left':
      return 180;
    case 'up':
      return -90;
  }
}

function cellCenterPx(row: number, col: number): { x: number; y: number } {
  const step = CELL + GAP;
  return {
    x: BOARD_PAD + col * step + CELL / 2,
    y: BOARD_PAD + row * step + CELL / 2,
  };
}

export function App() {
  const [board, setBoard] = useState<Cell[][]>(() => createInitialBoard());
  const [firing, setFiring] = useState(false);
  const firingRef = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const bulletRef = useRef<HTMLDivElement>(null);

  const flushBoard = useCallback((next: Cell[][]) => {
    setBoard(cloneBoard(next));
  }, []);

  const animateBullet = useCallback(
    async (fr: number, fc: number, tr: number, tc: number) => {
      const el = bulletRef.current;
      const host = boardRef.current;
      if (!el || !host) {
        await new Promise((r) => setTimeout(r, STEP_MS));
        return;
      }
      const from = cellCenterPx(fr, fc);
      const to = cellCenterPx(tr, tc);
      el.style.display = 'block';
      el.style.left = `${from.x}px`;
      el.style.top = `${from.y}px`;

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          const anim = el.animate(
            [
              { left: `${from.x}px`, top: `${from.y}px` },
              { left: `${to.x}px`, top: `${to.y}px` },
            ],
            { duration: STEP_MS, easing: 'linear', fill: 'forwards' }
          );
          anim.onfinish = () => resolve();
        });
      });
      el.style.display = 'none';
    },
    []
  );

  const runChain = useCallback(
    async (r: number, c: number) => {
      if (firingRef.current) return;
      const cell = board[r][c];
      if (cell.k !== 'rocket') return;
      const dir = cell.dir;
      firingRef.current = true;
      setFiring(true);
      const work = cloneBoard(board);
      try {
        await consumeAndWalk(
          work,
          r,
          c,
          dir,
          animateBullet,
          () => flushBoard(work)
        );
        flushBoard(work);
      } finally {
        firingRef.current = false;
        setFiring(false);
      }
    },
    [board, animateBullet, flushBoard]
  );

  const reset = () => {
    if (firingRef.current) return;
    setBoard(createInitialBoard());
  };

  const gridStyle = {
    gridTemplateColumns: `repeat(${SIZE}, ${CELL}px)`,
    gridTemplateRows: `repeat(${SIZE}, ${CELL}px)`,
    gap: GAP,
  } as const;

  return (
    <div className="page">
      <h1>宝石棋盘 · 火箭筒连锁</h1>
      <p className="lead">
        8×8 棋盘，圆形为同色宝石；{ROCKET_EMOJI}{' '}
        为火箭筒（有朝向）。<strong>双击</strong>
        某火箭：沿该方向发射，子弹飞过之处炸掉宝石；若击中另一火箭，会先连锁触发再继续原方向。
      </p>
      <div className="toolbar">
        <button type="button" onClick={reset} disabled={firing}>
          重置盘面
        </button>
      </div>

      <div className="board-wrap">
        <div
          ref={boardRef}
          className="board"
          style={{
            width: SIZE * CELL + (SIZE - 1) * GAP + 2 * BOARD_PAD,
            height: SIZE * CELL + (SIZE - 1) * GAP + 2 * BOARD_PAD,
          }}
        >
          <div ref={bulletRef} className="bullet" aria-hidden />
          <div className="grid" style={gridStyle}>
            {board.map((row, r) =>
              row.map((cell, c) => (
                <div key={`${r}-${c}`} className="cell">
                  {cell.k === 'gem' && <div className="gem" />}
                  {cell.k === 'empty' && <div className="cell-empty" />}
                  {cell.k === 'rocket' && (
                    <button
                      type="button"
                      className="rocket"
                      style={{ transform: `rotate(${dirToDeg(cell.dir)}deg)` }}
                      title={`火箭 ${cell.dir} · 双击发射`}
                      onDoubleClick={(e) => {
                        e.preventDefault();
                        void runChain(r, c);
                      }}
                    >
                      {ROCKET_EMOJI}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <p className="hint">
        提示：先双击第 2 行偏左的火箭（朝右）可看到子弹向右飞行并引爆后续火箭。
      </p>
    </div>
  );
}
