// main.js — Application entry point & controller
import { i18n } from './i18n/i18n.js';
import { OpticalEngine } from './engine/opticalEngine.js';
import { CaseGenerator } from './engine/caseGenerator.js';
import { Scoring } from './engine/scoring.js';
import { OptotypeDisplay } from './simulation/optotypeDisplay.js';
import { tooltip } from './ui/tooltip.js';

class App {
    constructor() {
        this.engine = new OpticalEngine();
        this.caseGen = new CaseGenerator();
        this.scoring = new Scoring();
        this.optotypeDisplay = null;
        this.currentCase = null;
        this.mode = 'clinical'; // 'clinical', 'tutorial', 'free'
        this.tutorialStep = 1;
        this.totalSteps = 7;
        this.stepCount = 0;
        this.timerInterval = null;
        this.startTime = null;
        this.scoreResult = null;

        this.init();
    }

    init() {
        this.renderHeader();
        this.renderMainLayout();
        this.optotypeDisplay = new OptotypeDisplay(
            document.getElementById('optotype-container'),
            this.engine
        );
        this.setupTooltips();
        this.updateAllDisplays();
        this.startNewCase('medium');
        this.updateI18n();

        i18n.onLangChange(() => this.updateI18n());
    }

    renderHeader() {
        const header = document.getElementById('app-header');
        header.innerHTML = `
      <div class="app-logo">
        <div class="icon">👁️</div>
        <div>
          <h1 data-i18n="app.title">Simulador de Foropter</h1>
          <div class="subtitle" data-i18n="app.subtitle">Herramienta de práctica</div>
        </div>
      </div>
      <div class="header-controls">
        <div class="mode-tabs">
          <button class="mode-tab ${this.mode === 'tutorial' ? 'active' : ''}" data-mode="tutorial" data-i18n="modes.tutorial">Tutorial</button>
          <button class="mode-tab ${this.mode === 'clinical' ? 'active' : ''}" data-mode="clinical" data-i18n="modes.clinical">Caso Clínico</button>
          <button class="mode-tab ${this.mode === 'free' ? 'active' : ''}" data-mode="free" data-i18n="modes.free">Práctica Libre</button>
        </div>
        <div class="timer-display" id="timer-display">
          <span class="timer-icon">⏱</span>
          <span id="timer-value">0:00</span>
        </div>
        <div class="step-counter" id="step-counter">Steps: 0</div>
        <button class="btn btn-sm" id="lang-toggle" title="Toggle language">
          🌐 <span id="lang-label">${i18n.getLang().toUpperCase()}</span>
        </button>
        <button class="btn btn-sm btn-warning" id="reset-btn" data-i18n="buttons.reset">Reset</button>
      </div>
    `;

        // Mode tabs
        header.querySelectorAll('.mode-tab').forEach(tab => {
            tab.addEventListener('click', () => this.setMode(tab.dataset.mode));
        });

        // Language toggle
        document.getElementById('lang-toggle').addEventListener('click', () => {
            i18n.toggleLang();
            document.getElementById('lang-label').textContent = i18n.getLang().toUpperCase();
        });

        // Reset
        document.getElementById('reset-btn').addEventListener('click', () => this.resetAll());
    }

    renderMainLayout() {
        const main = document.getElementById('app-main');
        main.innerHTML = `
      <div class="simulator-panel">
        <div class="phoropter-container">
          <div class="phoropter-body">
            <div class="eye-panel" id="panel-od"></div>
            <div class="phoropter-bridge" id="bridge"></div>
            <div class="eye-panel" id="panel-os"></div>
          </div>
        </div>
        <div class="optotype-panel" id="optotype-container"></div>
      </div>
      <div class="side-panel" id="side-panel"></div>
    `;

        this.renderEyePanel('od');
        this.renderEyePanel('os');
        this.renderBridge();
        this.renderSidePanel();
    }

