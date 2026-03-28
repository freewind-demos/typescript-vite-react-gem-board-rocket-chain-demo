# 宝石棋盘 · 火箭筒连锁与子弹动画

## 简介

在 8×8 棋盘上，用圆形表示同色宝石，用火箭 emoji（🚀）表示带朝向的火箭筒。双击某一火箭，它会沿朝向发射：子弹从当前格中心飞到下一格中心，沿途炸掉宝石；若击中另一枚火箭，会先触发该火箭的整条射线（递归连锁），再回到原射线继续向前，直到飞出棋盘。每段飞行使用 Web Animations API 做匀速位移动画。

## 快速开始

### 环境要求

Node.js 18 或以上。

### 运行

```bash
cd typescript-vite-react-gem-board-rocket-chain-demo
npm install --legacy-peer-deps
npm run dev
```

`package.json` 里 `dev` 已带 `--host --open`，会绑定局域网并尝试打开浏览器。

### 构建

```bash
npm run build
npm run preview
```

## 概念讲解

### 第一部分：棋盘状态

每个格子是三种之一：宝石、空格、火箭（带 `up | down | left | right`）。状态用二维数组 `Cell[][]` 表示，见 `rocket-logic.ts` 中的类型定义。

### 第二部分：发射与射线

双击火箭时，先清空该格（火箭已发射），再沿方向逐格前进。对每一格：先播放子弹从「上一格中心」到「当前格中心」的动画，再根据格子内容处理。

核心递归逻辑如下（与仓库中实现一致，仅作说明）：

```ts
// 清空 (r,c) 的火箭后，沿 dir 发射
async function consumeAndWalk(board, r, c, dir, onBullet, onBoard) {
  board[r][c] = { k: 'empty' };
  onBoard();
  await walkBeam(board, r, c, dir, onBullet, onBoard);
}

async function walkBeam(board, r, c, dir, onBullet, onBoard) {
  let prevR = r,
    prevC = c;
  let nr = r + dr,
    nc = c + dc;
  while (在棋盘内) {
    await onBullet(prevR, prevC, nr, nc);
    if (宝石) 清空;
    else if (火箭) await consumeAndWalk(board, nr, nc, 该火箭朝向, ...);
    prevR = nr;
    prevC = nc;
    nr += dr;
    nc += dc;
  }
}
```

击中火箭时，先 `await` 完对方整条连锁，当前射线再从「被击中的那一格」的下一格继续，这样顺序清晰，也符合「先引爆再往前走」的观感。

### 第三部分：子弹动画

`App.tsx` 里用绝对定位的小圆点表示子弹，相对棋盘左上角计算格中心像素坐标；棋盘有 `padding`，因此中心点要加上与 `style.css` 中 `.board` 一致的 `BOARD_PAD` 偏移。每一段飞行使用 `element.animate([{ left: 起点 }, { left: 终点 }], { duration, easing: 'linear' })`，在 `animation` 结束后再改盘面，保证画面与数据同步。

### 第四部分：初始盘面

`createInitialBoard` 在「全宝石」底上覆盖火箭与空格，使第 2 行左侧火箭向右发射时能依次经过宝石、击中右侧向下火箭，再沿第 5 列触发后续火箭，便于一眼看出连锁。

## 完整示例

入口：`src/main.tsx` 挂载 `App`。

界面与动画：`src/App.tsx`。

规则与递归：`src/rocket-logic.ts`。

样式：`src/style.css`。

## 注意事项

Vite 8 与 `@vitejs/plugin-react` 的 peer 版本范围可能提示冲突，本项目使用 `npm install --legacy-peer-deps` 安装。

双击发射：若连锁时间较长，可用「重置盘面」恢复初始布局（发射过程中按钮会禁用）。

## 完整讲解（中文）

你可以把这个 Demo 想成简化版「直线火箭」道具：棋盘上每个格子要么是宝石、要么是空的、要么立着一枚火箭。火箭有个箭头方向，你**双击**它，它就朝那个方向「开一枪」。

**子弹怎么飞？** 程序不会一口气删掉整行，而是从一格中心飞到下一格中心，像真的有一颗光点沿着格子跳。每一跳播一小段匀速动画，这样你能清楚看到路径。

**宝石会怎样？** 子弹进入某个格子时，如果里面是宝石，就把这个格子变成空，相当于被炸掉。

**连锁是怎么回事？** 如果子弹进入的格子里还有另一枚火箭，就先记住你当前这条射线还没走完，**先**让被击中的那枚火箭也做一次完整发射（它自己朝自己的方向一格一格跳，路上同样可以炸宝石、再引爆别的火箭）。等这枚火箭整条射线都处理完，再回到**原来**那条射线，从**被击中的格子再往前一格**继续飞。这样多个火箭会像接力一样依次触发。

**为什么用递归？** 因为「先处理分支、再回到主线」和程序里「先 await 子任务、再继续循环」天然一致，代码短、顺序不容易写错。

**像素为什么要对齐 padding？** 子弹是绝对定位在棋盘容器里的，棋盘又有内边距，格子的视觉中心要在「内边距加上行列偏移」的位置上算出来，否则光点会偏到格子外面。把 `BOARD_PAD` 和 CSS 里 `.board` 的 padding 设成同一个数，就能对齐。

玩的时候建议从盘面上提示的那枚「朝右」的火箭开始双击，看光点向右、再向下、再拐弯，体会整条连锁。
