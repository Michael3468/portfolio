import { describe, expect, it } from 'vitest';

import { validateProjects } from './validateProjects';

/** Путь к данным проектов по умолчанию для ожидаемых ошибок. */
const DEFAULT_SOURCE = 'src/shared/data/projects.json';

/** Валидная запись проекта для проверки отдельных полей. */
const validProject = {
  id: 15,
  title: 'React Landing',
  skills: 'React, Vite',
  section: 'project',
  img: 'projects/15.webp',
  bigImg: 'projects/15-big.webp',
  bigImgSmall: 'projects/15-big-sm.webp',
  background: 'rgb(0, 219, 255)',
  gitHubLink: 'https://github.com/Michael3468/bank-modern',
  liveDemo: 'https://bank-modern-rhccoder.vercel.app/',
};

/**
 * Возвращает функцию валидации одной записи для проверки через `toThrow`.
 *
 * @param project - Запись проекта для валидации.
 * @param source - Путь к файлу данных для текста ошибки.
 * @returns Функция, вызывающая валидатор.
 */
const validateSingle =
  (project: unknown, source: string = DEFAULT_SOURCE) =>
  () =>
    validateProjects([project], source);

/**
 * Возвращает ожидаемый текст ошибки для поля записи с индексом 0.
 *
 * @param field - Имя невалидного поля.
 * @param source - Путь к файлу данных для текста ошибки.
 * @returns Текст ошибки валидатора.
 */
const invalidField = (field: string, source: string = DEFAULT_SOURCE): string =>
  `${source}: invalid ${field} at index 0`;

/**
 * Тесты валидатора `projects.json` для клиента и build-плагина.
 */
