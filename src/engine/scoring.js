// scoring.js — Evaluation and scoring system
import { i18n } from '../i18n/i18n.js';

export class Scoring {
    evaluate(currentRx, targetRx, elapsedMs, stepCount) {
        const odScore = this.evaluateEye(currentRx.od, targetRx.od);
        const osScore = this.evaluateEye(currentRx.os, targetRx.os);

        const accuracyScore = (odScore.accuracy + osScore.accuracy) / 2;
        const timeScore = this.scoreTime(elapsedMs);
        const efficiencyScore = this.scoreEfficiency(stepCount);

        // Weighted total: accuracy 60%, time 20%, efficiency 20%
        const totalScore = Math.round(
            accuracyScore * 0.6 + timeScore * 0.2 + efficiencyScore * 0.2
        );

        const grade = this.getGrade(totalScore);
        const feedback = this.generateFeedback(odScore, osScore, totalScore);

        return {
            totalScore,
            grade,
            accuracyScore: Math.round(accuracyScore),
            timeScore: Math.round(timeScore),
            efficiencyScore: Math.round(efficiencyScore),
            od: odScore,
            os: osScore,
            elapsedMs,
            stepCount,
            feedback
        };
    }

    evaluateEye(current, target) {
        const sphError = Math.abs(current.sph - target.sph);
        const cylError = Math.abs(current.cyl - target.cyl);

        // Axis error only matters if there's significant cylinder
        let axisError = 0;
        if (Math.abs(target.cyl) >= 0.5) {
            axisError = Math.abs(current.axis - target.axis);
            if (axisError > 90) axisError = 180 - axisError;
        }

        // Score each component (100 = perfect)
        const sphScore = Math.max(0, 100 - sphError * 40); // -40pts per 1D error
        const cylScore = Math.max(0, 100 - cylError * 50); // -50pts per 1D error
        const axisScore = Math.abs(target.cyl) >= 0.5
            ? Math.max(0, 100 - axisError * 3)  // -3pts per degree
            : 100; // No cylinder = axis is perfect

        // Weighted accuracy
        const hasCyl = Math.abs(target.cyl) >= 0.25;
        let accuracy;
        if (hasCyl) {
            accuracy = sphScore * 0.4 + cylScore * 0.35 + axisScore * 0.25;
        } else {
            accuracy = sphScore;
        }

        return {
            accuracy: Math.round(accuracy),
            sphError: Math.round(sphError * 100) / 100,
            cylError: Math.round(cylError * 100) / 100,
            axisError: Math.round(axisError),
            sphScore: Math.round(sphScore),
            cylScore: Math.round(cylScore),
            axisScore: Math.round(axisScore)
        };
    }

    scoreTime(elapsedMs) {
        const minutes = elapsedMs / 60000;
        if (minutes <= 3) return 100;
        if (minutes <= 5) return 90;
        if (minutes <= 8) return 75;
        if (minutes <= 12) return 60;
        if (minutes <= 15) return 40;
        return 20;
    }

    scoreEfficiency(steps) {
        if (steps <= 15) return 100;
        if (steps <= 25) return 85;
        if (steps <= 40) return 70;
        if (steps <= 60) return 50;
        return 30;
    }

    getGrade(score) {
        if (score >= 90) return 'A';
        if (score >= 80) return 'B';
        if (score >= 70) return 'C';
        if (score >= 60) return 'D';
        return 'F';
    }

    generateFeedback(odScore, osScore, totalScore) {
        const lines = [];

        // Overall message
        if (totalScore >= 90) lines.push(i18n.t('scoring.excellent'));
        else if (totalScore >= 75) lines.push(i18n.t('scoring.good'));
        else if (totalScore >= 60) lines.push(i18n.t('scoring.acceptable'));
        else if (totalScore >= 40) lines.push(i18n.t('scoring.needsWork'));
        else lines.push(i18n.t('scoring.poor'));

        // Specific eye feedback
        ['od', 'os'].forEach(eye => {
            const s = eye === 'od' ? odScore : osScore;
            const label = eye.toUpperCase();

            if (s.sphError > 0.5) {
                lines.push(`${label}: ${i18n.t('scoring.sphError').replace('{value}', s.sphError.toFixed(2))}`);
            }
            if (s.cylError > 0.5) {
                lines.push(`${label}: ${i18n.t('scoring.cylError').replace('{value}', s.cylError.toFixed(2))}`);
            }
            if (s.axisError > 10) {
                lines.push(`${label}: ${i18n.t('scoring.axisError').replace('{value}', s.axisError)}`);
            }
        });

        return lines;
    }

    formatTime(ms) {
        const totalSec = Math.floor(ms / 1000);
        const min = Math.floor(totalSec / 60);
        const sec = totalSec % 60;
        return `${min}:${sec.toString().padStart(2, '0')}`;
    }
}
