import "./style.css";
import { bit, levels } from "./levels.js";

const app = document.querySelector("#app");

app.innerHTML = `
  <main class="shell">
    <section class="stage-wrap">
      <canvas class="stage" width="1280" height="900" aria-label="Game board"></canvas>
    </section>
    <aside class="panel">
      <div class="brand">
        <img src="./assets/logo.svg" alt="Frame of Reference" />
        <p class="lede">Assemble a perfect route by sliding and rotating oversized acetate sheets around a fixed brass frame. The path must connect the entry to the exit, touch every star, and leave no loose ends.</p>
      </div>
      <section class="status-card">
        <p class="eyebrow">Current Puzzle</p>
        <div class="title-row">
          <h2 id="level-title"></h2>
          <span class="count" id="level-count"></span>
        </div>
        <p class="intro" id="level-intro"></p>
        <div class="status-row">
          <span class="pill" id="moves-pill">Moves: 0</span>
          <span class="pill" id="stars-pill">Stars: 0 / 0</span>
          <span class="pill" id="status-pill">Status: In progress</span>
        </div>
        <div class="banner" id="win-banner"></div>
      </section>
      <section class="controls-card">
        <p class="eyebrow">Controls</p>
        <div class="controls-grid">
          <button class="action" id="rotate-left">Rotate Left</button>
          <button class="action" id="rotate-right">Rotate Right</button>
          <button class="action" id="reset-level">Reset Level</button>
          <button class="action" id="next-level">Next Puzzle</button>
        </div>
        <p class="hint">Select a sheet, then drag it or use the arrow keys to nudge it. Press <strong>Q</strong> / <strong>E</strong> to rotate. You can also click a sheet directly on the desk.</p>
      </section>
      <section class="sheets-card">
        <p class="eyebrow">Sheets</p>
        <div class="sheet-buttons" id="sheet-buttons"></div>
      </section>
      <section class="level-card">
        <p class="eyebrow">Progress</p>
        <div class="level-buttons" id="level-buttons"></div>
      </section>
    </aside>
  </main>
`;

const canvas = document.querySelector(".stage");
const ctx = canvas.getContext("2d");
const stageWrap = document.querySelector(".stage-wrap");

const ui = {
  title: document.querySelector("#level-title"),
  count: document.querySelector("#level-count"),
  intro: document.querySelector("#level-intro"),
  moves: document.querySelector("#moves-pill"),
  stars: document.querySelector("#stars-pill"),
  status: document.querySelector("#status-pill"),
  banner: document.querySelector("#win-banner"),
  sheetButtons: document.querySelector("#sheet-buttons"),
  levelButtons: document.querySelector("#level-buttons"),
  nextLevel: document.querySelector("#next-level"),
};

const audio = {
  enabled: false,
  music: null,
};

const progressKey = "frame-of-reference-progress";
const savedProgress = Number.parseInt(localStorage.getItem(progressKey) || "1", 10);

const state = {
  levelIndex: 0,
  unlocked: Math.min(levels.length, Math.max(1, savedProgress)),
  moves: 0,
  selectedSheetId: null,
  solved: false,
  sheets: [],
  drag: null,
  viewport: { width: 1280, height: 900, cell: 90, boardX: 260, boardY: 170, boardPx: 450 },
  sparkles: [],
};

function rotateMask(mask, turns) {
  let current = mask;
  for (let i = 0; i < ((turns % 4) + 4) % 4; i += 1) {
    let next = 0;
    if (current & bit.N) next |= bit.E;
    if (current & bit.E) next |= bit.S;
    if (current & bit.S) next |= bit.W;
    if (current & bit.W) next |= bit.N;
    current = next;
  }
  return current;
}

function portBit(dir) {
  return { N: bit.N, E: bit.E, S: bit.S, W: bit.W }[dir];
}

function opposite(mask) {
  if (mask === bit.N) return bit.S;
  if (mask === bit.E) return bit.W;
  if (mask === bit.S) return bit.N;
  if (mask === bit.W) return bit.E;
  return 0;
}

