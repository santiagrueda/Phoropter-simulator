// optotypeDisplay.js — Snellen chart simulation with real-time blur
export class OptotypeDisplay {
    constructor(container, engine) {
        this.container = container;
        this.engine = engine;
        this.viewMode = 'binocular'; // 'od', 'os', 'binocular'
        this.chartType = 'snellen'; // 'snellen', 'tumbling', 'duochrome'
        this.snellenLines = [
            { va: '20/200', letters: ['E'], size: 1 },
            { va: '20/100', letters: ['F', 'P'], size: 2 },
            { va: '20/70', letters: ['T', 'O', 'Z'], size: 3 },
            { va: '20/50', letters: ['L', 'P', 'E', 'D'], size: 4 },
            { va: '20/40', letters: ['P', 'E', 'C', 'F', 'D'], size: 5 },
            { va: '20/30', letters: ['E', 'D', 'F', 'C', 'Z', 'P'], size: 6 },
            { va: '20/25', letters: ['F', 'E', 'L', 'O', 'P', 'Z', 'D'], size: 7 },
            { va: '20/20', letters: ['D', 'E', 'F', 'P', 'O', 'T', 'E', 'C'], size: 8 },
            { va: '20/15', letters: ['L', 'E', 'F', 'O', 'D', 'P', 'C', 'T'], size: 9 },
        ];
        this.render();
    }

    render() {
        this.container.innerHTML = '';

        const header = document.createElement('div');
        header.className = 'optotype-header';
        header.innerHTML = `
      <h3>📋 <span data-i18n="optotype.snellen">Snellen Chart</span></h3>
      <div class="view-toggle">
        <button class="btn btn-sm ${this.viewMode === 'od' ? 'active' : ''}" data-view="od">OD</button>
        <button class="btn btn-sm ${this.viewMode === 'binocular' ? 'active' : ''}" data-view="binocular">👁️👁️</button>
        <button class="btn btn-sm ${this.viewMode === 'os' ? 'active' : ''}" data-view="os">OS</button>
      </div>
    `;
        this.container.appendChild(header);

        // View toggle handlers
        header.querySelectorAll('[data-view]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.viewMode = btn.dataset.view;
                this.render();
            });
        });

        const screen = document.createElement('div');
        screen.className = 'optotype-screen';
        this.container.appendChild(screen);

        if (this.viewMode === 'binocular') {
            this.renderBinocularView(screen);
        } else {
            this.renderMonocularView(screen, this.viewMode);
        }
    }

    renderMonocularView(screen, eye) {
        const blur = this.engine.calculateBlur(eye);
        const aux = this.engine.getAuxiliary(eye);
        const filterInfo = this.engine.getFilterInfo(eye);
        const va = this.engine.getVisualAcuity(blur);

        if (aux === 'occluder') {
            screen.innerHTML = `<div class="occluded-overlay">OCCLUDED</div>`;
            return;
        }

        // Apply chart type
        if (this.chartType === 'duochrome') {
            screen.innerHTML = `<div class="duochrome-bg"><div class="duochrome-red"></div><div class="duochrome-green"></div></div>`;
        }

        const chartEl = document.createElement('div');
        chartEl.style.position = 'relative';
        chartEl.style.zIndex = '1';

        this.snellenLines.forEach((line, idx) => {
            const row = document.createElement('div');
            row.className = 'snellen-row';
            row.setAttribute('data-line', idx + 1);
            row.textContent = line.letters.join('  ');
            row.style.filter = `blur(${blur}px)`;

            if (filterInfo.type !== 'none') {
                row.style.filter += ` ${filterInfo.css}`;
            }

            chartEl.appendChild(row);
        });

        screen.appendChild(chartEl);

        // VA indicator
        const vaEl = document.createElement('div');
        vaEl.className = `va-indicator ${eye}-va`;
        vaEl.textContent = `${eye.toUpperCase()}: ${va}`;
        screen.appendChild(vaEl);
    }

    renderBinocularView(screen) {
        screen.classList.add('split');

        const odBlur = this.engine.calculateBlur('od');
        const osBlur = this.engine.calculateBlur('os');
        const odAux = this.engine.getAuxiliary('od');
        const osAux = this.engine.getAuxiliary('os');
        const odFilter = this.engine.getFilterInfo('od');
        const osFilter = this.engine.getFilterInfo('os');
        const odVa = this.engine.getVisualAcuity(odBlur);
        const osVa = this.engine.getVisualAcuity(osBlur);

        // OD side
        const odSide = document.createElement('div');
        odSide.className = 'split-eye';
        if (odAux === 'occluder') {
            odSide.innerHTML = `<div class="occluded-overlay">OD<br>OCCLUDED</div>`;
        } else {
            this.renderChartContent(odSide, odBlur, odFilter);
            const vaO = document.createElement('div');
            vaO.className = 'va-indicator od-va';
            vaO.textContent = `OD: ${odVa}`;
            odSide.appendChild(vaO);
        }

        // OS side
        const osSide = document.createElement('div');
        osSide.className = 'split-eye';
        if (osAux === 'occluder') {
            osSide.innerHTML = `<div class="occluded-overlay">OS<br>OCCLUDED</div>`;
        } else {
            this.renderChartContent(osSide, osBlur, osFilter);
            const vaS = document.createElement('div');
            vaS.className = 'va-indicator os-va';
            vaS.textContent = `OS: ${osVa}`;
            osSide.appendChild(vaS);
        }

        screen.appendChild(odSide);
        // Divider
        const divider = document.createElement('div');
        divider.className = 'split-divider';
        screen.appendChild(divider);
        screen.appendChild(osSide);
    }

    renderChartContent(container, blur, filterInfo) {
        this.snellenLines.forEach((line, idx) => {
            const row = document.createElement('div');
            row.className = 'snellen-row';
            row.setAttribute('data-line', idx + 1);
            row.textContent = line.letters.join(' ');
            row.style.filter = `blur(${blur}px)`;

            if (filterInfo.type !== 'none') {
                row.style.filter += ` ${filterInfo.css}`;
            }

            container.appendChild(row);
        });
    }

    update() {
        this.render();
    }

    setViewMode(mode) {
        this.viewMode = mode;
        this.render();
    }

    setChartType(type) {
        this.chartType = type;
        this.render();
    }
}