describe('validateProjects', () => {
  /**
   * Проверяет, что валидный массив возвращается с сохранением полей и порядка.
   */
  it('returns validated projects', () => {
    const result = validateProjects([validProject]);

    expect(result).toEqual([validProject]);
    expect(result[0]).not.toBe(validProject);
  });

  /**
   * Проверяет, что необязательная дата `updatedAt` валидируется и сохраняется.
   */
  it('keeps a valid updatedAt and allows it to be omitted', () => {
    const withDate = { ...validProject, updatedAt: '2026-11-01' };
    const withoutDate = { ...validProject, id: 16 };

    expect(validateProjects([withDate])).toEqual([withDate]);
    expect(validateProjects([withoutDate])).toEqual([withoutDate]);
  });

  /**
   * Проверяет, что допустимые цвета и пути `testProjects` принимаются.
   */
  it('accepts all allowed background color formats and testProjects paths', () => {
    const backgrounds = ['#abc', '#AABBCC', 'rgb(0, 219, 255)', 'rgb(255,255,255)'];
    const projects = backgrounds.map((background, index) => ({
      ...validProject,
      id: index + 1,
      section: 'testTask',
      img: 'testProjects/1.webp',
      bigImg: 'testProjects/1-big.webp',
      bigImgSmall: 'testProjects/1-big_sm.webp',
      background,
    }));

    expect(validateProjects(projects)).toHaveLength(backgrounds.length);
  });

  /**
   * Проверяет, что не-массив в корне JSON вызывает ошибку с именем файла.
   */
  it('throws when the data is not an array', () => {
    expect(() => validateProjects({ id: 15 })).toThrow(TypeError);
    expect(() => validateProjects({ id: 15 })).toThrow(
      `${DEFAULT_SOURCE} must contain an array of projects`,
    );
  });

  /**
   * Проверяет, что элемент массива, не являющийся объектом, отклоняется с индексом.
   */
  it('throws when a project entry is not an object', () => {
    expect(validateSingle('project', 'data.json')).toThrow(TypeError);
    expect(validateSingle('project', 'data.json')).toThrow('data.json: invalid project at index 0');
    expect(validateSingle(null, 'data.json')).toThrow('data.json: invalid project at index 0');
  });

  /**
   * Проверяет, что id должен быть положительным целым числом.
   */
  it('rejects non-positive, fractional and non-numeric ids', () => {
    expect(validateSingle({ ...validProject, id: '15' })).toThrow(invalidField('id'));
    expect(validateSingle({ ...validProject, id: 1.5 })).toThrow(invalidField('id'));
    expect(validateSingle({ ...validProject, id: 0 })).toThrow(invalidField('id'));
    expect(validateSingle({ ...validProject, id: -3 })).toThrow(invalidField('id'));
  });

  /**
   * Проверяет, что дубли id отклоняются.
   */
  it('rejects duplicate ids', () => {
    expect(() =>
      validateProjects([validProject, { ...validProject, title: 'Other' }], 'data.json'),
    ).toThrow('data.json: duplicate id 15 at index 1');
  });

  /**
   * Проверяет, что title и skills должны быть непустыми строками разумной длины.
   */
  it('rejects empty, whitespace-only, too long and non-string title and skills', () => {
    expect(validateSingle({ ...validProject, title: '' })).toThrow(invalidField('title'));
    expect(validateSingle({ ...validProject, title: '   ' })).toThrow(invalidField('title'));
    expect(validateSingle({ ...validProject, title: 'a'.repeat(121) })).toThrow(
      invalidField('title'),
    );
    expect(validateSingle({ ...validProject, title: 42 })).toThrow(invalidField('title'));

    expect(validateSingle({ ...validProject, skills: '' })).toThrow(invalidField('skills'));
    expect(validateSingle({ ...validProject, skills: '   ' })).toThrow(invalidField('skills'));
    expect(validateSingle({ ...validProject, skills: 'a'.repeat(301) })).toThrow(
      invalidField('skills'),
    );
    expect(validateSingle({ ...validProject, skills: null })).toThrow(invalidField('skills'));
  });

  /**
   * Проверяет, что section допускает только `project` и `testTask`.
   */
  it('rejects unknown section values', () => {
    expect(validateSingle({ ...validProject, section: 'other' })).toThrow(invalidField('section'));
    expect(validateSingle({ ...validProject, section: 1 })).toThrow(invalidField('section'));
  });

  /**
   * Проверяет, что пути изображений соответствуют шаблону и каталогу секции.
   */
  it('rejects invalid image paths', () => {
    expect(validateSingle({ ...validProject, img: 'other/15.webp' })).toThrow(invalidField('img'));
    expect(validateSingle({ ...validProject, img: 'projects/15.png' })).toThrow(
      invalidField('img'),
    );
    expect(validateSingle({ ...validProject, img: '../projects/15.webp' })).toThrow(
      invalidField('img'),
    );
    expect(validateSingle({ ...validProject, img: 15 })).toThrow(invalidField('img'));
    expect(validateSingle({ ...validProject, bigImg: 'projects/15 big.webp' })).toThrow(
      invalidField('bigImg'),
    );
    expect(validateSingle({ ...validProject, bigImgSmall: 'projects/15.jpg' })).toThrow(
      invalidField('bigImgSmall'),
    );
  });

  /**
   * Проверяет, что background принимает только строгий цветовой формат.
   */
  it('rejects unsafe or malformed background values', () => {
    expect(validateSingle({ ...validProject, background: 'url(https://evil.test/x.png)' })).toThrow(
      invalidField('background'),
    );
    expect(validateSingle({ ...validProject, background: 'expression(alert(1))' })).toThrow(
      invalidField('background'),
    );
    expect(validateSingle({ ...validProject, background: 'rgb(0, 219, 256)' })).toThrow(
      invalidField('background'),
    );
    expect(validateSingle({ ...validProject, background: 'rgb(0, 219, 255); color: red' })).toThrow(
      invalidField('background'),
    );
    expect(validateSingle({ ...validProject, background: '#abcd' })).toThrow(
      invalidField('background'),
    );
    expect(validateSingle({ ...validProject, background: 'red' })).toThrow(
      invalidField('background'),
    );
    expect(validateSingle({ ...validProject, background: 123 })).toThrow(
      invalidField('background'),
    );
  });

  /**
   * Проверяет, что ссылки проекта — абсолютные https-URL без логина и пароля.
   */
  it('rejects unsafe or non-https links', () => {
    expect(validateSingle({ ...validProject, gitHubLink: 'javascript:alert(1)' })).toThrow(
      invalidField('gitHubLink'),
    );
    expect(validateSingle({ ...validProject, gitHubLink: 'http://example.com' })).toThrow(
      invalidField('gitHubLink'),
    );
    expect(
      validateSingle({ ...validProject, gitHubLink: 'https://user:pass@example.com' }),
    ).toThrow(invalidField('gitHubLink'));
    expect(validateSingle({ ...validProject, gitHubLink: '/relative' })).toThrow(
      invalidField('gitHubLink'),
    );
    expect(validateSingle({ ...validProject, gitHubLink: 42 })).toThrow(invalidField('gitHubLink'));
    expect(validateSingle({ ...validProject, liveDemo: 'data:text/html,<script>' })).toThrow(
      invalidField('liveDemo'),
    );
    expect(validateSingle({ ...validProject, liveDemo: undefined })).toThrow(
      invalidField('liveDemo'),
    );
  });

  /**
   * Проверяет, что updatedAt имеет формат `YYYY-MM-DD` и является существующей датой.
   */
  it('rejects invalid updatedAt values', () => {
    expect(validateSingle({ ...validProject, updatedAt: '01.11.2026' })).toThrow(
      invalidField('updatedAt'),
    );
    expect(validateSingle({ ...validProject, updatedAt: '2026-02-30' })).toThrow(
      invalidField('updatedAt'),
    );
    expect(validateSingle({ ...validProject, updatedAt: '2026-13-01' })).toThrow(
      invalidField('updatedAt'),
    );
    expect(validateSingle({ ...validProject, updatedAt: 20261101 })).toThrow(
      invalidField('updatedAt'),
    );
    expect(validateSingle({ ...validProject, updatedAt: undefined })).toThrow(
      invalidField('updatedAt'),
    );
  });

  /**
   * Проверяет, что невалидное поле в записи с ненулевым индексом указывает этот индекс.
   */
  it('reports the index of the invalid entry', () => {
    expect(() =>
      validateProjects([validProject, { ...validProject, id: 16, title: '' }], 'data.json'),
    ).toThrow('data.json: invalid title at index 1');
  });
});