function loadLevel(index) {
  state.levelIndex = index;
  const level = levels[index];
  state.moves = 0;
  state.solved = false;
  state.sparkles = [];
  state.sheets = level.sheets.map((entry, order) => ({
    ...entry,
    x: entry.start.x,
    y: entry.start.y,
    rot: entry.start.rot,
    z: order,
  }));
  state.selectedSheetId = state.sheets[0]?.id || null;
  syncUI();
}

function selectSheet(sheetId) {
  state.selectedSheetId = sheetId;
  const maxZ = Math.max(...state.sheets.map((sheet) => sheet.z), 0);
  const target = state.sheets.find((sheet) => sheet.id === sheetId);
  if (target) target.z = maxZ + 1;
  syncSheetButtons();
}

function syncLevelButtons() {
  ui.levelButtons.innerHTML = "";
  levels.forEach((level, index) => {
    const button = document.createElement("button");
    button.className = `level-btn${index === state.levelIndex ? " active" : ""}`;
    button.textContent = `${index + 1}`;
    button.disabled = index + 1 > state.unlocked;
    button.addEventListener("click", () => loadLevel(index));
    ui.levelButtons.append(button);
  });
}

function syncSheetButtons() {
  ui.sheetButtons.innerHTML = "";
  state.sheets
    .slice()
    .sort((a, b) => a.label.localeCompare(b.label))
    .forEach((sheet) => {
      const button = document.createElement("button");
      button.className = `sheet-btn${sheet.id === state.selectedSheetId ? " active" : ""}`;
      button.innerHTML = `<span class="swatch" style="background:${sheet.color}"></span><span>${sheet.label}</span>`;
      button.addEventListener("click", () => selectSheet(sheet.id));
      ui.sheetButtons.append(button);
    });
}

function syncUI() {
  const level = levels[state.levelIndex];
  const analysis = evaluateLevel();
  ui.title.textContent = level.title;
  ui.count.textContent = `Puzzle ${state.levelIndex + 1} / ${levels.length}`;
  ui.intro.textContent = level.intro;
  ui.moves.textContent = `Moves: ${state.moves}`;
  ui.stars.textContent = `Stars: ${analysis.hitStars} / ${level.stars.length}`;
  ui.status.textContent = state.solved ? "Status: Solved" : "Status: In progress";
  ui.banner.className = `banner${state.solved ? " show" : ""}`;
  ui.banner.textContent = state.solved
    ? state.levelIndex === levels.length - 1
      ? "All eight puzzles complete. The master sheet is aligned."
      : "Route complete. Advance when you're ready."
    : "";
  syncSheetButtons();
  syncLevelButtons();
}

function getLevel() {
  return levels[state.levelIndex];
}

function boardGeometry() {
  const wrap = stageWrap.getBoundingClientRect();
  const size = getLevel().size;
  const paddingX = Math.min(120, wrap.width * 0.09);
  const paddingY = Math.min(110, wrap.height * 0.09);
  const boardPx = Math.min(wrap.width - paddingX * 2, wrap.height - paddingY * 2, 620);
  const boardX = Math.round((wrap.width - boardPx) * 0.47);
  const boardY = Math.round((wrap.height - boardPx) * 0.5);
  return {
    width: wrap.width,
    height: wrap.height,
    cell: boardPx / size,
    boardX,
    boardY,
    boardPx,
  };
}

