// opticalEngine.js — Core optical calculations

export class OpticalEngine {
    constructor() {
        // Current lens settings for each eye
        this.od = { sph: 0, cyl: 0, axis: 180, add: 0 };
        this.os = { sph: 0, cyl: 0, axis: 180, add: 0 };
        this.pd = 63; // default PD in mm
        this.auxiliaryOD = 'open';
        this.auxiliaryOS = 'open';
        this.targetRx = null; // set by case generator
    }

    setTarget(targetRx) {
        this.targetRx = targetRx;
    }

    setValue(eye, param, value) {
        const e = eye === 'od' ? this.od : this.os;
        if (param === 'sph') e.sph = this.clamp(value, -20, 20);
        else if (param === 'cyl') e.cyl = this.clamp(value, -8, 0);
        else if (param === 'axis') e.axis = this.wrapAxis(value);
        else if (param === 'add') e.add = this.clamp(value, 0, 4);
    }

    getValue(eye, param) {
        const e = eye === 'od' ? this.od : this.os;
        return e[param];
    }

    setAuxiliary(eye, lens) {
        if (eye === 'od') this.auxiliaryOD = lens;
        else this.auxiliaryOS = lens;
    }

    getAuxiliary(eye) {
        return eye === 'od' ? this.auxiliaryOD : this.auxiliaryOS;
    }

    setPD(value) {
        this.pd = this.clamp(value, 50, 80);
    }

    // Calculate blur amount for an eye (0 = perfect, higher = more blur)
    calculateBlur(eye) {
        if (!this.targetRx) return 0;
        const current = eye === 'od' ? this.od : this.os;
        const target = eye === 'od' ? this.targetRx.od : this.targetRx.os;
        const aux = eye === 'od' ? this.auxiliaryOD : this.auxiliaryOS;

        // If occluded, return max blur (blocked)
        if (aux === 'occluder') return 100;

        // If pinhole, dramatically reduce blur (simulates effect)
        const pinholeActive = aux === 'pinhole';

        // Sphere error
        const sphError = Math.abs(current.sph - target.sph);

        // Cylinder error — need to account for axis difference
        const cylError = this.calculateCylinderError(current, target);

        // Total refractive error in diopters
        let totalError = Math.sqrt(sphError * sphError + cylError * cylError);

        // Pinhole reduces blur significantly
        if (pinholeActive) {
            totalError = Math.min(totalError * 0.15, 0.5);
        }

        // Apply color filters (just visual effect, doesn't change blur)
        // Blur in pixels: roughly 1D error = 2px blur on screen
        return totalError * 2.5;
    }

    calculateCylinderError(current, target) {
        // If no target cylinder, error is just current cylinder
        if (target.cyl === 0 && current.cyl === 0) return 0;

        // Convert both to power cross representation
        const currentPC = this.toPowerCross(current);
        const targetPC = this.toPowerCross(target);

        // Calculate RMS difference of power cross components
        const dF1 = currentPC.f0 - targetPC.f0;
        const dF2 = currentPC.f90 - targetPC.f90;
        const dF3 = currentPC.f45 - targetPC.f45;

        return Math.sqrt(dF1 * dF1 + dF2 * dF2 + dF3 * dF3) * 0.7;
    }

    // Convert SPH/CYL/AXIS to power cross components
    toPowerCross(rx) {
        const axisRad = (rx.axis * Math.PI) / 180;
        const cos2a = Math.cos(2 * axisRad);
        const sin2a = Math.sin(2 * axisRad);
        const se = rx.sph + rx.cyl / 2; // spherical equivalent
        const j0 = (-rx.cyl / 2) * cos2a;
        const j45 = (-rx.cyl / 2) * sin2a;
        return { f0: se, f90: j0, f45: j45 };
    }

    // Spherical equivalent
    sphericalEquivalent(eye) {
        const e = eye === 'od' ? this.od : this.os;
        return e.sph + e.cyl / 2;
    }

    // Get visual acuity string based on blur
    getVisualAcuity(blur) {
        if (blur <= 0.2) return '20/20';
        if (blur <= 0.5) return '20/25';
        if (blur <= 1.0) return '20/30';
        if (blur <= 1.5) return '20/40';
        if (blur <= 2.5) return '20/50';
        if (blur <= 4.0) return '20/70';
        if (blur <= 6.0) return '20/100';
        if (blur <= 10.0) return '20/200';
        if (blur <= 20.0) return '20/400';
        return '20/800';
    }

    // Get color filter info
    getFilterInfo(eye) {
        const aux = eye === 'od' ? this.auxiliaryOD : this.auxiliaryOS;
        switch (aux) {
            case 'redFilter': return { type: 'red', css: 'brightness(0.8) sepia(1) saturate(5) hue-rotate(-10deg)' };
            case 'greenFilter': return { type: 'green', css: 'brightness(0.8) sepia(1) saturate(5) hue-rotate(90deg)' };
            case 'maddoxRod': return { type: 'maddox', css: 'brightness(0.5) sepia(1) saturate(3) hue-rotate(-10deg)' };
            case 'polarized': return { type: 'polarized', css: 'brightness(0.7) contrast(1.2)' };
            default: return { type: 'none', css: 'none' };
        }
    }

    // Reset all values
    reset() {
        this.od = { sph: 0, cyl: 0, axis: 180, add: 0 };
        this.os = { sph: 0, cyl: 0, axis: 180, add: 0 };
        this.pd = 63;
        this.auxiliaryOD = 'open';
        this.auxiliaryOS = 'open';
    }

    // Utility functions
    clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    wrapAxis(val) {
        val = Math.round(val);
        if (val <= 0) val += 180;
        if (val > 180) val -= 180;
        return val;
    }

    formatDiopter(val) {
        const sign = val >= 0 ? '+' : '';
        return sign + val.toFixed(2);
    }
}