    renderEyePanel(eye) {
        const panel = document.getElementById(`panel-${eye}`);
        const labelClass = eye;
        const labelKey = `phoropter.${eye}`;

        panel.innerHTML = `
      <div class="eye-label ${labelClass}" data-i18n="${labelKey}">${i18n.t(labelKey)}</div>
      
      <!-- SPH -->
      <div class="dial-group" id="dial-${eye}-sph">
        <div class="dial-label">
          <span data-i18n="phoropter.sph">SPH</span>
          <span class="help-icon" data-tooltip="sph">?</span>
        </div>
        <div class="dial-wrapper">
          <button class="dial-btn" data-eye="${eye}" data-param="sph" data-delta="-0.25">−</button>
          <div class="dial-value" id="val-${eye}-sph">${this.engine.formatDiopter(this.engine.getValue(eye, 'sph'))}</div>
          <button class="dial-btn" data-eye="${eye}" data-param="sph" data-delta="0.25">+</button>
        </div>
      </div>

      <!-- CYL -->
      <div class="dial-group" id="dial-${eye}-cyl">
        <div class="dial-label">
          <span data-i18n="phoropter.cyl">CYL</span>
          <span class="help-icon" data-tooltip="cyl">?</span>
        </div>
        <div class="dial-wrapper">
          <button class="dial-btn" data-eye="${eye}" data-param="cyl" data-delta="-0.25">−</button>
          <div class="dial-value" id="val-${eye}-cyl">${this.engine.formatDiopter(this.engine.getValue(eye, 'cyl'))}</div>
          <button class="dial-btn" data-eye="${eye}" data-param="cyl" data-delta="0.25">+</button>
        </div>
      </div>

      <!-- AXIS -->
      <div class="dial-group" id="dial-${eye}-axis">
        <div class="dial-label">
          <span data-i18n="phoropter.axis">AXIS</span>
          <span class="help-icon" data-tooltip="axis">?</span>
        </div>
        <div class="dial-wrapper">
          <button class="dial-btn" data-eye="${eye}" data-param="axis" data-delta="-5">−</button>
          <div class="dial-value" id="val-${eye}-axis">${this.engine.getValue(eye, 'axis')}°</div>
          <button class="dial-btn" data-eye="${eye}" data-param="axis" data-delta="5">+</button>
        </div>
      </div>

      <!-- Auxiliary Lens Disc -->
      <div class="auxiliary-disc" id="aux-${eye}">
        <div class="disc-label">🔘 Auxiliary Lenses</div>
        <div class="aux-grid">
          ${this.renderAuxButtons(eye)}
        </div>
      </div>
    `;

        // Bind dial buttons
        panel.querySelectorAll('.dial-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const ey = btn.dataset.eye;
                const param = btn.dataset.param;
                const delta = parseFloat(btn.dataset.delta);
                const current = this.engine.getValue(ey, param);
                this.engine.setValue(ey, param, current + delta);
                this.stepCount++;
                this.updateAllDisplays();
            });

