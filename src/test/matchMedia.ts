/**
 * Конфигурируемый мок `window.matchMedia` для юнит-тестов.
 *
 * jsdom не реализует `matchMedia`, поэтому компоненты, читающие
 * `prefers-reduced-motion`, падали бы при обращении к нему. Мок хранит значение
 * `matches` по каждому медиазапросу, поддерживает подписки на событие `change`
 * через `addEventListener`/`removeEventListener` и позволяет эмулировать
 * изменение состояния.
 *
 * Установку выполняет {@link installMatchMediaMock} (вызывается из `setupTests.ts`),
 * а управление состоянием в тестах — через {@link setMatchMedia} и
 * {@link resetMatchMedia}.
 */

/** Медиазапрос, отключающий анимации в системе пользователя. */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** Тип события изменения медиазапроса. */
const CHANGE_EVENT = 'change';

/** Слушатель изменения состояния медиазапроса. */
type MediaQueryChangeListener = (event: MediaQueryListEvent) => void;

/**
 * Создаёт `MediaQueryListEvent`-подобный объект события `change`.
 *
 * jsdom не предоставляет конструктор `MediaQueryListEvent`, поэтому берём
 * обычный `Event` и доопределяем на нём поля `matches` и `media`.
 *
 * @param query - Медиазапрос, для которого произошло изменение.
 * @param matches - Новое значение совпадения.
 * @returns {MediaQueryListEvent} Событие изменения с актуальными полями.
 */
function createChangeEvent(query: string, matches: boolean): MediaQueryListEvent {
  return Object.assign(new Event(CHANGE_EVENT), { matches, media: query });
}

/**
 * Подменяемая реализация `MediaQueryList`: хранит состояние одного медиазапроса
 * и уведомляет подписчиков об изменении `matches`.
 */
class MediaQueryListMock {
  /** Текущее значение совпадения медиазапроса. */
  private matchesValue: boolean;

  /** Медиазапрос, к которому привязан объект. */
  readonly media: string;

  /** Обработчик изменения (совместим с DOM-свойством `onchange`). */
  onchange: MediaQueryChangeListener | null = null;

  /** Подписчики события `change`. */
  private readonly listeners = new Set<MediaQueryChangeListener>();

  /**
   * @param query - Медиазапрос, для которого создаётся объект.
   */
  constructor(query: string) {
    this.media = query;
    this.matchesValue = false;
  }

  /** Текущее значение совпадения медиазапроса. */
  get matches(): boolean {
    return this.matchesValue;
  }

  /**
   * Обновляет `matches` и уведомляет всех подписчиков событием `change`.
   *
   * @param matches - Новое значение совпадения.
   * @returns {void}
   */
  setMatches(matches: boolean): void {
    this.matchesValue = matches;
    const event = createChangeEvent(this.media, matches);
    this.onchange?.(event);
    this.listeners.forEach((listener) => listener(event));
  }

  /**
   * Подписка на изменение медиазапроса (современный API).
   *
   * @param type - Тип события; реагируем только на `change`.
   * @param listener - Слушатель события.
   * @returns {void}
   */
  addEventListener(type: string, listener: MediaQueryChangeListener): void {
    if (type === CHANGE_EVENT) {
      this.listeners.add(listener);
    }
  }

  /**
   * Отписка от изменения медиазапроса (современный API).
   *
   * @param type - Тип события; реагируем только на `change`.
   * @param listener - Слушатель события.
   * @returns {void}
   */
  removeEventListener(type: string, listener: MediaQueryChangeListener): void {
    if (type === CHANGE_EVENT) {
      this.listeners.delete(listener);
    }
  }
}

/** Реестр созданных объектов по медиазапросам. */
const mediaQueryLists = new Map<string, MediaQueryListMock>();

/**
 * Возвращает объект медиазапроса, создавая его при первом обращении.
 *
 * @param query - Медиазапрос.
 * @returns {MediaQueryListMock} Объект с состоянием и подписками запроса.
 */
function getMediaQueryList(query: string): MediaQueryListMock {
  let list = mediaQueryLists.get(query);
  if (!list) {
    list = new MediaQueryListMock(query);
    mediaQueryLists.set(query, list);
  }
  return list;
}

/**
 * Устанавливает `window.matchMedia` управляемым моком.
 *
 * Вызывается один раз из `setupTests.ts`. По умолчанию любой медиазапрос
 * возвращает `matches: false` — как и настоящий `matchMedia` без совпадения.
 *
 * @returns {void}
 */
export function installMatchMediaMock(): void {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => getMediaQueryList(query),
  });
}

/**
 * Задаёт результат `matches` для медиазапроса и эмулирует событие `change`.
 *
 * @param matches - Новое значение совпадения.
 * @param query - Медиазапрос; по умолчанию `(prefers-reduced-motion: reduce)`.
 * @returns {void}
 */
export function setMatchMedia(matches: boolean, query: string = REDUCED_MOTION_QUERY): void {
  getMediaQueryList(query).setMatches(matches);
}

/**
 * Сбрасывает состояние мока (значения `matches` и подписки) между тестами.
 *
 * @returns {void}
 */
export function resetMatchMedia(): void {
  mediaQueryLists.clear();
}
