// caseGenerator.js — Clinical case generation system
import { i18n } from '../i18n/i18n.js';

const NAMES = [
    'María García', 'Carlos López', 'Ana Martínez', 'Jorge Rodríguez',
    'Laura Sánchez', 'Pedro Hernández', 'Sofía Torres', 'Diego Ramírez',
    'Valentina Flores', 'Andrés Morales', 'Camila Herrera', 'Mateo Díaz',
    'Isabella Vargas', 'Santiago Cruz', 'Luciana Mendoza', 'Felipe Rojas'
];

export class CaseGenerator {
    generateCase(difficulty = 'medium') {
        const patient = this.generatePatient();
        const targetRx = this.generatePrescription(difficulty);
        const autoref = this.generateAutoref(targetRx);
        const complaint = this.pickComplaint(targetRx);

        return {
            patient,
            targetRx,
            autoref,
            complaint,
            difficulty,
            startTime: Date.now()
        };
    }

    generatePatient() {
        const name = NAMES[Math.floor(Math.random() * NAMES.length)];
        const age = Math.floor(Math.random() * 50) + 15; // 15 to 65
        const gender = Math.random() > 0.5 ? 'M' : 'F';
        return { name, age, gender };
    }

    generatePrescription(difficulty) {
        let od, os;

        switch (difficulty) {
            case 'easy':
                // Sphere only, mild
                od = {
                    sph: this.roundTo025(this.randomRange(-4, 2)),
                    cyl: 0,
                    axis: 180
                };
                os = {
                    sph: this.roundTo025(od.sph + this.randomRange(-1, 1)),
                    cyl: 0,
                    axis: 180
                };
                break;

            case 'medium':
                // Sphere + mild cylinder
                od = {
                    sph: this.roundTo025(this.randomRange(-6, 4)),
                    cyl: this.roundTo025(this.randomRange(-2.5, 0)),
                    axis: Math.round(Math.random() * 180) || 1
                };
                os = {
                    sph: this.roundTo025(od.sph + this.randomRange(-1.5, 1.5)),
                    cyl: this.roundTo025(this.randomRange(-2.5, 0)),
                    axis: Math.round(Math.random() * 180) || 1
                };
                break;

            case 'hard':
                // Complex: higher powers, significant astigmatism, anisometropia
                od = {
                    sph: this.roundTo025(this.randomRange(-10, 6)),
                    cyl: this.roundTo025(this.randomRange(-5, -0.5)),
                    axis: Math.round(Math.random() * 180) || 1
                };
                os = {
                    sph: this.roundTo025(od.sph + this.randomRange(-3, 3)),
                    cyl: this.roundTo025(this.randomRange(-5, -0.5)),
                    axis: Math.round(Math.random() * 180) || 1
                };
                break;

            default:
                return this.generatePrescription('medium');
        }

        // Ensure cyl is not positive
        od.cyl = Math.min(od.cyl, 0);
        os.cyl = Math.min(os.cyl, 0);

        // If cyl is 0, axis is irrelevant, set to 180
        if (od.cyl === 0) od.axis = 180;
        if (os.cyl === 0) os.axis = 180;

        return { od, os };
    }

    generateAutoref(targetRx) {
        // Autoref adds slight noise to the target Rx
        return {
            od: {
                sph: this.roundTo025(targetRx.od.sph + this.randomRange(-0.5, 0.5)),
                cyl: this.roundTo025(Math.min(0, targetRx.od.cyl + this.randomRange(-0.5, 0.5))),
                axis: Math.round(targetRx.od.axis + this.randomRange(-10, 10)) || 1
            },
            os: {
                sph: this.roundTo025(targetRx.os.sph + this.randomRange(-0.5, 0.5)),
                cyl: this.roundTo025(Math.min(0, targetRx.os.cyl + this.randomRange(-0.5, 0.5))),
                axis: Math.round(targetRx.os.axis + this.randomRange(-10, 10)) || 1
            }
        };
    }

    pickComplaint(targetRx) {
        const complaints = i18n.t('complaints');
        if (!Array.isArray(complaints)) return 'Blurry vision';

        // Weighted by prescription type
        const avgSph = (targetRx.od.sph + targetRx.os.sph) / 2;
        if (avgSph < -2) return complaints[0]; // Distance blur (myopia)
        if (avgSph > 1) return complaints[2]; // Headache reading (hyperopia)
        if (Math.abs(targetRx.od.cyl) > 1 || Math.abs(targetRx.os.cyl) > 1) return complaints[3]; // Fatigue (astigmatism)
        return complaints[Math.floor(Math.random() * complaints.length)];
    }

    roundTo025(val) {
        return Math.round(val * 4) / 4;
    }

    randomRange(min, max) {
        return Math.random() * (max - min) + min;
    }
}
