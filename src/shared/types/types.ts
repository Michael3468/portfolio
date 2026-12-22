export type DarkMode = 'light' | 'dark';

/** Раздел, к которому относится проект: собственный проект или тестовое задание. */
export type ProjectSection = 'project' | 'testTask';

export interface ProjectItem {
  readonly id: number;
  readonly title: string;
  readonly skills: string;
  readonly section: ProjectSection;
  /** Превью для списка (URL после сборки). */
  readonly img: string;
  /** Обложка для страницы проекта (URL после сборки). */
  readonly bigImg: string;
  /** Уменьшенная обложка для srcset (URL после сборки). */
  readonly bigImgSmall: string;
  readonly background: string;
  readonly gitHubLink: string;
  readonly liveDemo: string;
}

/** Узел JSON-LD: объект schema.org с произвольным набором полей. */
export type JsonLdNode = Readonly<Record<string, unknown>>;

/** Документ JSON-LD с контекстом schema.org и графом узлов. */
export interface JsonLdDocument {
  readonly '@context': 'https://schema.org';
  readonly '@graph': readonly JsonLdNode[];
}

/** Минимальные данные проекта, нужные для генерации JSON-LD. */
export interface JsonLdProject {
  readonly id: number;
  readonly title: string;
  readonly skills: string;
  readonly gitHubLink?: string;
  readonly liveDemo?: string;
}
