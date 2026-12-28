import rawProjects from '@/shared/data/projects.json';
import { validateProjects } from '@/shared/lib/validateProjects';
import type { ProjectItem } from '@/shared/types';

/** Путь к данным проектов по умолчанию (относительно корня проекта). */

/**
 * URL всех WebP-изображений из `src/shared/assets/img`, собранные Vite на этапе сборки.
 * Ключи вида `../assets/img/projects/15.webp`.
 */
const imageUrls = import.meta.glob<string>('../assets/img/**/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

/**
 * Возвращает URL изображения по пути относительно `src/shared/assets/img`.
 *
 * Наличие файла гарантируется на этапе сборки build-плагином (`vite-plugins/seo.ts`),
 * а здесь проверка служит дополнительной защитой в рантайме: если файл всё же не
 * найден, бросаем ошибку вместо битой картинки на сайте.
 *
 * @param file - Путь вида `projects/15.webp`.
 * @returns URL изображения.
 * @throws {Error} Если файл изображения отсутствует.
 */
// Экспортируется для тестов; на валидных данных ветка не срабатывает, но остаётся рантайм-защитой
export const resolveImage = (file: string): string => {
  const url = imageUrls[`../assets/img/${file}`];
  if (!url) {
    throw new Error(`Image not found: src/shared/assets/img/${file}`);
  }
  return url;
};

/**
 * Все проекты и тестовые задания в одном списке. Порядок совпадает с порядком в JSON.
 * Данные валидируются при первом импорте модуля, а не используются как приведённый тип.
 */
export const projects: readonly ProjectItem[] = validateProjects(
  rawProjects,
  'src/shared/data/projects.json',
).map((raw) => ({
  id: raw.id,
  title: raw.title,
  skills: raw.skills,
  section: raw.section,
  img: resolveImage(raw.img),
  bigImg: resolveImage(raw.bigImg),
  bigImgSmall: resolveImage(raw.bigImgSmall),
  background: raw.background,
  gitHubLink: raw.gitHubLink,
  liveDemo: raw.liveDemo,
}));

/** Собственные проекты (секция «Projects»). */
export const projectsList = projects.filter((project) => project.section === 'project');

/** Тестовые задания (секция «Test Tasks»). */
export const testTasksList = projects.filter((project) => project.section === 'testTask');