function resize() {
  const rect = stageWrap.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  canvas.style.width = `${rect.width}px`;
  canvas.style.height = `${rect.height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.viewport = boardGeometry();
}

function visibleMaskAt(sheet, x, y) {
  const size = sheet.pattern.length;
  const localX = x - sheet.x;
  const localY = y - sheet.y;
  if (localX < 0 || localY < 0 || localX >= size || localY >= size) return 0;
  const turns = ((sheet.rot % 4) + 4) % 4;
  let rx = localX;
  let ry = localY;
  if (turns === 1) {
    rx = localY;
    ry = size - 1 - localX;
  } else if (turns === 2) {
    rx = size - 1 - localX;
    ry = size - 1 - localY;
  } else if (turns === 3) {
    rx = size - 1 - localY;
    ry = localX;
  }
  return rotateMask(sheet.pattern[ry][rx], turns);
}

function evaluateLevel() {
  const level = getLevel();
  const size = level.size;
  const board = Array.from({ length: size }, () => Array(size).fill(0));

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      state.sheets.forEach((sheet) => {
        board[y][x] |= visibleMaskAt(sheet, x, y);
      });
    }
  }

  const blocked = new Set(level.blockers.map(({ x, y }) => `${x},${y}`));
  const starSet = new Set(level.stars.map(({ x, y }) => `${x},${y}`));

  const sourcePort = portBit(level.source.dir);
  const goalPort = portBit(level.goal.dir);
  board[level.source.y][level.source.x] |= sourcePort;
  board[level.goal.y][level.goal.x] |= goalPort;

  const directions = [
    { bit: bit.N, dx: 0, dy: -1 },
    { bit: bit.E, dx: 1, dy: 0 },
    { bit: bit.S, dx: 0, dy: 1 },
    { bit: bit.W, dx: -1, dy: 0 },
  ];

  let openEnds = 0;
  let hitStars = 0;
  let activeCount = 0;
  let connectionCount = 0;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const key = `${x},${y}`;
      const mask = board[y][x];
      if (blocked.has(key) && mask !== 0) {
        openEnds += 10;
      }
      if (mask !== 0) {
        activeCount += 1;
        if (starSet.has(key)) hitStars += 1;
      }
      for (const dir of directions) {
        if (!(mask & dir.bit)) continue;
        const nx = x + dir.dx;
        const ny = y + dir.dy;
        const neighbor = board[ny]?.[nx] || 0;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) {
          const isSource = x === level.source.x && y === level.source.y && dir.bit === sourcePort;
          const isGoal = x === level.goal.x && y === level.goal.y && dir.bit === goalPort;
          if (!isSource && !isGoal) openEnds += 1;
        } else if (!(neighbor & opposite(dir.bit))) {
          openEnds += 1;
        } else if (dir.bit === bit.E || dir.bit === bit.S) {
          connectionCount += 1;
        }
      }
    }
  }

  const start = `${level.source.x},${level.source.y}`;
  const target = `${level.goal.x},${level.goal.y}`;
  const seen = new Set();
  const queue = board[level.source.y][level.source.x] ? [[level.source.x, level.source.y]] : [];
  while (queue.length) {
    const [x, y] = queue.shift();
    const key = `${x},${y}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const mask = board[y][x];
    directions.forEach((dir) => {
      if (!(mask & dir.bit)) return;
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) return;
      const neighbor = board[ny][nx];
      if (neighbor & opposite(dir.bit)) queue.push([nx, ny]);
    });
  }

  const connected = seen.has(target);
  const fullyConnected = activeCount === seen.size;
  const starsSatisfied = hitStars === level.stars.length;

  return {
    board,
    blocked,
    openEnds,
    connected,
    fullyConnected,
    starsSatisfied,
    hitStars,
    solved:
      connected &&
      fullyConnected &&
      starsSatisfied &&
      openEnds === 0 &&
      board[level.source.y][level.source.x] !== 0 &&
      board[level.goal.y][level.goal.x] !== 0,
    connectionCount,
  };
}

function moveSelected(dx, dy) {
  const sheet = state.sheets.find((entry) => entry.id === state.selectedSheetId);
  if (!sheet || state.solved) return;
  sheet.x += dx;
  sheet.y += dy;
  state.moves += 1;
  playSound("move");
  afterAction();
}

function rotateSelected(dir) {
  const sheet = state.sheets.find((entry) => entry.id === state.selectedSheetId);
  if (!sheet || state.solved) return;
  sheet.rot = (sheet.rot + dir + 4) % 4;
  state.moves += 1;
  playSound("rotate");
  afterAction();
}

function resetLevel() {
  loadLevel(state.levelIndex);
  playSound("reset");
}

function nextLevel() {
  if (state.levelIndex < Math.min(levels.length - 1, state.unlocked - 1)) {
    loadLevel(state.levelIndex + 1);
  }
}

function afterAction() {
  const analysis = evaluateLevel();
  if (analysis.solved && !state.solved) {
    state.solved = true;
    spawnSparkles();
    playSound("solve");
    if (state.unlocked < levels.length && state.levelIndex + 2 > state.unlocked) {
      state.unlocked = state.levelIndex + 2;
      localStorage.setItem(progressKey, String(state.unlocked));
    }
  }
  syncUI();
}

