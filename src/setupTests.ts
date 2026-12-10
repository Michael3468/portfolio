import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';

import { installMatchMediaMock, resetMatchMedia } from './test/matchMedia';

// jsdom не реализует window.matchMedia — ставим управляемый мок
// (см. src/test/matchMedia.ts), чтобы тесты могли задавать matches и событие change.
installMatchMediaMock();

// Между тестами сбрасываем matches и подписки, чтобы состояние не протекало.
afterEach(() => {
  resetMatchMedia();
});

// jsdom не реализует window.scrollTo — используется в ScrollToTop
window.scrollTo = () => {};
