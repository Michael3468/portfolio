import { describe, expect, it } from 'vitest';

import {
  buildHomeJsonLd,
  buildPageJsonLd,
  buildProjectJsonLd,
  buildProjectsJsonLd,
  serializeJsonLd,
} from './jsonLd';
import { getLetters, replaceSpaceWithNbsp } from './text';
import { isSafeHttpUrl } from './url';
import { validateProjects } from './validateProjects';

/**
 * Тесты barrel-файла `src/shared/lib/index.ts`.
 * Проверяет, что все ожидаемые экспорты доступны.
 */
describe('shared/lib index exports', () => {
  /**
   * Проверяет, что getLetters экспортирован и является функцией.
   */
  it('exports getLetters as a function', () => {
    expect(typeof getLetters).toBe('function');
    expect(getLetters('test')).toEqual(['t', 'e', 's', 't']);
  });

  /**
   * Проверяет, что replaceSpaceWithNbsp экспортирован и является функцией.
   */
  it('exports replaceSpaceWithNbsp as a function', () => {
    expect(typeof replaceSpaceWithNbsp).toBe('function');
    expect(replaceSpaceWithNbsp(' ')).toBe('\u00A0');
    expect(replaceSpaceWithNbsp('a')).toBe('a');
  });

  /**
   * Проверяет, что утилиты JSON-LD экспортированы и вызываются.
   */
  it('exports JSON-LD builders and serializer', () => {
    expect(buildHomeJsonLd()['@graph'].length).toBeGreaterThan(0);
    expect(buildProjectsJsonLd()['@graph'].length).toBeGreaterThan(0);
    expect(
      buildProjectJsonLd({ id: 15, title: 'React Landing', skills: 'React' })['@graph'].length,
    ).toBeGreaterThan(0);
    expect(buildPageJsonLd('/')).toBeDefined();
    expect(serializeJsonLd(buildHomeJsonLd())).toContain('schema.org');
  });

  /**
   * Проверяет, что утилиты валидации данных экспортированы из barrel-файла.
   */
  it('exports URL and projects validators', () => {
    expect(isSafeHttpUrl('https://example.com')).toBe(true);
    expect(validateProjects([])).toEqual([]);
  });
});