function drawDesk() {
  const { width, height } = state.viewport;
  const glow = ctx.createRadialGradient(width * 0.2, height * 0.1, 10, width * 0.2, height * 0.1, width * 0.9);
  glow.addColorStop(0, "rgba(255,244,208,0.2)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
}

function drawSheet(sheet, selected) {
  const { boardX, boardY, cell } = state.viewport;
  const size = getLevel().size;
  const x = boardX + sheet.x * cell;
  const y = boardY + sheet.y * cell;
  const px = size * cell;

  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = hexToRgba(sheet.color, selected ? 0.22 : 0.16);
  ctx.strokeStyle = hexToRgba("#fff7eb", selected ? 0.55 : 0.28);
  ctx.lineWidth = selected ? 3 : 2;
  roundRect(ctx, 0, 0, px, px, 18);
  ctx.fill();
  ctx.stroke();

  for (let gy = 0; gy <= size; gy += 1) {
    ctx.strokeStyle = hexToRgba(sheet.ink, 0.12);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, gy * cell);
    ctx.lineTo(px, gy * cell);
    ctx.stroke();
  }
  for (let gx = 0; gx <= size; gx += 1) {
    ctx.beginPath();
    ctx.moveTo(gx * cell, 0);
    ctx.lineTo(gx * cell, px);
    ctx.stroke();
  }

  ctx.fillStyle = hexToRgba("#fff5d9", 0.88);
  roundRect(ctx, 18, -22, 120, 32, 10);
  ctx.fill();
  ctx.fillStyle = sheet.ink;
  ctx.font = "700 16px Trebuchet MS";
  ctx.fillText(sheet.label, 32, 0);

  ctx.globalAlpha = 0.8;
  drawPattern(sheet);
  ctx.restore();
}

function drawPattern(sheet) {
  const cell = state.viewport.cell;
  const size = sheet.pattern.length;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const mask = rotateMask(sheet.pattern[y][x], sheet.rot);
      const position = rotatedCellPosition(x, y, size, sheet.rot);
      drawMask(mask, position.x * cell, position.y * cell, cell, sheet.ink, 0.9);
    }
  }
}

function rotatedCellPosition(x, y, size, rot) {
  const turns = ((rot % 4) + 4) % 4;
  if (turns === 0) return { x, y };
  if (turns === 1) return { x: size - 1 - y, y: x };
  if (turns === 2) return { x: size - 1 - x, y: size - 1 - y };
  return { x: y, y: size - 1 - x };
}

function drawFrame(analysis) {
  const level = getLevel();
  const { boardX, boardY, boardPx, cell } = state.viewport;
  const framePad = 42;

  ctx.save();
  ctx.fillStyle = "rgba(241,228,197,0.92)";
  ctx.fillRect(boardX, boardY, boardPx, boardPx);
  ctx.strokeStyle = "rgba(97,73,41,0.18)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= level.size; i += 1) {
    ctx.beginPath();
    ctx.moveTo(boardX + i * cell, boardY);
    ctx.lineTo(boardX + i * cell, boardY + boardPx);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(boardX, boardY + i * cell);
    ctx.lineTo(boardX + boardPx, boardY + i * cell);
    ctx.stroke();
  }

  level.blockers.forEach(({ x, y }) => {
    const px = boardX + x * cell;
    const py = boardY + y * cell;
    ctx.fillStyle = "#5d5452";
    ctx.fillRect(px + 6, py + 6, cell - 12, cell - 12);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(px + 11, py + 11, cell - 22, 10);
  });

  level.stars.forEach(({ x, y }) => {
    const hit = analysis.board[y][x] !== 0;
    drawStar(boardX + (x + 0.5) * cell, boardY + (y + 0.5) * cell, cell * 0.17, hit ? "#ffdc7b" : "#9d8961");
  });

  for (let y = 0; y < level.size; y += 1) {
    for (let x = 0; x < level.size; x += 1) {
      const mask = analysis.board[y][x];
      if (!mask) continue;
      const ink = analysis.blocked.has(`${x},${y}`) ? "#6a3d3d" : "#2f2d29";
      drawMask(mask, boardX + x * cell, boardY + y * cell, cell, ink, 1);
    }
  }

  drawPort(level.source, "#69c0ff", "IN");
  drawPort(level.goal, "#ffbd6b", "OUT");

  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#7a5a2d";
  ctx.fillRect(boardX - framePad, boardY - framePad, boardPx + framePad * 2, framePad);
  ctx.fillRect(boardX - framePad, boardY + boardPx, boardPx + framePad * 2, framePad);
  ctx.fillRect(boardX - framePad, boardY, framePad, boardPx);
  ctx.fillRect(boardX + boardPx, boardY, framePad, boardPx);
  ctx.shadowBlur = 0;

  ctx.strokeStyle = "rgba(255,235,197,0.28)";
  ctx.lineWidth = 2;
  ctx.strokeRect(boardX - framePad + 8, boardY - framePad + 8, boardPx + (framePad - 8) * 2, boardPx + (framePad - 8) * 2);
}

