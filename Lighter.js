export class Lighter {
    constructor() {
        this.x = -100;
        this.y = -100;
        this.prevX = -100;
        this.isVisible = false;
        this.isPressed = false;
        this.wasPressed = false; // Lưu trạng thái khung hình trước để bắt khoảnh khắc vừa bấm

        this.angle = 0;          // Góc nghiêng của hột quẹt
        this.sway = 0;           // Độ tạt ngang của ngọn lửa
        this.flameScale = 0;     // Tỷ lệ độ lớn ngọn lửa (0 = tắt, 1 = cháy rực)
        this.sparkTimer = 0;     // Thời gian lóe tia lửa đá
        this.time = 0;
    }

    setPosition(x, y) {
        if (!this.isVisible) {
            this.prevX = x;
            this.isVisible = true;
        }
        this.x = x;
        this.y = y;
    }

    update(dt, windX = 0) {
        this.time += dt;

        // Phát hiện khoảnh khắc vừa nhấn chuột xuống để đánh tia lửa đá
        if (this.isPressed && !this.wasPressed) {
            this.sparkTimer = 0.08; // Tia lửa lóe sáng trong 0.08 giây
        }
        this.wasPressed = this.isPressed;

        if (this.sparkTimer > 0) {
            this.sparkTimer -= dt;
        }

        // 1. Khi giữ chuột, hột quẹt nghiêng góc áp vào giấy
        const targetAngle = this.isPressed ? -0.38 : 0;
        this.angle += (targetAngle - this.angle) * 15 * dt;

        // 2. Ngọn lửa chỉ bùng lên khi đang nhấn giữ chuột (isPressed = true)
        const targetFlame = this.isPressed ? 1.0 : 0.0;
        this.flameScale += (targetFlame - this.flameScale) * 28 * dt;

        // 3. Tính vận tốc ngang + gió môi trường để làm lửa tạt
        const vx = (this.x - this.prevX) / Math.max(dt, 0.001);
        this.prevX = this.x;

        const targetSway = Math.max(-18, Math.min(18, -vx * 0.015 + windX * 0.12));
        this.sway += (targetSway - this.sway) * 12 * dt;
    }

    render(ctx) {
        if (!this.isVisible) return;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // --- A. VẼ THÂN HỘT QUẸT ---
        // 1. Thân nhựa màu đỏ
        ctx.fillStyle = '#cb0ce4';
        ctx.beginPath();
        ctx.roundRect(-11, 32, 22, 54, [2, 2, 5, 5]);
        ctx.fill();

        // Vệt sáng bóng tạo khối 3D
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(-8, 34, 4, 48);

        // 2. Nút bấm đánh lửa màu đen (lún xuống 3px khi đang nhấn giữ)
        const btnOffset = this.isPressed ? 3 : 0;
        ctx.fillStyle = '#222';
        ctx.fillRect(-10, 24 + btnOffset, 9, 8 - btnOffset);

        // 3. Bánh xe đá lửa
        ctx.fillStyle = '#888';
        ctx.beginPath();
        ctx.arc(-5, 21, 5, 0, Math.PI * 2);
        ctx.fill();

        // 4. Đầu chụp kim loại chắn gió
        ctx.fillStyle = '#bdc3c7';
        ctx.fillRect(-9, 14, 18, 18);
        ctx.fillStyle = '#7f8c8d';
        ctx.fillRect(-5, 17, 10, 3);

        // 5. Hiệu ứng tia lửa đá lóe lên ngay bánh xe lúc vừa bấm
        if (this.sparkTimer > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = '#fff59d';
            ctx.lineWidth = 1.5;

            const sparks = [
                [-14, 14], [-12, 8], [-4, 7], [3, 10]
            ];
            for (const [sx, sy] of sparks) {
                ctx.beginPath();
                ctx.moveTo(-5, 19);
                ctx.lineTo(sx, sy);
                ctx.stroke();
            }
            ctx.restore();
        }

        // --- B. VẼ NGỌN LỬA (Chỉ vẽ khi flameScale > 0.02) ---
        if (this.flameScale > 0.02) {
            // Giữ ngọn lửa hướng thẳng lên trời
            ctx.rotate(-this.angle);

            // Phóng to/thu nhỏ ngọn lửa từ đúng vị trí miệng vòi gas (0, 14)
            ctx.translate(0, 14);
            ctx.scale(this.flameScale, this.flameScale);
            ctx.translate(0, -14);

            const flickerX = Math.sin(this.time * 28) * 1.8 + this.sway;
            const flickerY = Math.cos(this.time * 22) * 2.2;

            ctx.globalCompositeOperation = 'lighter';

            // Lớp 1: Quầng sáng cam ngoài cùng
            const outerGrad = ctx.createRadialGradient(0, 4, 2, flickerX * 0.5, -4, 24);
            outerGrad.addColorStop(0, 'rgba(255, 220, 100, 0.95)');
            outerGrad.addColorStop(0.5, 'rgba(255, 110, 0, 0.65)');
            outerGrad.addColorStop(1, 'rgba(255, 50, 0, 0)');

            ctx.fillStyle = outerGrad;
            ctx.beginPath();
            ctx.moveTo(0, 14);
            ctx.bezierCurveTo(-12, 6, -9 + flickerX * 0.5, -10, flickerX, -22 + flickerY);
            ctx.bezierCurveTo(9 + flickerX * 0.5, -10, 12, 6, 0, 14);
            ctx.fill();

            // Lớp 2: Lõi lửa trắng vàng bên trong
            ctx.fillStyle = 'rgba(255, 250, 210, 0.9)';
            ctx.beginPath();
            ctx.moveTo(0, 13);
            ctx.bezierCurveTo(-5, 7, -4 + flickerX * 0.3, -2, flickerX * 0.6, -10 + flickerY * 0.5);
            ctx.bezierCurveTo(4 + flickerX * 0.3, -2, 5, 7, 0, 13);
            ctx.fill();

            // Lớp 3: Chân lửa xanh lam của khí gas
            ctx.fillStyle = 'rgba(40, 130, 255, 0.85)';
            ctx.beginPath();
            ctx.arc(0, 11, 3.5, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}