const PARTICLE_TYPE = {
    FLAME: 0,  // Ngọn lửa uốn lượn
    SMOKE: 1,  // Khói xám cuộn lên
    EMBER: 2,  // Tàn lửa đỏ cam bay vọt
    ASH: 3     // Mảnh tro giấy đen bay lật
};

export class ParticleSystem {
    constructor(maxParticles = 2400) {
        this.maxParticles = maxParticles;
        this.activeCount = 0;
        this.poolCursor = 0;

        this.pool = Array.from({ length: maxParticles }, () => ({
            active: false,
            type: PARTICLE_TYPE.FLAME,
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            angle: 0,
            size: 10,
            startSize: 10,
            endSize: 2,
            stretchY: 1.0,
            age: 0,
            maxLife: 1,
            alpha: 1,
            baseAlpha: 1,
            swayFreq: 0,
            swayAmp: 0,
            phase: 0
        }));

        // Tạo sẵn các sprite hình lưỡi lửa có làm mờ mềm mại trên Offscreen Canvas
        this.sprites = {
            fireCore: this.createFlameWispSprite(64, [
                [0.0, 'rgba(255, 252, 210, 0.65)'],
                [0.4, 'rgba(255, 190, 40, 0.42)'],
                [0.8, 'rgba(255, 85, 0, 0.12)'],
                [1.0, 'rgba(255, 30, 0, 0.0)']
            ]),
            fireMid: this.createFlameWispSprite(64, [
                [0.0, 'rgba(255, 145, 20, 0.50)'],
                [0.45, 'rgba(235, 55, 0, 0.30)'],
                [0.85, 'rgba(160, 15, 0, 0.08)'],
                [1.0, 'rgba(100, 0, 0, 0.0)']
            ]),
            fireTip: this.createFlameWispSprite(64, [
                [0.0, 'rgba(200, 35, 0, 0.35)'],
                [0.5, 'rgba(130, 10, 0, 0.18)'],
                [1.0, 'rgba(60, 0, 0, 0.0)']
            ]),
            smoke: this.createRadialSprite(64, [
                [0.0, 'rgba(85, 85, 92, 0.22)'],
                [0.5, 'rgba(60, 60, 66, 0.11)'],
                [1.0, 'rgba(40, 40, 45, 0.0)']
            ]),
            ember: this.createRadialSprite(32, [
                [0.0, 'rgba(255, 240, 150, 0.95)'],
                [0.45, 'rgba(255, 100, 0, 0.65)'],
                [1.0, 'rgba(255, 30, 0, 0.0)']
            ])
        };
    }

    // Vẽ sprite hình lưỡi lửa (đáy tròn, ngọn thuôn nhọn) + làm mờ khử viền cứng
    createFlameWispSprite(size, colorStops) {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = size;
        offCanvas.height = size;
        const offCtx = offCanvas.getContext('2d');

        const cx = size / 2;
        const bottomY = size * 0.84;
        const topY = size * 0.14;

        offCtx.save();
        offCtx.filter = 'blur(2.5px)';

        const grad = offCtx.createRadialGradient(cx, size * 0.62, 2, cx, size * 0.5, size * 0.42);
        for (const [stop, color] of colorStops) {
            grad.addColorStop(stop, color);
        }

        offCtx.fillStyle = grad;
        offCtx.beginPath();
        offCtx.moveTo(cx, bottomY);
        offCtx.bezierCurveTo(size * 0.15, size * 0.78, size * 0.22, size * 0.38, cx, topY);
        offCtx.bezierCurveTo(size * 0.78, size * 0.38, size * 0.85, size * 0.78, cx, bottomY);
        offCtx.fill();
        offCtx.restore();

        return offCanvas;
    }

    createRadialSprite(size, colorStops) {
        const offCanvas = document.createElement('canvas');
        offCanvas.width = size;
        offCanvas.height = size;
        const offCtx = offCanvas.getContext('2d');

        const half = size / 2;
        const grad = offCtx.createRadialGradient(half, half, 0, half, half, half);
        for (const [stop, color] of colorStops) {
            grad.addColorStop(stop, color);
        }

        offCtx.fillStyle = grad;
        offCtx.fillRect(0, 0, size, size);
        return offCanvas;
    }

