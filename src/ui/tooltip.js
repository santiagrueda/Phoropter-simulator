// tooltip.js — Tooltip system for phoropter components
import { i18n } from '../i18n/i18n.js';

class TooltipManager {
    constructor() {
        this.popup = null;
        this.currentTarget = null;
        this.hideTimeout = null;
        this.init();
    }

    init() {
        this.popup = document.createElement('div');
        this.popup.className = 'tooltip-popup';
        this.popup.innerHTML = `
      <div class="tooltip-title"></div>
      <div class="tooltip-text"></div>
    `;
        document.body.appendChild(this.popup);
    }

    register(element, titleKey, textKey) {
        element.classList.add('tooltip-container');
        element.setAttribute('data-tooltip-title', titleKey);
        element.setAttribute('data-tooltip-text', textKey);

        element.addEventListener('mouseenter', (e) => this.show(e, titleKey, textKey));
        element.addEventListener('mouseleave', () => this.hide());
        element.addEventListener('focus', (e) => this.show(e, titleKey, textKey));
        element.addEventListener('blur', () => this.hide());
    }

    show(e, titleKey, textKey) {
        clearTimeout(this.hideTimeout);
        const title = i18n.t(titleKey);
        const text = i18n.t(textKey);

        this.popup.querySelector('.tooltip-title').textContent = title;
        this.popup.querySelector('.tooltip-text').textContent = text;

        // Position near the element
        const rect = e.currentTarget.getBoundingClientRect();
        const popupW = 320;
        let left = rect.left + rect.width / 2 - popupW / 2;
        let top = rect.bottom + 8;

        // Keep in viewport
        if (left < 10) left = 10;
        if (left + popupW > window.innerWidth - 10) left = window.innerWidth - popupW - 10;
        if (top + 200 > window.innerHeight) {
            top = rect.top - 8;
            this.popup.style.transform = 'translateY(-100%)';
        } else {
            this.popup.style.transform = 'translateY(0)';
        }

        this.popup.style.left = left + 'px';
        this.popup.style.top = top + 'px';
        this.popup.classList.add('visible');
    }

    hide() {
        this.hideTimeout = setTimeout(() => {
            this.popup.classList.remove('visible');
        }, 100);
    }

    destroy() {
        this.popup.remove();
    }
}

export const tooltip = new TooltipManager();
