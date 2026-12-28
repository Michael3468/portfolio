import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { setMatchMedia } from '@/test/matchMedia';

import { SKILL_BACKGROUND_ICONS, SNOW_MAX_FRAME_DELTA_SECONDS } from './model/constants';
import { PARALLAX_FACTOR } from './model/lib';
import SkillBackground from './SkillBackground';

/**
 * Управляемый requestAnimationFrame для тестов: кадры не выполняются сами,
 * поэтому анимация снега не уходит в бесконечную рекурсию.
 */
const createFrameController = () => {
  const callbacks = new Map<number, FrameRequestCallback>();
  let id = 0;

  const request = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    id += 1;
    callbacks.set(id, callback);
    return id;
  });

  const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((frameId) => {
    callbacks.delete(frameId);
  });

  const step = (timestamp: number) => {
    const pending = Array.from(callbacks.values());
    callbacks.clear();
    pending.forEach((callback) => callback(timestamp));
  };

  return { request, cancel, step };
};

/** Возвращает вертикальное смещение из transform иконки. */
const getTileY = (tile: HTMLElement): number => {
  const match = /translate\(-50%,\s*(-?[\d.]+)px\)/u.exec(tile.style.transform);
  return match ? Number(match[1]) : Number.NaN;
};

describe('SkillBackground', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders a decorative SVG tile for every skill', () => {
    const { container } = render(<SkillBackground />);

    const background = container.querySelector('.skill-background');
    const tiles = container.querySelectorAll<HTMLImageElement>('.skill-background__tile');

    expect(background).toHaveAttribute('aria-hidden', 'true');
    expect(tiles).toHaveLength(SKILL_BACKGROUND_ICONS.length);
    tiles.forEach((tile) => {
      expect(tile.getAttribute('src')).toMatch(/\.svg|data:image\/svg\+xml/);
      expect(tile).toHaveAttribute('alt', '');
    });
  });

  it('moves the layer only horizontally and much slower than the mouse', () => {
    const frames = createFrameController();

    const { container } = render(<SkillBackground />);
    const layer = container.querySelector<HTMLElement>('.skill-background__layer');

    // Первое событие запоминает точку, второе — двигает слой на 30px * PARALLAX_FACTOR.
    // Вертикальное смещение курсора игнорируется.
    const requestsBeforeMove = frames.request.mock.calls.length;

    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 130, clientY: 160 });
    // Ещё одно событие до кадра не создаёт второй rAF: обновление объединяется в один.
    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 130, clientY: 160 });

    expect(frames.request.mock.calls).toHaveLength(requestsBeforeMove + 1);
    frames.step(16);

    expect(frames.request).toHaveBeenCalled();
    expect(layer?.style.transform).toBe(`translate3d(${30 * PARALLAX_FACTOR}px, 0px, 0)`);
  });

  it('does not move the layer for touch and pen input', () => {
    createFrameController();

    const { container } = render(<SkillBackground />);
    const layer = container.querySelector<HTMLElement>('.skill-background__layer');

    fireEvent.pointerMove(window, { pointerType: 'touch', clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { pointerType: 'touch', clientX: 200, clientY: 200 });

    expect(layer?.style.transform).toBe('');
  });

  it('falls down even while the mouse moves', () => {
    const frames = createFrameController();

    const { container } = render(<SkillBackground />);
    const tile = container.querySelector<HTMLElement>('.skill-background__tile');
    const startY = getTileY(tile as HTMLElement);

    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 200, clientY: 100 });

    frames.step(1000);
    frames.step(1080);

    expect(getTileY(tile as HTMLElement)).toBeGreaterThan(startY);
  });

  it('returns the icon at a different horizontal position after a full fall', () => {
    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(120);
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    const frames = createFrameController();

    const { container } = render(<SkillBackground />);
    const tile = container.querySelector<HTMLElement>('.skill-background__tile');
    const startLeft = tile?.style.left;

    let timestamp = 0;
    for (let index = 0; index < 200; index += 1) {
      timestamp += 50;
      frames.step(timestamp);
    }

    expect(tile?.style.left).not.toBe(startLeft);
  });

  it('does not animate when the user prefers reduced motion', () => {
    setMatchMedia(true);
    const frames = createFrameController();

    render(<SkillBackground />);

    expect(frames.request).not.toHaveBeenCalled();
  });

  it('stops and resumes animation when reduced motion preference changes', () => {
    const frames = createFrameController();

    render(<SkillBackground />);
    expect(frames.request).toHaveBeenCalledTimes(1);

    act(() => setMatchMedia(true));
    expect(frames.cancel).toHaveBeenCalled();

    const requestsAfterStop = frames.request.mock.calls.length;
    frames.step(1000);
    expect(frames.request.mock.calls).toHaveLength(requestsAfterStop);

    act(() => setMatchMedia(false));
    expect(frames.request.mock.calls).toHaveLength(requestsAfterStop + 1);
  });

  it('skips tiles that are missing from the DOM', () => {
    const frames = createFrameController();
    const originalQuerySelectorAll = Element.prototype.querySelectorAll;

    // Слой нашёлся, но плиток в нём нет: защитная проверка `!tile` должна
    // пропустить обновление, а анимация — продолжиться без ошибок.
    vi.spyOn(Element.prototype, 'querySelectorAll').mockImplementation(function (
      this: Element,
      selectors: string,
    ) {
      if (selectors === '.skill-background__tile') {
        return [] as unknown as NodeListOf<Element>;
      }
      return originalQuerySelectorAll.call(this, selectors);
    });

    render(<SkillBackground />);

    // Первый кадр только запоминает время, второй запускает обновление плиток.
    frames.step(1000);
    expect(() => frames.step(1100)).not.toThrow();
    expect(frames.request).toHaveBeenCalled();
  });

  it('does not jump when the pointer returns after leaving the window', () => {
    const frames = createFrameController();

    const { container } = render(<SkillBackground />);
    const layer = container.querySelector<HTMLElement>('.skill-background__layer');

    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 130, clientY: 100 });
    frames.step(16);

    const offsetAfterMove = layer?.style.transform;
    expect(offsetAfterMove).toBe(`translate3d(${30 * PARALLAX_FACTOR}px, 0px, 0)`);

    // Потеря фокуса окна сбрасывает запомненную точку...
    fireEvent.blur(window);
    // ...поэтому следующее событие снова только запоминает позицию.
    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 400, clientY: 100 });
    frames.step(32);

    expect(layer?.style.transform).toBe(offsetAfterMove);
  });

  it('uses the updated viewport height after a window resize', () => {
    const innerHeight = vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(800);
    const frames = createFrameController();

    const { container } = render(<SkillBackground />);
    const tile = container.querySelector<HTMLElement>('.skill-background__tile');

    // Окно стало ниже: иконка должна вернуться сверху заметно раньше.
    innerHeight.mockReturnValue(120);
    fireEvent.resize(window);

    let timestamp = 0;
    let respawned = false;
    for (let frame = 0; frame < 100; frame += 1) {
      timestamp += 50;
      frames.step(timestamp);
      if (getTileY(tile as HTMLElement) < 0) {
        respawned = true;
        break;
      }
    }

    expect(respawned).toBe(true);
  });

  it('does not move the layer for pen input', () => {
    createFrameController();

    const { container } = render(<SkillBackground />);
    const layer = container.querySelector<HTMLElement>('.skill-background__layer');

    fireEvent.pointerMove(window, { pointerType: 'pen', clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { pointerType: 'pen', clientX: 200, clientY: 200 });

    expect(layer?.style.transform).toBe('');
  });

  it('resets the pointer position on pointerleave of the document element', () => {
    const frames = createFrameController();

    const { container } = render(<SkillBackground />);
    const layer = container.querySelector<HTMLElement>('.skill-background__layer');

    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 130, clientY: 100 });
    frames.step(16);

    const offsetAfterMove = layer?.style.transform;
    expect(offsetAfterMove).toBe(`translate3d(${30 * PARALLAX_FACTOR}px, 0px, 0)`);

    // Уход курсора за пределы документа сбрасывает запомненную точку...
    fireEvent.pointerLeave(document.documentElement);
    // ...поэтому следующее событие снова только запоминает позицию.
    fireEvent.pointerMove(window, { pointerType: 'mouse', clientX: 400, clientY: 100 });
    frames.step(32);

    expect(layer?.style.transform).toBe(offsetAfterMove);
  });

  it('caps the frame delta to 0.05s for a large timestamp gap', () => {
    const frames = createFrameController();

    const { container } = render(<SkillBackground />);
    const tile = container.querySelector<HTMLElement>('.skill-background__tile') as HTMLElement;

    // Первый кадр только запоминает время (delta = 0).
    frames.step(0);
    const startY = getTileY(tile);

    // Огромный разрыв timestamp ограничен 0.05 c, иначе иконки «телепортируются».
    frames.step(100_000);

    // У первой иконки скорость падения 16 px/с: 16 * 0.05 = 0.8 px.
    expect(getTileY(tile) - startY).toBeCloseTo(16 * 0.05, 5);
  });

  it('throttles snow updates to about 30 FPS without slowing the fall', () => {
    const frames = createFrameController();

    const { container } = render(<SkillBackground />);
    const tile = container.querySelector<HTMLElement>('.skill-background__tile') as HTMLElement;

    frames.step(1000);
    const startY = getTileY(tile);

    // 20 мс меньше интервала ~33.3 мс — кадр пропущен, стили не переписываются.
    frames.step(1020);
    expect(getTileY(tile)).toBe(startY);

    // 50 мс прошло с последнего обработанного кадра — двигаем с реальным delta.
    frames.step(1050);
    expect(getTileY(tile)).toBeCloseTo(startY + 16 * SNOW_MAX_FRAME_DELTA_SECONDS, 5);
  });
});