function drawPort(port, color, label) {
  const { boardX, boardY, boardPx, cell } = state.viewport;
  let x = boardX + (port.x + 0.5) * cell;
  let y = boardY + (port.y + 0.5) * cell;
  let dx = 0;
  let dy = 0;
  if (port.dir === "W") dx = -cell * 0.52;
  if (port.dir === "E") dx = cell * 0.52;
  if (port.dir === "N") dy = -cell * 0.52;
  if (port.dir === "S") dy = cell * 0.52;
  x += dx;
  y += dy;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, cell * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(12,12,12,0.72)";
  ctx.font = `700 ${Math.max(10, cell * 0.18)}px Trebuchet MS`;
  ctx.fillText(label, x - cell * 0.15, y + cell * 0.42);
}

function drawMask(mask, x, y, cell, color, alpha) {
  if (!mask) return;
  const cx = x + cell / 2;
  const cy = y + cell / 2;
  ctx.save();
  ctx.strokeStyle = hexToRgba(color, alpha);
  ctx.lineWidth = Math.max(6, cell * 0.15);
  ctx.lineCap = "round";
  ctx.beginPath();
  if (mask & bit.N) {
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, y + cell * 0.16);
  }
  if (mask & bit.E) {
    ctx.moveTo(cx, cy);
    ctx.lineTo(x + cell * 0.84, cy);
  }
  if (mask & bit.S) {
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, y + cell * 0.84);
  }
  if (mask & bit.W) {
    ctx.moveTo(cx, cy);
    ctx.lineTo(x + cell * 0.16, cy);
  }
  ctx.stroke();
  ctx.fillStyle = hexToRgba(color, alpha);
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(4, cell * 0.075), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStar(cx, cy, radius, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (Math.PI / 5) * i;
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSparkles() {
  state.sparkles = state.sparkles.filter((sparkle) => sparkle.life > 0);
  state.sparkles.forEach((sparkle) => {
    sparkle.life -= 1;
    sparkle.x += sparkle.vx;
    sparkle.y += sparkle.vy;
    sparkle.vy += 0.01;
    drawStar(sparkle.x, sparkle.y, sparkle.r * (sparkle.life / sparkle.maxLife), sparkle.color);
  });
}

function spawnSparkles() {
  const { boardX, boardY, boardPx } = state.viewport;
  for (let i = 0; i < 24; i += 1) {
    state.sparkles.push({
      x: boardX + boardPx / 2,
      y: boardY + boardPx / 2,
      vx: (Math.random() - 0.5) * 4,
      vy: -Math.random() * 3 - 1,
      r: 10 + Math.random() * 8,
      life: 36 + Math.random() * 12,
      maxLife: 48,
      color: Math.random() > 0.5 ? "#ffd36f" : "#8ce8d7",
    });
  }
}

function render() {
  resize();
  ctx.clearRect(0, 0, state.viewport.width, state.viewport.height);
  drawDesk();
  const analysis = evaluateLevel();
  state.sheets
    .slice()
    .sort((a, b) => a.z - b.z)
    .forEach((sheet) => drawSheet(sheet, sheet.id === state.selectedSheetId));
  drawFrame(analysis);
  drawSparkles();
  requestAnimationFrame(render);
}

function pointerToBoard(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}

function sheetBounds(sheet) {
  const { boardX, boardY, cell } = state.viewport;
  const px = getLevel().size * cell;
  return {
    x: boardX + sheet.x * cell,
    y: boardY + sheet.y * cell,
    w: px,
    h: px,
  };
}

canvas.addEventListener("pointerdown", (event) => {
  unlockAudio();
  const point = pointerToBoard(event);
  const hit = state.sheets
    .slice()
    .sort((a, b) => b.z - a.z)
    .find((sheet) => {
      const bounds = sheetBounds(sheet);
      return point.x >= bounds.x && point.x <= bounds.x + bounds.w && point.y >= bounds.y - 24 && point.y <= bounds.y + bounds.h;
    });
  if (!hit || state.solved) return;
  selectSheet(hit.id);
  const bounds = sheetBounds(hit);
  state.drag = {
    sheetId: hit.id,
    originX: hit.x,
    originY: hit.y,
    startX: point.x,
    startY: point.y,
    cell: state.viewport.cell,
  };
  playSound("select");
});

canvas.addEventListener("pointermove", (event) => {
  if (!state.drag) return;
  const point = pointerToBoard(event);
  const sheet = state.sheets.find((entry) => entry.id === state.drag.sheetId);
  if (!sheet) return;
  sheet.x = state.drag.originX + Math.round((point.x - state.drag.startX) / state.drag.cell);
  sheet.y = state.drag.originY + Math.round((point.y - state.drag.startY) / state.drag.cell);
});

function endDrag() {
  if (!state.drag) return;
  const sheet = state.sheets.find((entry) => entry.id === state.drag.sheetId);
  if (sheet && (sheet.x !== state.drag.originX || sheet.y !== state.drag.originY)) {
    state.moves += 1;
    playSound("move");
    afterAction();
  }
  state.drag = null;
}

canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointerleave", endDrag);
canvas.addEventListener("pointercancel", endDrag);

window.addEventListener("keydown", (event) => {
  unlockAudio();
  if (event.key === "ArrowLeft") {
    moveSelected(-1, 0);
  } else if (event.key === "ArrowRight") {
    moveSelected(1, 0);
  } else if (event.key === "ArrowUp") {
    moveSelected(0, -1);
  } else if (event.key === "ArrowDown") {
    moveSelected(0, 1);
  } else if (event.key.toLowerCase() === "q") {
    rotateSelected(-1);
  } else if (event.key.toLowerCase() === "e") {
    rotateSelected(1);
  } else if (event.key.toLowerCase() === "r") {
    resetLevel();
  }
});

document.querySelector("#rotate-left").addEventListener("click", () => {
  unlockAudio();
  rotateSelected(-1);
});
document.querySelector("#rotate-right").addEventListener("click", () => {
  unlockAudio();
  rotateSelected(1);
});
document.querySelector("#reset-level").addEventListener("click", () => {
  unlockAudio();
  resetLevel();
});
ui.nextLevel.addEventListener("click", () => {
  unlockAudio();
  nextLevel();
});

function roundRect(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

function hexToRgba(hex, alpha) {
  const clean = hex.replace("#", "");
  const value = clean.length === 3 ? clean.split("").map((part) => part + part).join("") : clean;
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function playSound(name) {
  if (!audio.enabled) return;
  const base = {
    move: "./assets/audio/move.wav",
    rotate: "./assets/audio/rotate.wav",
    select: "./assets/audio/select.wav",
    reset: "./assets/audio/reset.wav",
    solve: "./assets/audio/solve.wav",
  }[name];
  if (!base) return;
  const sound = new Audio(base);
  sound.volume = name === "solve" ? 0.45 : 0.28;
  sound.play().catch(() => {});
}

function unlockAudio() {
  if (audio.enabled) return;
  audio.enabled = true;
  audio.music = new Audio("./assets/audio/music.wav");
  audio.music.loop = true;
  audio.music.volume = 0.26;
  audio.music.play().catch(() => {});
}

loadLevel(0);
window.__frameOfReference = {
  levels,
  state,
  loadLevel,
  selectSheet,
  evaluateLevel,
  setSheet(id, patch) {
    const sheet = state.sheets.find((entry) => entry.id === id);
    if (!sheet) return false;
    Object.assign(sheet, patch);
    afterAction();
    return true;
  },
};
render();