    clear() {
        for (let i = 0; i < this.maxParticles; i++) {
            this.pool[i].active = false;
        }
        this.activeCount = 0;
    }

    spawn(type, x, y, vx, vy, startSize, endSize, maxLife, stretchY = 1.0, baseAlpha = 1.0) {
        for (let i = 0; i < this.maxParticles; i++) {
            const idx = (this.poolCursor + i) % this.maxParticles;
            const p = this.pool[idx];
            if (!p.active) {
                p.active = true;
                p.type = type;
                p.x = x;
                p.y = y;
                p.vx = vx;
                p.vy = vy;
                p.angle = 0;
                p.size = startSize;
                p.startSize = startSize;
                p.endSize = endSize;
                p.stretchY = stretchY;
                p.age = 0;
                p.maxLife = maxLife;
                p.alpha = baseAlpha;
                p.baseAlpha = baseAlpha;
                p.swayFreq = 5 + Math.random() * 6;
                p.swayAmp = 16 + Math.random() * 26;
                p.phase = Math.random() * Math.PI * 2;

                this.poolCursor = (idx + 1) % this.maxParticles;
                return;
            }
        }
    }

    emitFromPaper(burningCells, dt) {
        if (burningCells.length === 0) return;

        const flameCount = Math.min(burningCells.length * 20, 680) * dt;
        const smokeCount = Math.min(burningCells.length * 7, 220) * dt;
        const emberCount = Math.min(burningCells.length * 2.5, 65) * dt;
        const ashCount = Math.min(burningCells.length * 1.8, 45) * dt;

        // 1. Sinh LỬA từ vùng giấy đang bén mạnh (fuel > 0.38)
        for (let i = 0; i < flameCount; i++) {
            const cell = burningCells[Math.floor(Math.random() * burningCells.length)];
            if (cell.fuel < 0.38) continue;

            const vx = (Math.random() - 0.5) * 20;
            const vy = -(70 + Math.random() * 90);
            const startSize = 10 + cell.fuel * 13;
            const life = 0.36 + Math.random() * 0.34;
            const stretch = 1.5 + Math.random() * 0.7;

            this.spawn(PARTICLE_TYPE.FLAME, cell.x, cell.y, vx, vy, startSize, 2.5, life, stretch, 0.95);
        }

        // 2. Sinh KHÓI từ vùng sắp tàn (fuel < 0.68)
        for (let i = 0; i < smokeCount; i++) {
            const cell = burningCells[Math.floor(Math.random() * burningCells.length)];
            if (cell.fuel > 0.68) continue;

            const vx = (Math.random() - 0.5) * 28;
            const vy = -(55 + Math.random() * 55);
            const life = 1.3 + Math.random() * 1.1;

            this.spawn(PARTICLE_TYPE.SMOKE, cell.x, cell.y - 12, vx, vy, 12, 48, life, 1.15, 0.72);
        }

        // 3. Sinh TÀN LỬA bay vọt lên
        for (let i = 0; i < emberCount; i++) {
            const cell = burningCells[Math.floor(Math.random() * burningCells.length)];
            const vx = (Math.random() - 0.5) * 65;
            const vy = -(90 + Math.random() * 95);
            const life = 0.55 + Math.random() * 0.6;

            this.spawn(PARTICLE_TYPE.EMBER, cell.x, cell.y, vx, vy, 3, 0.8, life, 1.2, 1.0);
        }

        // 4. Sinh MẢNH TRO ĐEN bay theo luồng khí nóng (từ vùng fuel < 0.25)
        for (let i = 0; i < ashCount; i++) {
            const cell = burningCells[Math.floor(Math.random() * burningCells.length)];
            if (cell.fuel > 0.25) continue;

            const vx = (Math.random() - 0.5) * 35;
            const vy = -(35 + Math.random() * 45);
            const life = 1.4 + Math.random() * 1.0;

            this.spawn(PARTICLE_TYPE.ASH, cell.x, cell.y, vx, vy, 4.5, 3.0, life, 1.0, 0.85);
        }
    }

