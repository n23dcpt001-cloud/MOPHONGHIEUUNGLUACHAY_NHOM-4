const STATE = {
    INTACT: 0,
    BURNING: 1,
    ASH: 2,
    GONE: 3
};

export class PaperGrid {
    constructor(x, y, width, height, cellSize = 4) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.cellSize = cellSize;
        this.cols = Math.floor(width / cellSize);
        this.rows = Math.floor(height / cellSize);

        // Offscreen Canvas riêng cho tờ giấy để xử lý ánh sáng hắt lên giấy (source-atop)
        this.offCanvas = document.createElement('canvas');
        this.offCanvas.width = width;
        this.offCanvas.height = height;
        this.offCtx = this.offCanvas.getContext('2d');

        this.reset();
    }

    reset() {
        this.grid = [];
        for (let r = 0; r < this.rows; r++) {
            const row = [];
            for (let c = 0; c < this.cols; c++) {
                row.push({
                    state: STATE.INTACT,
                    fuel: 1.0,
                    heat: 0.0,
                    ashTimer: 0.0
                });
            }
            this.grid.push(row);
        }
    }

    igniteAt(mouseX, mouseY, radius = 10) {
        const centerCol = Math.floor((mouseX - this.x) / this.cellSize);
        const centerRow = Math.floor((mouseY - this.y) / this.cellSize);
        const cellRadius = Math.ceil(radius / this.cellSize);

        for (let r = centerRow - cellRadius; r <= centerRow + cellRadius; r++) {
            for (let c = centerCol - cellRadius; c <= centerCol + cellRadius; c++) {
                if (this.isValid(r, c)) {
                    const dist = Math.hypot(r - centerRow, c - centerCol);
                    if (dist <= cellRadius && this.grid[r][c].state === STATE.INTACT) {
                        this.grid[r][c].state = STATE.BURNING;
                        this.grid[r][c].heat = 1.0;
                    }
                }
            }
        }
    }

    isValid(r, c) {
        return r >= 0 && r < this.rows && c >= 0 && c < this.cols;
    }

    update(dt, windX = 0, burnSpeed = 1.0) {
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const cell = this.grid[r][c];

                if (cell.state === STATE.BURNING) {
                    cell.fuel -= (0.45 + Math.random() * 0.35) * burnSpeed * dt;
                    this.spreadHeat(r, c, dt, windX, burnSpeed);

                    if (cell.fuel <= 0) {
                        cell.fuel = 0;
                        cell.state = STATE.ASH;
                    }
                } else if (cell.state === STATE.ASH) {
                    cell.ashTimer += dt * burnSpeed;
                    if (cell.ashTimer > 1.2 + Math.random() * 0.8) {
                        cell.state = STATE.GONE;
                    }
                }
            }
        }
    }

    spreadHeat(row, col, dt, windX, burnSpeed) {
        const windFactor = windX / 100;

        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const nr = row + dr;
                const nc = col + dc;

                if (this.isValid(nr, nc)) {
                    const neighbor = this.grid[nr][nc];
                    if (neighbor.state === STATE.INTACT) {
                        const upwardBias = dr === -1 ? 1.35 : 1.0;

                        let windBias = 1.0;
                        if (dc === 1) windBias = Math.max(0.15, 1.0 + windFactor * 0.9);
                        if (dc === -1) windBias = Math.max(0.15, 1.0 - windFactor * 0.9);

                        neighbor.heat += (1.8 * Math.random() * upwardBias * windBias * burnSpeed) * dt;

                        if (neighbor.heat >= 1.0) {
                            neighbor.state = STATE.BURNING;
                        }
                    }
                }
            }
        }
    }

    render(ctx, debugMode = false) {
        const oCtx = this.offCtx;
        oCtx.clearRect(0, 0, this.width, this.height);

        const glowSources = [];

        // 1. Vẽ bề mặt giấy, viền xém nâu, than hồng và tro lên Offscreen Canvas
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const cell = this.grid[r][c];
                if (cell.state === STATE.GONE) continue;

                const px = c * this.cellSize;
                const py = r * this.cellSize;

                if (cell.state === STATE.INTACT) {
                    if (cell.heat > 0.15) {
                        const scorch = Math.min(1, (cell.heat - 0.15) / 0.85);
                        const red = Math.floor(244 - scorch * 155);
                        const green = Math.floor(241 - scorch * 195);
                        const blue = Math.floor(234 - scorch * 210);
                        oCtx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
                    } else {
                        oCtx.fillStyle = '#f4f1ea';
                    }
                    oCtx.fillRect(px, py, this.cellSize + 0.5, this.cellSize + 0.5);
                } else if (cell.state === STATE.ASH) {
                    oCtx.fillStyle = '#242120';
                    // Vẽ hình tròn hơi chồng lấn để làm mềm răng cưa lưới vuông
                    oCtx.beginPath();
                    oCtx.arc(px + this.cellSize / 2, py + this.cellSize / 2, this.cellSize * 0.68, 0, Math.PI * 2);
                    oCtx.fill();
                } else if (cell.state === STATE.BURNING) {
                    const rCol = Math.floor(150 + cell.fuel * 105);
                    const gCol = Math.floor(Math.pow(cell.fuel, 1.5) * 220);
                    oCtx.fillStyle = `rgb(${rCol}, ${gCol}, 0)`;

                    oCtx.beginPath();
                    oCtx.arc(px + this.cellSize / 2, py + this.cellSize / 2, this.cellSize * 0.72, 0, Math.PI * 2);
                    oCtx.fill();

                    if (cell.fuel > 0.35 && (r + c) % 4 === 0) {
                        glowSources.push({ x: px + this.cellSize / 2, y: py + this.cellSize / 2 });
                    }
                }
            }
        }

        // 2. Dùng 'source-atop' để ánh sáng cam của lửa chỉ hắt lên phần giấy còn lại
        if (glowSources.length > 0) {
            oCtx.save();
            oCtx.globalCompositeOperation = 'source-atop';
            for (const src of glowSources) {
                const glowRadius = 26;
                const grad = oCtx.createRadialGradient(src.x, src.y, 1, src.x, src.y, glowRadius);
                grad.addColorStop(0, 'rgba(255, 130, 20, 0.22)');
                grad.addColorStop(0.5, 'rgba(255, 70, 0, 0.08)');
                grad.addColorStop(1, 'rgba(255, 40, 0, 0)');

                oCtx.fillStyle = grad;
                oCtx.beginPath();
                oCtx.arc(src.x, src.y, glowRadius, 0, Math.PI * 2);
                oCtx.fill();
            }
            oCtx.restore();
        }

        // 3. Xuất tờ giấy hoàn chỉnh lên màn hình chính
        ctx.drawImage(this.offCanvas, this.x, this.y);

        // 4. Vẽ khung Debug nếu người dùng bật chế độ thuyết trình
        if (debugMode) {
            for (let r = 0; r < this.rows; r++) {
                for (let c = 0; c < this.cols; c++) {
                    if (this.grid[r][c].state === STATE.BURNING) {
                        ctx.strokeStyle = '#00ff66';
                        ctx.lineWidth = 0.8;
                        ctx.strokeRect(
                            this.x + c * this.cellSize,
                            this.y + r * this.cellSize,
                            this.cellSize,
                            this.cellSize
                        );
                    }
                }
            }
            ctx.strokeStyle = 'rgba(0, 200, 255, 0.5)';
            ctx.lineWidth = 1;
            ctx.strokeRect(this.x, this.y, this.width, this.height);
        }
    }

    getBurningCells() {
        const burning = [];
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                if (this.grid[r][c].state === STATE.BURNING) {
                    burning.push({
                        x: this.x + c * this.cellSize + this.cellSize / 2,
                        y: this.y + r * this.cellSize + this.cellSize / 2,
                        fuel: this.grid[r][c].fuel
                    });
                }
            }
        }
        return burning;
    }
}