(() => {
  'use strict';

  const columns = 9;
  const rows = 16;
  const cell = 18;
  const boardX = 99;
  const boardY = 16;
  const pieces = [
    { cells: [[0, 0], [1, 0]], color: colors.cyan },
    { cells: [[0, 0], [0, 1], [1, 1]], color: colors.pink },
    { cells: [[0, 0], [1, 0], [2, 0]], color: colors.yellow },
    { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], color: colors.blue },
    { cells: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], color: colors.purple },
    { cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], color: colors.red },
  ];
  let board, active, next, cleared, fallTime;

  function emptyRow() {
    return Array(columns).fill(null);
  }

  function pick() {
    return pieces[Math.floor(Math.random() * pieces.length)];
  }

  function fits(cells, x, y) {
    return cells.every(([dx, dy]) => {
      const col = x + dx;
      const row = y + dy;
      return col >= 0 && col < columns && row >= 0 && row < rows && !board[row][col];
    });
  }

  function spawn() {
    active = { ...next, x: 3, y: 0, dropping: false };
    next = pick();
    fallTime = 0;
  }

  function reset() {
    board = Array.from({ length: rows }, emptyRow);
    next = pick();
    cleared = 0;
    $('blocksRows').textContent = cleared;
    spawn();
  }

  function lock(game) {
    for (const [dx, dy] of active.cells) {
      board[active.y + dy][active.x + dx] = active.color;
    }
    board = board.filter(row => row.includes(null));
    const removed = rows - board.length;
    if (removed) {
      board.unshift(...Array.from({ length: removed }, emptyRow));
      cleared += removed;
      game.score += 100 * removed ** 2;
      $('blocksRows').textContent = cleared;
      setScore(game);
    }
    spawn();
    if (!fits(active.cells, active.x, active.y)) {
      game.running = false;
      game.over = true;
      setStatus(game, 'GAME OVER');
    }
  }

  function lower(game) {
    if (fits(active.cells, active.x, active.y + 1)) active.y++;
    else lock(game);
    fallTime = 0;
  }

  function landingRow() {
    let y = active.y;
    while (fits(active.cells, active.x, y + 1)) y++;
    return y;
  }

  function act(key) {
    const game = games.blocks;
    if (!game.running || active.dropping) return;
    switch (key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        const x = active.x + (key === 'ArrowLeft' ? -1 : 1);
        if (fits(active.cells, x, active.y)) active.x = x;
        break;
      }
      case 'ArrowUp': {
        const bottom = Math.max(...active.cells.map(([, y]) => y));
        const rotated = active.cells.map(([x, y]) => [bottom - y, x]);
        const offset = [0, -1, 1, -2, 2].find(dx => fits(rotated, active.x + dx, active.y));
        if (offset !== undefined) {
          active.cells = rotated;
          active.x += offset;
        }
        break;
      }
      case 'ArrowDown':
        lower(game);
        break;
      case 'Space':
        active.dropping = true;
        fallTime = 0;
        break;
    }
  }

  function update(game, dt, wallDt) {
    fallTime += wallDt;
    const interval = active.dropping ? 0.035 : Math.max(0.17, 0.8 - cleared * 0.035);
    if (fallTime >= interval) {
      const remainder = fallTime - interval;
      const piece = active;
      lower(game);
      if (active === piece) fallTime = remainder;
    }
  }

  function drawCell(ctx, x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    ctx.fillStyle = '#ffffff40';
    ctx.fillRect(x + 2, y + 2, cell - 4, 3);
  }

  function draw(ctx, game) {
    ctx.fillStyle = '#080914';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    board.forEach((row, y) => row.forEach((color, x) => {
      const left = boardX + x * cell;
      const top = boardY + y * cell;
      ctx.fillStyle = '#211b35';
      ctx.fillRect(left, top, cell - 1, cell - 1);
      if (color) drawCell(ctx, left, top, color);
    }));

    pixelText(ctx, 'NEXT', 280, 44, 16, colors.yellow);
    next.cells.forEach(([x, y]) => drawCell(ctx, 280 + x * cell, 55 + y * cell, next.color));

    if (!game.over) {
      const landing = landingRow();
      ctx.strokeStyle = active.color;
      for (const [x, y] of active.cells) {
        const left = boardX + (active.x + x) * cell;
        ctx.strokeRect(left + 3, boardY + (landing + y) * cell + 3, cell - 6, cell - 6);
        drawCell(ctx, left, boardY + (active.y + y) * cell, active.color);
      }
    }

    if (!game.running) {
      ctx.fillStyle = '#080914dd';
      ctx.fillRect(boardX, 121, columns * cell, 72);
      const heading = game.over ? 'GAME OVER' : 'TETRIS';
      ctx.font = '16px monospace';
      pixelText(ctx, heading, 180 - ctx.measureText(heading).width / 2, 152, 16, colors.yellow);
      pixelText(ctx, 'PRESS START', 134, 174, 14);
    }
  }

  reset();
  register('blocks', 'blocksCanvas', 'blocksScore', 'blocksStatus', update, draw);
  games.blocks.reset = reset;

  window.addEventListener('keydown', event => {
    if (event.repeat && ['ArrowUp', ' '].includes(event.key)) return;
    act(event.key === ' ' ? 'Space' : event.key);
  });
  document.querySelectorAll('[data-block-action]').forEach(button => {
    button.addEventListener('click', () => act(button.dataset.blockAction));
  });
})();
