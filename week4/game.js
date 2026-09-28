// 별 조각 받기: 떨어지는 별(★)을 받고, 돌(●)을 피하는 짧은 게임
const canvas = document.querySelector("#game");
const ctx = canvas.getContext("2d");
const startBtn = document.querySelector("#startBtn");
const resultEl = document.querySelector("#result");
const scoreEl = document.querySelector("#score");
const livesEl = document.querySelector("#lives");
const timeEl = document.querySelector("#time");

const W = canvas.width;      // 480
const H = canvas.height;     // 320
const GAME_TIME = 30;        // 제한 시간(초)
const GOAL = 12;             // 목표 점수
const MAX_LIVES = 3;

let running = false;
let score = 0;
let lives = MAX_LIVES;
let timeLeft = GAME_TIME;
let endTime = 0;
let spawnId = null;
let rafId = null;

let basket = { x: W / 2, w: 76, h: 16, y: H - 34 };
let items = [];   // 떨어지는 물체들

function reset() {
  score = 0;
  lives = MAX_LIVES;
  timeLeft = GAME_TIME;
  items = [];
  basket.x = W / 2;
  scoreEl.textContent = "0";
  livesEl.textContent = String(MAX_LIVES);
  timeEl.textContent = String(GAME_TIME);
  resultEl.textContent = "";
}

function spawnItem() {
  const type = Math.random() < 0.72 ? "star" : "rock";
  items.push({
    x: 20 + Math.random() * (W - 40),
    y: -24,
    vy: 2 + Math.random() * 1.6,
    r: 13,
    type: type
  });
}

function draw() {
  // 밤하늘 배경
  ctx.clearRect(0, 0, W, H);
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#12122e");
  sky.addColorStop(1, "#1f2a5a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // 떨어지는 물체
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const item of items) {
    ctx.font = item.type === "star" ? "26px sans-serif" : "24px sans-serif";
    ctx.fillStyle = item.type === "star" ? "#ffd43b" : "#e03131";
    ctx.fillText(item.type === "star" ? "★" : "●", item.x, item.y);
  }

  // 바구니
  ctx.fillStyle = "#e6a23c";
  ctx.beginPath();
  ctx.roundRect(basket.x - basket.w / 2, basket.y, basket.w, basket.h, 8);
  ctx.fill();
}

function update() {
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    item.y += item.vy;

    // 바구니에 닿았는지 판단
    const inX = Math.abs(item.x - basket.x) <= basket.w / 2 + item.r * 0.5;
    const reached = item.y + item.r >= basket.y;

    if (reached && inX) {
      if (item.type === "star") score += 1;
      else lives -= 1;
      items.splice(i, 1);
      continue;
    }

    // 바닥을 지나면 제거 (별을 놓쳐도 감점 없음)
    if (item.y - item.r > H) {
      items.splice(i, 1);
    }
  }

  if (lives < 0) lives = 0;
  scoreEl.textContent = String(score);
  livesEl.textContent = String(lives);
  timeEl.textContent = String(Math.ceil(timeLeft));
}

function loop() {
  if (!running) return;

  timeLeft = Math.max(0, (endTime - performance.now()) / 1000);
  update();
  draw();

  if (lives <= 0 || timeLeft <= 0) {
    finish();
    return;
  }
  rafId = requestAnimationFrame(loop);
}

function finish() {
  running = false;
  clearInterval(spawnId);
  cancelAnimationFrame(rafId);

  if (score >= GOAL) {
    resultEl.textContent = "🎉 성공! " + score + "점을 모았습니다.";
  } else {
    resultEl.textContent = "아쉽습니다. 이번 점수는 " + score + "점입니다. " + GOAL + "점을 목표로 다시 도전해 보세요.";
  }
  startBtn.textContent = "다시 시작";
}

function start() {
  // 이전 타이머·애니메이션을 정리해 중복 실행을 막음
  reset();
  clearInterval(spawnId);
  cancelAnimationFrame(rafId);

  running = true;
  endTime = performance.now() + GAME_TIME * 1000;
  spawnId = setInterval(spawnItem, 700);
  startBtn.textContent = "다시 시작";
  rafId = requestAnimationFrame(loop);
}

// 화면(디스플레이) 좌표를 그림(canvas) 좌표로 환산
function pointerX(e) {
  const rect = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  return (clientX - rect.left) * (W / rect.width);
}

function moveBasket(clientX) {
  basket.x = Math.min(W - basket.w / 2, Math.max(basket.w / 2, clientX));
}

canvas.addEventListener("pointermove", function (e) {
  if (running) moveBasket(pointerX(e));
});
canvas.addEventListener("pointerdown", function (e) {
  if (running) moveBasket(pointerX(e));
});

window.addEventListener("keydown", function (e) {
  if (!running) return;
  if (e.key === "ArrowLeft") moveBasket(basket.x - 20);
  if (e.key === "ArrowRight") moveBasket(basket.x + 20);
});

startBtn.addEventListener("click", start);
reset();
draw();