    update(dt, windX = 0) {
        let count = 0;

        for (let i = 0; i < this.maxParticles; i++) {
            const p = this.pool[i];
            if (!p.active) continue;

            p.age += dt;
            if (p.age >= p.maxLife) {
                p.active = false;
                continue;
            }

            count++;
            const lifeRatio = p.age / p.maxLife;
            p.size = p.startSize + (p.endSize - p.startSize) * lifeRatio;

            // Nhiễu đa tần số (2 sóng Sin chồng nhau) giúp ngọn lửa uốn lượn không bị đều đặn
            const swayScale = p.type === PARTICLE_TYPE.FLAME ? (0.35 + lifeRatio * 1.35) : 1.0;
            const wave1 = Math.sin(p.age * p.swayFreq + p.phase);
            const wave2 = Math.sin(p.age * p.swayFreq * 2.3 + p.phase * 1.7) * 0.4;
            const turbulence = (wave1 + wave2) * p.swayAmp * swayScale;

            const effVx = p.vx + turbulence + windX * 1.25;
            const effVy = p.vy;

            p.x += effVx * dt;
            p.y += effVy * dt;

            if (p.type === PARTICLE_TYPE.FLAME) {
                p.vy -= 85 * dt; // Lực đẩy nhiệt kéo ngọn lửa vút lên
                p.alpha = p.baseAlpha * (1 - Math.pow(lifeRatio, 1.35));
                // Xoay lưỡi lửa nghiêng theo đúng vector chuyển động thực tế
                p.angle = Math.atan2(effVy, effVx) + Math.PI / 2;
            } else if (p.type === PARTICLE_TYPE.SMOKE) {
                p.alpha = p.baseAlpha * Math.sin(lifeRatio * Math.PI) * 0.6;
            } else if (p.type === PARTICLE_TYPE.EMBER) {
                p.alpha = p.baseAlpha * (1 - lifeRatio);
            } else if (p.type === PARTICLE_TYPE.ASH) {
                // Tro bay lên lúc đầu, nguội dần thì chao đảo rơi xuống
                p.vy += 45 * dt;
                p.alpha = p.baseAlpha * (1 - Math.pow(lifeRatio, 2));
                p.angle += 4.5 * dt;
            }
        }

        this.activeCount = count;
    }

    render(ctx) {
        ctx.save();

        // LƯỢT 1: Vẽ KHÓI và MẢNH TRO ĐEN (chế độ hòa trộn thường)
        ctx.globalCompositeOperation = 'source-over';
        for (let i = 0; i < this.maxParticles; i++) {
            const p = this.pool[i];
            if (!p.active) continue;

            if (p.type === PARTICLE_TYPE.SMOKE) {
                ctx.globalAlpha = Math.max(0, p.alpha);
                const w = p.size;
                const h = p.size * p.stretchY;
                ctx.drawImage(this.sprites.smoke, p.x - w / 2, p.y - h / 2, w, h);
            } else if (p.type === PARTICLE_TYPE.ASH) {
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.alpha);
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle);
                // Hiệu ứng lật mặt mảnh tro giả lập 3D bằng hàm cos
                const flipScale = Math.max(0.2, Math.abs(Math.cos(p.age * 9 + p.phase)));
                ctx.fillStyle = '#1f1d1c';
                ctx.fillRect(-p.size / 2, (-p.size * flipScale) / 2, p.size, p.size * flipScale);
                ctx.restore();
            }
        }

        // LƯỢT 2: Vẽ LỬA (3 tầng nhiệt độ màu) và TÀN LỬA
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < this.maxParticles; i++) {
            const p = this.pool[i];
            if (!p.active || p.type === PARTICLE_TYPE.SMOKE || p.type === PARTICLE_TYPE.ASH) continue;

            ctx.globalAlpha = Math.max(0, p.alpha);
            const w = p.size;
            const h = p.size * p.stretchY;

            if (p.type === PARTICLE_TYPE.FLAME) {
                const lifeRatio = p.age / p.maxLife;
                let sprite = this.sprites.fireTip;
                if (lifeRatio < 0.28) {
                    sprite = this.sprites.fireCore; // Chân lửa vàng trắng
                } else if (lifeRatio < 0.65) {
                    sprite = this.sprites.fireMid;  // Thân lửa cam rực
                }

                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle);
                ctx.drawImage(sprite, -w / 2, -h / 2, w, h);
                ctx.restore();
            } else {
                ctx.drawImage(this.sprites.ember, p.x - w / 2, p.y - h / 2, w, h);
            }
        }

        ctx.restore();
    }
}