import fs from 'node:fs';

/** Данные проекта из `projects.json`, необходимые e2e-тестам. */
export interface ProjectData {
  readonly id: number;
  readonly title: string;
  readonly skills: string;
  readonly section: 'project' | 'testTask';
}

/** Проекты и тестовые задания из `src/shared/data/projects.json`. */
export const projects = JSON.parse(
  fs.readFileSync(new URL('../../src/shared/data/projects.json', import.meta.url), 'utf8'),
) as readonly ProjectData[];

/**
 * Находит первый проект из указанной секции данных `projects.json`.
 *
 * @param section - Секция проекта (`project` или `testTask`).
 * @returns Проект из данных сайта.
 * @throws {Error} Если в данных нет проекта нужной секции.
 */
export const getProjectBySection = (section: ProjectData['section']): ProjectData => {
  const project = projects.find((item) => item.section === section);
  if (!project) {
    throw new Error(`No project found in section ${section}`);
  }
  return project;
};

/** Первый проект секции `project` для e2e-сценариев. */
export const sampleProject = getProjectBySection('project');

/** Первое тестовое задание секции `testTask` для e2e-сценариев. */
export const sampleTestTask = getProjectBySection('testTask');
