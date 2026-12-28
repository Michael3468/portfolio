import type { ProjectSection } from '../types/types';
import { isSafeHttpUrl } from './url.js';

/** Путь к данным проектов по умолчанию (относительно корня проекта). */
const PROJECTS_DATA_PATH = 'src/shared/data/projects.json';

/** Максимальная длина названия проекта. */
const MAX_TITLE_LENGTH = 120;

/** Максимальная длина строки навыков проекта. */
const MAX_SKILLS_LENGTH = 300;

/** Допустимый путь к WebP-изображению относительно `src/shared/assets/img`. */
const IMAGE_PATH_PATTERN = /^(?:projects|testProjects)\/[A-Za-z0-9_-]+\.webp$/;

/** Шестнадцатеричный цвет в формате `#rgb` или `#rrggbb`. */
const HEX_COLOR_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** Цвет в формате `rgb(r, g, b)` с числами до трёх цифр. */
const RGB_COLOR_PATTERN = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/;

/** Дата в формате `YYYY-MM-DD`. */
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Проверенная запись проекта из `projects.json`. */
export interface ProjectData {
  readonly id: number;
  readonly title: string;
  readonly skills: string;
  readonly section: ProjectSection;
  readonly img: string;
  readonly bigImg: string;
  readonly bigImgSmall: string;
  readonly background: string;
  readonly gitHubLink: string;
  readonly liveDemo: string;
  readonly updatedAt?: string;
}

/**
 * Бросает `TypeError` с описанием невалидного поля и индекса записи.
 *
 * @param source - Путь к файлу данных для текста ошибки.
 * @param field - Имя невалидного поля.
 * @param index - Индекс записи в массиве.
 * @throws {TypeError} Всегда.
 */
function fail(source: string, field: string, index: number): never {
  throw new TypeError(`${source}: invalid ${field} at index ${index}`);
}

/**
 * Проверяет, что значение — непустая строка в пределах допустимой длины.
 *
 * @param value - Проверяемое значение.
 * @param maxLength - Максимальная длина строки.
 * @returns `true`, если значение подходит.
 */
const isNonEmptyText = (value: unknown, maxLength: number): value is string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;

/**
 * Проверяет, что значение — путь к WebP-изображению в допустимом каталоге.
 *
 * @param value - Проверяемое значение.
 * @returns `true`, если путь соответствует шаблону.
 */
const isImagePath = (value: unknown): value is string =>
  typeof value === 'string' && IMAGE_PATH_PATTERN.test(value);

/**
 * Проверяет, что значение — безопасный цвет `#rgb`, `#rrggbb` или `rgb(r, g, b)`.
 * Значение попадает в inline-стили, поэтому произвольный CSS недопустим.
 *
 * @param value - Проверяемое значение.
 * @returns `true`, если цвет соответствует одному из разрешённых форматов.
 */
const isSafeColor = (value: unknown): value is string => {
  if (typeof value !== 'string') {
    return false;
  }
  if (HEX_COLOR_PATTERN.test(value)) {
    return true;
  }

  const match = RGB_COLOR_PATTERN.exec(value);
  if (!match) {
    return false;
  }

  return match.slice(1, 4).every((part) => Number(part) <= 255);
};

/**
 * Проверяет, что значение — абсолютный `https`-URL без логина и пароля.
 *
 * @param value - Проверяемое значение.
 * @returns `true`, если ссылка безопасна и использует `https`.
 */
const isHttpsUrl = (value: unknown): value is string =>
  typeof value === 'string' && value.startsWith('https://') && isSafeHttpUrl(value);

/**
 * Проверяет, что значение — существующая дата в формате `YYYY-MM-DD`.
 *
 * @param value - Проверяемое значение.
 * @returns `true`, если дата корректна.
 */
const isIsoDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

/**
 * Проверяет и возвращает id проекта, гарантируя положительное целое и уникальность.
 *
 * @param value - Проверяемое значение из JSON.
 * @param source - Путь к файлу данных для текста ошибки.
 * @param index - Индекс записи в массиве.
 * @param ids - Множество уже встреченных id.
 * @returns Проверенный id.
 * @throws {TypeError} Если id некорректен или повторяется.
 */
