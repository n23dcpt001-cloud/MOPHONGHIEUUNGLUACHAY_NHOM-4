export class SoundManager {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.isEnabled = true;
        this.isInitialized = false;

        // Các node âm thanh chạy liên tục
        this.lighterGain = null;
        this.fireGain = null;
        this.windGain = null;
        this.windFilter = null;

        this.pinkNoiseBuffer = null;
        this.whiteNoiseBuffer = null;
        this.time = 0;
    }

    // Khởi tạo AudioContext (bắt buộc gọi sau thao tác click/kéo thanh trượt đầu tiên của người dùng)
    init() {
        if (this.isInitialized) {
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
            return;
        }

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();

        // Kênh âm lượng tổng
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isEnabled ? 0.85 : 0;
        this.masterGain.connect(this.ctx.destination);

        // Tạo sẵn 3 giây mẫu nhiễu hồng (Pink Noise) và nhiễu trắng (White Noise)
        this.pinkNoiseBuffer = this.createNoiseBuffer(3, 'pink');
        this.whiteNoiseBuffer = this.createNoiseBuffer(2, 'white');

        this.setupContinuousLoops();
        this.isInitialized = true;
    }

    // Bật / Tắt âm thanh từ bảng điều khiển
    setEnabled(enabled) {
        this.isEnabled = enabled;
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(enabled ? 0.85 : 0, this.ctx.currentTime, 0.05);
        }
    }

    // Thuật toán tạo bộ đệm nhiễu âm thanh tự nhiên
    createNoiseBuffer(durationSeconds, type) {
        const bufferSize = this.ctx.sampleRate * durationSeconds;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const output = buffer.getChannelData(0);

        if (type === 'white') {
            for (let i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }
        } else {
            // Thuật toán Paul Kellet tạo Pink Noise ấm và trầm giống lửa/gió thật
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
                b6 = white * 0.115926;
            }
        }
        return buffer;
    }

    // Thiết lập 3 luồng âm thanh nền chạy lặp liên tục (Gas hột quẹt, Lửa rì rào, Gió)
    setupContinuousLoops() {
        // 1. Luồng tiếng xì của ngọn lửa gas hột quẹt
        const lighterSource = this.ctx.createBufferSource();
        lighterSource.buffer = this.pinkNoiseBuffer;
        lighterSource.loop = true;

        const lighterFilter = this.ctx.createBiquadFilter();
        lighterFilter.type = 'bandpass';
        lighterFilter.frequency.value = 950;
        lighterFilter.Q.value = 1.4;

        this.lighterGain = this.ctx.createGain();
        this.lighterGain.gain.value = 0;

        lighterSource.connect(lighterFilter);
        lighterFilter.connect(this.lighterGain);
        this.lighterGain.connect(this.masterGain);
        lighterSource.start();

        // 2. Luồng tiếng lửa rì rào khi tờ giấy cháy
        const fireSource = this.ctx.createBufferSource();
        fireSource.buffer = this.pinkNoiseBuffer;
        fireSource.loop = true;

        const fireFilter = this.ctx.createBiquadFilter();
        fireFilter.type = 'lowpass';
        fireFilter.frequency.value = 420;

        this.fireGain = this.ctx.createGain();
        this.fireGain.gain.value = 0;

        fireSource.connect(fireFilter);
        fireFilter.connect(this.fireGain);
        this.fireGain.connect(this.masterGain);
        fireSource.start();

        // 3. Luồng tiếng gió vi vu
        const windSource = this.ctx.createBufferSource();
        windSource.buffer = this.pinkNoiseBuffer;
        windSource.loop = true;

        this.windFilter = this.ctx.createBiquadFilter();
        this.windFilter.type = 'bandpass';
        this.windFilter.frequency.value = 260;
        this.windFilter.Q.value = 4.2; // Độ cộng hưởng cao tạo tiếng gió rít

        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = 0;

        windSource.connect(this.windFilter);
        this.windFilter.connect(this.windGain);
        this.windGain.connect(this.masterGain);
        windSource.start();
    }

    // Phát tiếng đánh đá lửa "tách - xẹt" ngay khoảnh khắc bấm hột quẹt
    triggerLighterSpark() {
        this.init();
        if (!this.isEnabled) return;

        const now = this.ctx.currentTime;

        // Phần A: Tiếng "tách" cơ học của nút bấm
        const osc = this.ctx.createOscillator();
        const clickGain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(2200, now);
        osc.frequency.exponentialRampToValueAtTime(350, now + 0.03);

        clickGain.gain.setValueAtTime(0.25, now);
        clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

        osc.connect(clickGain);
        clickGain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.035);

        // Phần B: Tiếng "xẹt" ma sát của bánh xe đá lửa
        const sparkSrc = this.ctx.createBufferSource();
        sparkSrc.buffer = this.whiteNoiseBuffer;

        const sparkFilter = this.ctx.createBiquadFilter();
        sparkFilter.type = 'bandpass';
        sparkFilter.frequency.value = 3800;
        sparkFilter.Q.value = 2.0;

        const sparkGain = this.ctx.createGain();
        sparkGain.gain.setValueAtTime(0.32, now);
        sparkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

        sparkSrc.connect(sparkFilter);
        sparkFilter.connect(sparkGain);
        sparkGain.connect(this.masterGain);
        sparkSrc.start(now, Math.random() * 1.5, 0.06);
    }

    // Phát 1 tiếng nổ lách tách nhỏ của giấy cháy
    triggerPaperCrackle(intensity) {
        if (!this.isInitialized || !this.isEnabled) return;

        const now = this.ctx.currentTime;
        const duration = 0.015 + Math.random() * 0.02;

        const crackleSrc = this.ctx.createBufferSource();
        crackleSrc.buffer = this.whiteNoiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 1600 + Math.random() * 2400;

        const gain = this.ctx.createGain();
        const peakVol = (0.06 + Math.random() * 0.16) * Math.min(1, intensity * 1.4);
        gain.gain.setValueAtTime(peakVol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        crackleSrc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        crackleSrc.start(now, Math.random() * 1.8, duration + 0.01);
    }

    // Cập nhật âm thanh theo trạng thái vật lý mỗi khung hình
    update(dt, isLighterPressed, burningCount, windX) {
        if (!this.isInitialized) return;
        this.time += dt;
        const now = this.ctx.currentTime;

        // 1. Điều chỉnh tiếng gas hột quẹt (bật khi giữ chuột, tắt khi nhả)
        const targetLighterVol = isLighterPressed ? 0.14 : 0;
        this.lighterGain.gain.setTargetAtTime(targetLighterVol, now, 0.04);

        // 2. Điều chỉnh tiếng lửa cháy & sinh tiếng lách tách theo số ô đang cháy
        const fireIntensity = Math.min(1, burningCount / 160);
        this.fireGain.gain.setTargetAtTime(fireIntensity * 0.45, now, 0.12);

        if (burningCount > 0 && Math.random() < fireIntensity * 16 * dt) {
            this.triggerPaperCrackle(fireIntensity);
        }

        // 3. Điều chỉnh tiếng gió theo thanh trượt windSlider (-100 đến +100)
        const windStrength = Math.abs(windX) / 100;
        if (windStrength < 0.02) {
            this.windGain.gain.setTargetAtTime(0, now, 0.15);
        } else {
            // Tạo nhịp gió thổi lúc mạnh lúc nhẹ tự nhiên
            const gust = Math.sin(this.time * 2.1) * 55 + Math.cos(this.time * 0.9) * 35;
            const targetFreq = 210 + windStrength * 460 + gust;
            this.windFilter.frequency.setTargetAtTime(Math.max(120, targetFreq), now, 0.1);
            this.windGain.gain.setTargetAtTime(windStrength * 0.32, now, 0.12);
        }
    }
}