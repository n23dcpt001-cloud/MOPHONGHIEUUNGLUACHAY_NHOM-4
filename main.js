import { PaperGrid } from './PaperGrid.js';
import { Lighter } from './Lighter.js';
import { ParticleSystem } from './ParticleSystem.js';
import { SoundManager } from './SoundManager.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Lấy các phần tử giao diện điều khiển
const windSlider = document.getElementById('windSlider');
const windVal = document.getElementById('windVal');
const speedSlider = document.getElementById('speedSlider');
const speedVal = document.getElementById('speedVal');
const debugToggle = document.getElementById('debugToggle');
const soundToggle = document.getElementById('soundToggle');
const resetBtn = document.getElementById('resetBtn');

const paper = new PaperGrid(250, 100, 300, 400, 4);
const lighter = new Lighter();
const particles = new ParticleSystem(2400);
const sound = new SoundManager();

// Biến trạng thái mô phỏng
let windX = 0;
let burnSpeed = 1.0;
let debugMode = false;
let lastTime = 0;
let fps = 60;

// Sự kiện bảng điều khiển
windSlider.addEventListener('input', (e) => {
    sound.init(); // Kích hoạt âm thanh ngay khi kéo thanh gió
    windX = Number(e.target.value);
    windVal.textContent = windX > 0 ? `+${windX} (Phải)` : windX < 0 ? `${windX} (Trái)` : '0';
});

speedSlider.addEventListener('input', (e) => {
    burnSpeed = Number(e.target.value);
    speedVal.textContent = `${burnSpeed.toFixed(1)}x`;
});

debugToggle.addEventListener('change', (e) => {
    debugMode = e.target.checked;
});

soundToggle.addEventListener('change', (e) => {
    sound.setEnabled(e.target.checked);
});

function resetSimulation() {
    paper.reset();
    particles.clear();
}

resetBtn.addEventListener('click', resetSimulation);

window.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') {
        resetSimulation();
    }
});

// Sự kiện chuột trên Canvas
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    lighter.setPosition(mouseX, mouseY);

    if (lighter.isPressed) {
        paper.igniteAt(lighter.x, lighter.y, 10);
    }
});

canvas.addEventListener('mousedown', () => {
    lighter.isPressed = true;
    sound.triggerLighterSpark(); // Phát tiếng đánh đá lửa "tách - xẹt"
    paper.igniteAt(lighter.x, lighter.y, 10);
});

window.addEventListener('mouseup', () => {
    lighter.isPressed = false;
});

canvas.addEventListener('mouseleave', () => {
    lighter.isVisible = false;
    lighter.isPressed = false;
});

function update(dt) {
    paper.update(dt, windX, burnSpeed);
    lighter.update(dt, windX);

    const burningCells = paper.getBurningCells();
    particles.emitFromPaper(burningCells, dt);
    particles.update(dt, windX);

    // Cập nhật đồng bộ âm thanh hột quẹt, lửa cháy và tiếng gió
    sound.update(dt, lighter.isPressed, burningCells.length, windX);

    return burningCells.length;
}

// Hàm vẽ bảng thông số kỹ thuật khi bật Chế độ Debug
function renderDebugHUD(burningCount) {
    ctx.save();
    ctx.fillStyle = 'rgba(13, 10, 32, 0.78)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.fillRect(15, 15, 235, 115);
    ctx.strokeRect(15, 15, 235, 115);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('DEBUG TELEMETRY (LEVEL 3)', 25, 34);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '12px monospace';
    ctx.fillText(`FPS: ${fps}`, 25, 54);
    ctx.fillText(`Hạt hoạt động: ${particles.activeCount} / ${particles.maxParticles}`, 25, 72);
    ctx.fillText(`Ô giấy đang cháy: ${burningCount} / ${paper.rows * paper.cols}`, 25, 90);
    ctx.fillText(`Vector gió X: ${windX} px/s`, 25, 108);

    // Vẽ mũi tên vector hướng gió ở góc trên phải Canvas
    const centerX = 720;
    const centerY = 45;
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - 40, centerY);
    ctx.lineTo(centerX + 40, centerY);
    ctx.stroke();

    if (windX !== 0) {
        const arrowEnd = centerX + (windX / 100) * 40;
        ctx.strokeStyle = '#f472b6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(arrowEnd, centerY);
        ctx.stroke();

        const dir = Math.sign(windX);
        ctx.beginPath();
        ctx.moveTo(arrowEnd, centerY);
        ctx.lineTo(arrowEnd - dir * 8, centerY - 5);
        ctx.lineTo(arrowEnd - dir * 8, centerY + 5);
        ctx.closePath();
        ctx.fillStyle = '#f472b6';
        ctx.fill();
    }

    ctx.restore();
}

function render(burningCount) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    paper.render(ctx, debugMode);
    particles.render(ctx);
    lighter.render(ctx);

    if (debugMode) {
        renderDebugHUD(burningCount);
    }
}

function gameLoop(timestamp) {
    const rawDt = (timestamp - lastTime) / 1000;
    const dt = Math.min(rawDt, 0.05);
    lastTime = timestamp;

    if (rawDt > 0) {
        fps = Math.round(fps * 0.9 + (1 / rawDt) * 0.1);
    }

    const burningCount = update(dt);
    render(burningCount);

    requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);