            // Scroll wheel on value display
            btn.addEventListener('wheel', (e) => {
                e.preventDefault();
                const ey = btn.dataset.eye;
                const param = btn.dataset.param;
                const delta = parseFloat(btn.dataset.delta);
                const current = this.engine.getValue(ey, param);
                const dir = e.deltaY < 0 ? 1 : -1;
                this.engine.setValue(ey, param, current + Math.abs(delta) * dir);
                this.stepCount++;
                this.updateAllDisplays();
            });
        });

        // Bind aux buttons
        panel.querySelectorAll('.aux-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.engine.setAuxiliary(eye, btn.dataset.aux);
                this.updateAuxButtons(eye);
                this.updateAllDisplays();
            });
        });

        // Scroll wheel on value displays
        panel.querySelectorAll('.dial-value').forEach(val => {
            val.addEventListener('wheel', (e) => {
                e.preventDefault();
                const group = val.closest('.dial-group');
                const btn = group.querySelector('.dial-btn');
                const ey = btn.dataset.eye;
                const param = btn.dataset.param;
                const step = param === 'axis' ? 5 : 0.25;
                const dir = e.deltaY < 0 ? 1 : -1;
                const current = this.engine.getValue(ey, param);
                this.engine.setValue(ey, param, current + step * dir);
                this.stepCount++;
                this.updateAllDisplays();
            });
        });
    }

    renderAuxButtons(eye) {
        const auxLenses = [
            { key: 'open', icon: '⭕', class: '' },
            { key: 'occluder', icon: '⬛', class: '' },
            { key: 'pinhole', icon: '🔘', class: '' },
            { key: 'redFilter', icon: '🔴', class: 'red' },
            { key: 'greenFilter', icon: '🟢', class: 'green' },
            { key: 'maddoxRod', icon: '🟣', class: 'maddox' },
            { key: 'crossCylinder', icon: '✚', class: '' },
            { key: 'retLens', icon: '🔍', class: '' },
            { key: 'polarized', icon: '◐', class: '' }
        ];

        const currentAux = this.engine.getAuxiliary(eye);
        return auxLenses.map(l => `
      <button class="aux-btn ${l.class} ${currentAux === l.key ? 'active' : ''}" 
              data-aux="${l.key}" 
              data-tooltip-aux="${l.key}">
        ${l.icon} <span data-i18n="auxiliary.${l.key}">${i18n.t('auxiliary.' + l.key)}</span>
      </button>
    `).join('');
    }

    updateAuxButtons(eye) {
        const container = document.getElementById(`aux-${eye}`);
        const grid = container.querySelector('.aux-grid');
        grid.innerHTML = this.renderAuxButtons(eye);

        // Rebind
        grid.querySelectorAll('.aux-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.engine.setAuxiliary(eye, btn.dataset.aux);
                this.updateAuxButtons(eye);
                this.updateAllDisplays();
            });
        });
    }

    renderBridge() {
        const bridge = document.getElementById('bridge');
        bridge.innerHTML = `
      <div class="pd-control">
        <label data-i18n="phoropter.pd">PD</label>
        <input type="range" class="pd-slider" min="50" max="80" value="${this.engine.pd}" id="pd-slider">
        <div class="pd-value" id="pd-value">${this.engine.pd} mm</div>
      </div>
      <div class="digital-display" id="digital-display"></div>
    `;

        document.getElementById('pd-slider').addEventListener('input', (e) => {
            this.engine.setPD(parseInt(e.target.value));
            document.getElementById('pd-value').textContent = e.target.value + ' mm';
        });

        this.updateDigitalDisplay();
    }

    updateDigitalDisplay() {
        const dd = document.getElementById('digital-display');
        if (!dd) return;
        dd.innerHTML = `
      <div class="display-row">
        <span class="display-label">OD</span>
        <span>${this.engine.formatDiopter(this.engine.od.sph)} / ${this.engine.formatDiopter(this.engine.od.cyl)} × ${this.engine.od.axis}°</span>
      </div>
      <div class="display-row">
        <span class="display-label">OS</span>
        <span>${this.engine.formatDiopter(this.engine.os.sph)} / ${this.engine.formatDiopter(this.engine.os.cyl)} × ${this.engine.os.axis}°</span>
      </div>
      <div class="display-row">
        <span class="display-label">SE</span>
        <span>OD ${this.engine.formatDiopter(this.engine.sphericalEquivalent('od'))} | OS ${this.engine.formatDiopter(this.engine.sphericalEquivalent('os'))}</span>
      </div>
    `;
    }

    renderSidePanel() {
        const panel = document.getElementById('side-panel');
        panel.innerHTML = '';

        if (this.mode === 'clinical' || this.mode === 'free') {
            this.renderCasePanel(panel);
        }

        if (this.mode === 'tutorial') {
            this.renderTutorialPanel(panel);
        }

        if (this.scoreResult) {
            this.renderScorePanel(panel);
        }
    }

    renderCasePanel(panel) {
        if (!this.currentCase) return;
        const c = this.currentCase;
        const card = document.createElement('div');
        card.className = 'card animate-in';
        card.innerHTML = `
      <div class="card-header">
        <h3>🏥 <span data-i18n="clinical.patient">${i18n.t('clinical.patient')}</span></h3>
        <span class="difficulty-badge ${c.difficulty}">${i18n.t('clinical.' + c.difficulty)}</span>
      </div>
      <div class="case-info">
        <div class="case-row">
          <span class="label" data-i18n="clinical.patient">${i18n.t('clinical.patient')}</span>
          <span class="value">${c.patient.name}, ${c.patient.age} ${i18n.t('clinical.age').toLowerCase()}</span>
        </div>
        <div class="case-row">
          <span class="label" data-i18n="clinical.complaint">${i18n.t('clinical.complaint')}</span>
          <span class="value">${c.complaint}</span>
        </div>
        <div class="case-row">
          <span class="label" data-i18n="clinical.autoref">${i18n.t('clinical.autoref')}</span>
        </div>
        <div class="rx-display">
          <table>
            <tr><th></th><th>SPH</th><th>CYL</th><th>AXIS</th></tr>
            <tr>
              <td style="color: var(--accent-primary); font-weight:700;">OD</td>
              <td>${this.engine.formatDiopter(c.autoref.od.sph)}</td>
              <td>${this.engine.formatDiopter(c.autoref.od.cyl)}</td>
              <td>${c.autoref.od.axis}°</td>
            </tr>
            <tr>
              <td style="color: #a855f7; font-weight:700;">OS</td>
              <td>${this.engine.formatDiopter(c.autoref.os.sph)}</td>
              <td>${this.engine.formatDiopter(c.autoref.os.cyl)}</td>
              <td>${c.autoref.os.axis}°</td>
            </tr>
          </table>
        </div>
      </div>
      <div style="display:flex; gap:0.4rem; margin-top:0.8rem; flex-wrap:wrap;">
        <button class="btn btn-sm" data-difficulty="easy">${i18n.t('clinical.easy')}</button>
        <button class="btn btn-sm" data-difficulty="medium">${i18n.t('clinical.medium')}</button>
        <button class="btn btn-sm" data-difficulty="hard">${i18n.t('clinical.hard')}</button>
        <button class="btn btn-sm btn-primary" id="new-case-btn" data-i18n="clinical.newCase">${i18n.t('clinical.newCase')}</button>
        <button class="btn btn-sm btn-success" id="submit-btn" data-i18n="clinical.submit">${i18n.t('clinical.submit')}</button>
      </div>
    `;
        panel.appendChild(card);

        // Your current Rx
        const rxCard = document.createElement('div');
        rxCard.className = 'card animate-in';
        rxCard.innerHTML = `
      <div class="card-header">
        <h3>📝 <span data-i18n="clinical.yourRx">${i18n.t('clinical.yourRx')}</span></h3>
      </div>
      <div class="rx-display">
        <table>
          <tr><th></th><th>SPH</th><th>CYL</th><th>AXIS</th></tr>
          <tr>
            <td style="color: var(--accent-primary); font-weight:700;">OD</td>
            <td>${this.engine.formatDiopter(this.engine.od.sph)}</td>
            <td>${this.engine.formatDiopter(this.engine.od.cyl)}</td>
            <td>${this.engine.od.axis}°</td>
          </tr>
          <tr>
            <td style="color: #a855f7; font-weight:700;">OS</td>
            <td>${this.engine.formatDiopter(this.engine.os.sph)}</td>
            <td>${this.engine.formatDiopter(this.engine.os.cyl)}</td>
            <td>${this.engine.os.axis}°</td>
          </tr>
        </table>
      </div>
    `;
        panel.appendChild(rxCard);

        // Bind difficulty buttons
        card.querySelectorAll('[data-difficulty]').forEach(btn => {
            btn.addEventListener('click', () => this.startNewCase(btn.dataset.difficulty));
        });

        // New case
        const newCaseBtn = card.querySelector('#new-case-btn');
        if (newCaseBtn) newCaseBtn.addEventListener('click', () => this.startNewCase(this.currentCase?.difficulty || 'medium'));

        // Submit
        const submitBtn = card.querySelector('#submit-btn');
        if (submitBtn) submitBtn.addEventListener('click', () => this.submitCase());
    }

    renderTutorialPanel(panel) {
        const step = i18n.t(`tutorial.steps.${this.tutorialStep}`);
        if (!step || typeof step === 'string') return;

        const card = document.createElement('div');
        card.className = 'card animate-in';
        card.innerHTML = `
      <div class="card-header">
        <h3>📖 <span data-i18n="tutorial.title">${i18n.t('tutorial.title')}</span></h3>
        <span style="font-size:0.75rem;color:var(--text-muted);">${i18n.t('tutorial.step')} ${this.tutorialStep} ${i18n.t('tutorial.of')} ${this.totalSteps}</span>
      </div>
      <div class="step-progress">
        ${Array.from({ length: this.totalSteps }, (_, i) =>
            `<div class="step-dot ${i + 1 < this.tutorialStep ? 'completed' : ''} ${i + 1 === this.tutorialStep ? 'active' : ''}"></div>`
        ).join('')}
      </div>
      <div class="tutorial-step">
        <div class="step-title">
          <span class="step-number">${this.tutorialStep}</span>
          ${step.title}
        </div>
        <div class="step-content">
          <p><strong>${step.instruction}</strong></p>
          <div class="explanation">${step.explanation}</div>
          <div class="tip">${step.tip}</div>
        </div>
      </div>
      <div class="tutorial-nav">
        <button class="btn btn-sm" id="prev-step" ${this.tutorialStep <= 1 ? 'disabled' : ''} data-i18n="tutorial.prev">${i18n.t('tutorial.prev')}</button>
        <button class="btn btn-sm btn-primary" id="next-step" data-i18n="${this.tutorialStep >= this.totalSteps ? 'tutorial.finish' : 'tutorial.next'}">${this.tutorialStep >= this.totalSteps ? i18n.t('tutorial.finish') : i18n.t('tutorial.next')}</button>
      </div>
    `;
        panel.appendChild(card);

        card.querySelector('#prev-step')?.addEventListener('click', () => {
            if (this.tutorialStep > 1) {
                this.tutorialStep--;
                this.renderSidePanel();
            }
        });

        card.querySelector('#next-step')?.addEventListener('click', () => {
            if (this.tutorialStep < this.totalSteps) {
                this.tutorialStep++;
                this.renderSidePanel();
            }
        });

        // Also show case panel in tutorial
        if (this.currentCase) {
            this.renderCasePanel(panel);
        }
    }

    renderScorePanel(panel) {
        const s = this.scoreResult;
        const card = document.createElement('div');
        card.className = 'card animate-in score-card';
        card.innerHTML = `
      <div class="card-header">
        <h3>🏆 <span data-i18n="clinical.score">${i18n.t('clinical.score')}</span></h3>
      </div>
      <div class="score-grade ${s.grade}">${s.grade}</div>
      <div class="score-value">${s.totalScore}/100</div>
      <div class="score-bars">
        <div class="score-bar-row">
          <span class="bar-label" data-i18n="clinical.accuracy">${i18n.t('clinical.accuracy')}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${s.accuracyScore}%;background:var(--accent-primary);"></div></div>
          <span class="bar-value">${s.accuracyScore}</span>
        </div>
        <div class="score-bar-row">
          <span class="bar-label" data-i18n="clinical.time">${i18n.t('clinical.time')}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${s.timeScore}%;background:var(--accent-warning);"></div></div>
          <span class="bar-value">${s.timeScore}</span>
        </div>
        <div class="score-bar-row">
          <span class="bar-label" data-i18n="clinical.steps">${i18n.t('clinical.steps')}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${s.efficiencyScore}%;background:var(--accent-success);"></div></div>
          <span class="bar-value">${s.efficiencyScore}</span>
        </div>
      </div>
      <div class="score-feedback">
        ${s.feedback.map(f => `<p>${f}</p>`).join('')}
      </div>
      <div style="margin-top:0.6rem;">
        <div class="rx-display">
          <table>
            <tr><th></th><th>SPH</th><th>CYL</th><th>AXIS</th></tr>
            <tr>
              <td style="color:var(--accent-success);font-weight:700;">OD ✓</td>
              <td>${this.engine.formatDiopter(this.currentCase.targetRx.od.sph)}</td>
              <td>${this.engine.formatDiopter(this.currentCase.targetRx.od.cyl)}</td>
              <td>${this.currentCase.targetRx.od.axis}°</td>
            </tr>
            <tr>
              <td style="color:var(--accent-success);font-weight:700;">OS ✓</td>
              <td>${this.engine.formatDiopter(this.currentCase.targetRx.os.sph)}</td>
              <td>${this.engine.formatDiopter(this.currentCase.targetRx.os.cyl)}</td>
              <td>${this.currentCase.targetRx.os.axis}°</td>
            </tr>
          </table>
        </div>
      </div>
    `;
        panel.appendChild(card);
    }

    setupTooltips() {
        // Register tooltips after DOM is ready
        setTimeout(() => {
            document.querySelectorAll('[data-tooltip]').forEach(el => {
                const key = el.dataset.tooltip;
                tooltip.register(el, `phoropter.${key}`, `tooltips.${key}`);
            });

            document.querySelectorAll('[data-tooltip-aux]').forEach(el => {
                const key = el.dataset.tooltipAux;
                const titleMap = {
                    'open': 'auxiliary.open',
                    'occluder': 'auxiliary.occluder',
                    'pinhole': 'auxiliary.pinhole',
                    'redFilter': 'auxiliary.redFilter',
                    'greenFilter': 'auxiliary.greenFilter',
                    'maddoxRod': 'auxiliary.maddoxRod',
                    'crossCylinder': 'auxiliary.crossCylinder',
                    'retLens': 'auxiliary.retLens',
                    'polarized': 'auxiliary.polarized'
                };
                const tooltipKey = {
                    'occluder': 'tooltips.occluder',
                    'pinhole': 'tooltips.pinhole',
                    'redFilter': 'tooltips.redFilter',
                    'greenFilter': 'tooltips.greenFilter',
                    'maddoxRod': 'tooltips.maddox',
                    'crossCylinder': 'tooltips.jcc',
                    'retLens': 'tooltips.retLens'
                }[key] || `auxiliary.${key}`;
                tooltip.register(el, titleMap[key] || `auxiliary.${key}`, tooltipKey);
            });
        }, 200);
    }

    updateAllDisplays(fullRender = false) {
        // Update dial values
        ['od', 'os'].forEach(eye => {
            const sphEl = document.getElementById(`val-${eye}-sph`);
            const cylEl = document.getElementById(`val-${eye}-cyl`);
            const axisEl = document.getElementById(`val-${eye}-axis`);
            if (sphEl) sphEl.textContent = this.engine.formatDiopter(this.engine.getValue(eye, 'sph'));
            if (cylEl) cylEl.textContent = this.engine.formatDiopter(this.engine.getValue(eye, 'cyl'));
            if (axisEl) axisEl.textContent = this.engine.getValue(eye, 'axis') + '°';
        });

        this.updateDigitalDisplay();

        // Update optotype
        if (this.optotypeDisplay) {
            this.optotypeDisplay.update();
        }

        // Update step counter
        const sc = document.getElementById('step-counter');
        if (sc) sc.textContent = `Steps: ${this.stepCount}`;

        // Only re-render side panel on major changes, not every dial click
        if (fullRender) {
            this.renderSidePanel();
        } else {
            this.updateRxCard();
        }
    }

    updateRxCard() {
        // Lightweight update of just the "Your Rx" table cells
        const rxTables = document.querySelectorAll('#side-panel .rx-display table');
        if (rxTables.length >= 2) {
            const yourRxTable = rxTables[1];
            const rows = yourRxTable.querySelectorAll('tr');
            if (rows.length >= 3) {
                const odCells = rows[1].querySelectorAll('td');
                const osCells = rows[2].querySelectorAll('td');
                if (odCells.length >= 4) {
                    odCells[1].textContent = this.engine.formatDiopter(this.engine.od.sph);
                    odCells[2].textContent = this.engine.formatDiopter(this.engine.od.cyl);
                    odCells[3].textContent = this.engine.od.axis + '°';
                }
                if (osCells.length >= 4) {
                    osCells[1].textContent = this.engine.formatDiopter(this.engine.os.sph);
                    osCells[2].textContent = this.engine.formatDiopter(this.engine.os.cyl);
                    osCells[3].textContent = this.engine.os.axis + '°';
                }
            }
        }
    }

    startNewCase(difficulty) {
        this.engine.reset();
        this.currentCase = this.caseGen.generateCase(difficulty);
        this.engine.setTarget(this.currentCase.targetRx);
        this.stepCount = 0;
        this.scoreResult = null;
        this.startTimer();
        this.updateAllDisplays(true);
        this.setupTooltips();
    }

    submitCase() {
        if (!this.currentCase) return;
        this.stopTimer();
        const elapsed = Date.now() - this.startTime;
        this.scoreResult = this.scoring.evaluate(
            { od: { ...this.engine.od }, os: { ...this.engine.os } },
            this.currentCase.targetRx,
            elapsed,
            this.stepCount
        );
        this.updateAllDisplays(true);
    }

    startTimer() {
        this.stopTimer();
        this.startTime = Date.now();
        this.timerInterval = setInterval(() => {
            const elapsed = Date.now() - this.startTime;
            const tv = document.getElementById('timer-value');
            if (tv) tv.textContent = this.scoring.formatTime(elapsed);
        }, 1000);
    }

    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    setMode(mode) {
        this.mode = mode;
        document.querySelectorAll('.mode-tab').forEach(t => {
            t.classList.toggle('active', t.dataset.mode === mode);
        });
        if (mode === 'clinical' && !this.currentCase) {
            this.startNewCase('medium');
        }
        if (mode === 'tutorial') {
            this.tutorialStep = 1;
            if (!this.currentCase) this.startNewCase('easy');
        }
        this.renderSidePanel();
        this.setupTooltips();
    }

    resetAll() {
        this.engine.reset();
        this.stepCount = 0;
        this.scoreResult = null;
        if (this.currentCase) {
            this.engine.setTarget(this.currentCase.targetRx);
        }
        this.startTimer();
        this.updateAllDisplays();
        this.renderEyePanel('od');
        this.renderEyePanel('os');
        this.setupTooltips();
    }

    updateI18n() {
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.dataset.i18n;
            const translated = i18n.t(key);
            if (translated !== key) el.textContent = translated;
        });
        // Re-render side panel and header for full update
        this.renderHeader();
        this.renderMainLayout();
        this.optotypeDisplay = new OptotypeDisplay(
            document.getElementById('optotype-container'),
            this.engine
        );
        if (this.currentCase) {
            this.engine.setTarget(this.currentCase.targetRx);
        }
        this.updateAllDisplays(true);
        this.setupTooltips();
    }
}

// Initialize immediately — DOM is already ready since we're loaded via dynamic import
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { window.app = new App(); });
} else {
    window.app = new App();
}
