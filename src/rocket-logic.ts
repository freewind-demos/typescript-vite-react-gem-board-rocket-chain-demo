/** 8×8 棋盘：宝石、空格、带方向的火箭筒 */

export type Dir = 'up' | 'down' | 'left' | 'right';

export type Cell =
  | { k: 'gem' }
  | { k: 'empty' }
  | { k: 'rocket'; dir: Dir };

export const SIZE = 8;

export function delta(dir: Dir): [number, number] {
  switch (dir) {
    case 'up':
      return [-1, 0];
    case 'down':
      return [1, 0];
    case 'left':
      return [0, -1];
    case 'right':
      return [0, 1];
  }
}

export function cloneBoard(board: Cell[][]): Cell[][] {
  return board.map((row) => row.map((c) => ({ ...c } as Cell)));
}

const g = (): Cell => ({ k: 'gem' });
const e = (): Cell => ({ k: 'empty' });
const R = (dir: Dir): Cell => ({ k: 'rocket', dir });

/** 演示用：全宝石底，再覆盖火箭与少量空格，便于观察连锁 */
export function createInitialBoard(): Cell[][] {
  const rows: Cell[][] = Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, g)
  );

  // 第 2 行：左火箭向右，中右火箭向下（先经过几颗宝石再打到下一发）
  rows[1][2] = R('right');
  rows[1][5] = R('down');

  // 第 5 列竖条：留出通道，中间与底部火箭
  for (let r = 2; r < 6; r++) rows[r][5] = e();
  rows[3][5] = R('down');
  rows[5][5] = R('left');

  // 第 6 行：横通道 + 朝上火箭
  for (let c = 0; c < 5; c++) rows[5][c] = e();
  rows[5][2] = R('up');

  rows[6][2] = R('right');

  return rows;
}

/**
 * 在 (r,c) 发射火箭（该格必须是 rocket，会被清空），沿 dir 前进；
 * 击中宝石则清空；击中火箭则先连锁该火箭，再继续当前射线。
 */
export async function consumeAndWalk(
  board: Cell[][],
  r: number,
  c: number,
  dir: Dir,
  onBullet: (fr: number, fc: number, tr: number, tc: number) => Promise<void>,
  onBoard: () => void
): Promise<void> {
  const cell = board[r][c];
  if (cell.k !== 'rocket') return;
  board[r][c] = { k: 'empty' };
  onBoard();
  await walkBeam(board, r, c, dir, onBullet, onBoard);
}

async function walkBeam(
  board: Cell[][],
  r: number,
  c: number,
  dir: Dir,
  onBullet: (fr: number, fc: number, tr: number, tc: number) => Promise<void>,
  onBoard: () => void
): Promise<void> {
  const [dr, dc] = delta(dir);
  let prevR = r;
  let prevC = c;
  let nr = r + dr;
  let nc = c + dc;

  while (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
    await onBullet(prevR, prevC, nr, nc);
    const hit = board[nr][nc];
    if (hit.k === 'gem') {
      board[nr][nc] = { k: 'empty' };
      onBoard();
    } else if (hit.k === 'rocket') {
      const nextDir = hit.dir;
      await consumeAndWalk(board, nr, nc, nextDir, onBullet, onBoard);
    }
    prevR = nr;
    prevC = nc;
    nr += dr;
    nc += dc;
  }
}
