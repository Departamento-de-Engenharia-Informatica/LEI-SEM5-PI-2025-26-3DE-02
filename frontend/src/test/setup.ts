import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';
import translations from '../i18n/locales/en.json';

// Mock react-i18next to return English translations
vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string) => {
            const keys = key.split('.');
            let value: any = translations;
            for (const k of keys) {
                value = value?.[k];
            }
            return value || key;
        },
        i18n: {
            changeLanguage: vi.fn(),
            language: 'en',
        },
    }),
    Trans: ({ children }: any) => children,
    initReactI18next: {
        type: '3rdParty',
        init: vi.fn(),
    },
}));

// Polyfill ResizeObserver
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Polyfill PointerCapture for Radix UI
window.HTMLElement.prototype.hasPointerCapture = vi.fn();
window.HTMLElement.prototype.setPointerCapture = vi.fn();
window.HTMLElement.prototype.releasePointerCapture = vi.fn();

// Polyfill for PointerCapture (Radix UI requirement)
window.Element.prototype.setPointerCapture = () => {};
window.Element.prototype.releasePointerCapture = () => {};
window.Element.prototype.hasPointerCapture = () => false;

// Polyfill for scrollIntoView (Radix UI Select requirement)
window.HTMLElement.prototype.scrollIntoView = () => {};
