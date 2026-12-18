const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('high-score');
const timeEl = document.getElementById('time');
const startBtn = document.getElementById('start-button');
const restartBtn = document.getElementById('restart-button');

// Read colors directly from your CSS :root variables
const styles = getComputedStyle(document.documentElement);
const COLORS = {
    bg: styles.getPropertyValue('--bg').trim() || '#0f172a',
    grid: styles.getPropertyValue('--grid').trim() || '#162033',
    snake: styles.getPropertyValue('--snake').trim() || '#22c55e',
    head: styles.getPropertyValue('--head').trim() || '#4ade80',
    food: styles.getPropertyValue('--food').trim() || '#ef4444',
    text: styles.getPropertyValue('--text').trim() || '#f8fafc'
};

// Grid settings (works for square or wide canvases)
const GRID_SIZE = 20;
const TILE_COLS = Math.floor(canvas.width / GRID_SIZE);
const TILE_ROWS = Math.floor(canvas.height / GRID_SIZE);

// Game state
let snake = [];
let food = { x: 0, y: 0 };
let dx = 1;
let dy = 0;
let nextDx = 1;
let nextDy = 0;
let score = 0;
let highScore = Number(localStorage.getItem('snakeHighScore')) || 0;
let seconds = 0;
let gameLoop = null;
let timerLoop = null;
let isRunning = false;

highScoreEl.textContent = highScore;

function setButtonVisibility(state) {
    if (state === 'idle') {
        startBtn.style.display = 'inline-block';
        restartBtn.style.display = 'none';
    } else if (state === 'playing') {
        startBtn.style.display = 'none';
        restartBtn.style.display = 'none';
    } else if (state === 'gameover') {
        startBtn.style.display = 'none';
        restartBtn.style.display = 'inline-block';
    }
}

function initGame() {
    const startX = Math.floor(TILE_COLS / 2);
    const startY = Math.floor(TILE_ROWS / 2);

    snake = [
        { x: startX, y: startY },
        { x: startX - 1, y: startY },
        { x: startX - 2, y: startY }
    ];

    dx = 1;
    dy = 0;
    nextDx = 1;
    nextDy = 0;
    score = 0;
    seconds = 0;

    scoreEl.textContent = score;
    timeEl.textContent = '00:00';

    setButtonVisibility('idle');
    spawnFood();
    draw();
}

function startGame() {
    if (isRunning) return;
    isRunning = true;
    setButtonVisibility('playing');

    gameLoop = setInterval(update, 110);
    timerLoop = setInterval(() => {
        seconds++;
        const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
        const secs = String(seconds % 60).padStart(2, '0');
        timeEl.textContent = `${mins}:${secs}`;
    }, 1000);
}

function stopGame() {
    isRunning = false;
    clearInterval(gameLoop);
    clearInterval(timerLoop);
    gameLoop = null;
    timerLoop = null;
}

function restartGame() {
    stopGame();
    initGame();
    startGame();
}

function spawnFood() {
    food = {
        x: Math.floor(Math.random() * TILE_COLS),
        y: Math.floor(Math.random() * TILE_ROWS)
    };

    // Avoid spawning food on top of the snake
    if (snake.some(part => part.x === food.x && part.y === food.y)) {
        spawnFood();
    }
}

function update() {
    // Apply buffered direction to prevent instant 180-degree self-collision
    dx = nextDx;
    dy = nextDy;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Wall collision
    if (head.x < 0 || head.x >= TILE_COLS || head.y < 0 || head.y >= TILE_ROWS) {
        gameOver();
        return;
    }

    // Self collision
    if (snake.some(part => part.x === head.x && part.y === head.y)) {
        gameOver();
        return;
    }

    snake.unshift(head);

    // Eating food
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreEl.textContent = score;

        if (score > highScore) {
            highScore = score;
            highScoreEl.textContent = highScore;
            localStorage.setItem('snakeHighScore', highScore);
        }

        spawnFood();
    } else {
        snake.pop();
    }

    draw();
}

function draw() {
    // Board background
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle grid lines
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= canvas.width; x += GRID_SIZE) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += GRID_SIZE) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // Food
    ctx.fillStyle = COLORS.food;
    ctx.fillRect(
        food.x * GRID_SIZE + 1,
        food.y * GRID_SIZE + 1,
        GRID_SIZE - 2,
        GRID_SIZE - 2
    );

    // Snake
    snake.forEach((part, index) => {
        ctx.fillStyle = index === 0 ? COLORS.head : COLORS.snake;
        ctx.fillRect(
            part.x * GRID_SIZE + 1,
            part.y * GRID_SIZE + 1,
            GRID_SIZE - 2,
            GRID_SIZE - 2
        );
    });
}

function gameOver() {
    stopGame();
    setButtonVisibility('gameover');

    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Game Over', canvas.width / 2, canvas.height / 2 - 10);

    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Click Restart Game to play again', canvas.width / 2, canvas.height / 2 + 25);
}

// Controls: Arrow keys or WASD
window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
    }
    if (!isRunning) return;

    switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            if (dy === 0) { nextDx = 0; nextDy = -1; }
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            if (dy === 0) { nextDx = 0; nextDy = 1; }
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            if (dx === 0) { nextDx = -1; nextDy = 0; }
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            if (dx === 0) { nextDx = 1; nextDy = 0; }
            break;
    }
});

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', restartGame);

// Render initial board before the player clicks Start
initGame();