const readId = (value: unknown, source: string, index: number, ids: Set<number>): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    fail(source, 'id', index);
  }
  if (ids.has(value)) {
    throw new TypeError(`${source}: duplicate id ${value} at index ${index}`);
  }

  ids.add(value);
  return value;
};

/**
 * Проверяет, что значение — допустимая секция проекта.
 *
 * @param value - Проверяемое значение.
 * @returns `true` для `project` и `testTask`.
 */
const isProjectSection = (value: unknown): value is ProjectSection =>
  value === 'project' || value === 'testTask';

/**
 * Проверяет обязательное текстовое поле проекта.
 *
 * @param value - Проверяемое значение из JSON.
 * @param field - Имя поля для текста ошибки.
 * @param maxLength - Максимальная длина строки.
 * @param source - Путь к файлу данных для текста ошибки.
 * @param index - Индекс записи в массиве.
 * @returns Проверенная строка.
 * @throws {TypeError} Если поле не является непустой строкой допустимой длины.
 */
const readText = (
  value: unknown,
  field: string,
  maxLength: number,
  source: string,
  index: number,
): string => {
  if (!isNonEmptyText(value, maxLength)) {
    fail(source, field, index);
  }
  return value;
};

/**
 * Проверяет поле проекта через предикат и возвращает его значение.
 *
 * @param value - Проверяемое значение из JSON.
 * @param field - Имя поля для текста ошибки.
 * @param isValid - Предикат проверки значения.
 * @param source - Путь к файлу данных для текста ошибки.
 * @param index - Индекс записи в массиве.
 * @returns Проверенное значение.
 * @throws {TypeError} Если значение не прошло проверку.
 */
const readField = <Value>(
  value: unknown,
  field: string,
  isValid: (candidate: unknown) => candidate is Value,
  source: string,
  index: number,
): Value => {
  if (!isValid(value)) {
    fail(source, field, index);
  }
  return value;
};

/**
 * Валидирует данные `projects.json` для использования на клиенте и на сборке.
 *
 * Проверяет структуру массива, уникальность и положительность `id`, непустые
 * `title` и `skills`, допустимые `section`, пути изображений, безопасные
 * цвета `background`, `https`-ссылки без логина/пароля и дату `updatedAt`.
 * Любая ошибка содержит путь к файлу, имя поля и индекс записи.
 *
 * @param raw - Разобранный JSON произвольной формы.
 * @param source - Путь к файлу данных для текста ошибки.
 * @returns Массив проверенных проектов.
 * @throws {TypeError} Если данные не соответствуют ожидаемой схеме.
 */
export const validateProjects = (
  raw: unknown,
  source: string = PROJECTS_DATA_PATH,
): readonly ProjectData[] => {
  if (!Array.isArray(raw)) {
    throw new TypeError(`${source} must contain an array of projects`);
  }

  const ids = new Set<number>();

  return raw.map((project: unknown, index) => {
    if (typeof project !== 'object' || project === null) {
      throw new TypeError(`${source}: invalid project at index ${index}`);
    }

    const record = project as Record<string, unknown>;
    const id = readId(record.id, source, index, ids);
    const title = readText(record.title, 'title', MAX_TITLE_LENGTH, source, index);
    const skills = readText(record.skills, 'skills', MAX_SKILLS_LENGTH, source, index);

    const base = {
      id,
      title,
      skills,
      section: readField(record.section, 'section', isProjectSection, source, index),
      img: readField(record.img, 'img', isImagePath, source, index),
      bigImg: readField(record.bigImg, 'bigImg', isImagePath, source, index),
      bigImgSmall: readField(record.bigImgSmall, 'bigImgSmall', isImagePath, source, index),
      background: readField(record.background, 'background', isSafeColor, source, index),
      gitHubLink: readField(record.gitHubLink, 'gitHubLink', isHttpsUrl, source, index),
      liveDemo: readField(record.liveDemo, 'liveDemo', isHttpsUrl, source, index),
    };

    if (!('updatedAt' in record)) {
      return base;
    }
    const updatedAt = record.updatedAt;
    if (!isIsoDate(updatedAt)) {
      fail(source, 'updatedAt', index);
    }
    return { ...base, updatedAt };
  });
};
