import { useState } from 'react';
import type { CSSProperties } from 'react';
import { NavLink } from 'react-router-dom';

import { useDarkModeStore } from '@/store/darkModeStore';

import { DEFAULT_SHADOW_COLOR, INNER_SHADOW_COLOR_DARK } from '../model/constants';

import './Project.css';
import '@/assets/styles/pulse-animation.css';

/**
 * Пропсы компонента карточки проекта.
 */
export interface ProjectProps {
  readonly title: string;
  readonly img: string;
  readonly id: number;
  readonly background: string;
  /** Скрыть карточку от вспомогательных технологий (для скрытых карточек окна слайдера). */
  readonly ariaHidden?: boolean;
  /** Дополнительные инлайн-стили карточки (например, сдвиг в окне слайдера). */
  readonly style?: CSSProperties;
}

/**
 * Компонент карточки проекта.
 *
 * Отображает превью проекта в виде элемента списка со ссылкой на страницу
 * проекта. При наличии изображения показывает его внутри контейнера с фоном;
 * в тёмной теме цвет подсветки карточки берётся из пропа `background`.
 * Превью декоративно (`alt=""`): доступное имя ссылки собирается из заголовка,
 * поэтому скринридер называет карточку один раз.
 *
 * @param props.title - Название проекта.
 * @param props.img - URL изображения проекта.
 * @param props.id - Идентификатор проекта.
 * @param props.background - Цвет фона контейнера в тёмной теме.
 * @param props.ariaHidden - Скрыть карточку от вспомогательных технологий.
 * @param props.style - Дополнительные инлайн-стили карточки.
 * @returns Элемент списка с карточкой проекта.
 */
export default function Project({ title, img, id, background, ariaHidden, style }: ProjectProps) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const darkModeLocalStorageValue = useDarkModeStore((state) => state.darkMode);

  // Цвета теней — чистая производная от темы и фона проекта, поэтому
  // вычисляем их при рендере, а не синхронизируем через setState в эффекте.
  const isDarkMode = darkModeLocalStorageValue === 'dark';
  const projectShadowColor = isDarkMode ? background : DEFAULT_SHADOW_COLOR;
  const innerShadow = isDarkMode ? INNER_SHADOW_COLOR_DARK : DEFAULT_SHADOW_COLOR;

  /**
   * Обработчик успешной загрузки изображения: устанавливает флаг `imgLoaded`.
   *
   * @returns {void}
   */
  const handleImgLoaded = () => {
    setImgLoaded(true);
  };

  const cardStyle = {
    ...(img
      ? {
          boxShadow: `0 0 0.6875rem ${projectShadowColor}`,
          // CSS-переменная с цветом рамки проекта: её используют hover/focus-анимации в Project.css
          '--project-border-color': background,
        }
      : {
          display: 'flex',
          alignItems: 'center',
          boxShadow: `0 0 0.6875rem ${projectShadowColor}`,
          // CSS-переменная с цветом рамки проекта: её используют hover/focus-анимации в Project.css
          '--project-border-color': background,
        }),
    ...style,
  } as CSSProperties & Record<'--project-border-color', string>;

  return (
    <li
      className="project pulse-animation"
      aria-hidden={ariaHidden || undefined}
      // Скрытые карточки окна ленты не убираем из DOM, но aria-hidden не
      // убирает их ссылки из tab-порядка. inert запрещает фокус, клики
      // и выделение, поэтому скрытые карточки не мешают клавиатурной навигации.
      inert={ariaHidden ? true : undefined}
      style={cardStyle}
    >
      <NavLink
        to={`/project/${id}`}
        // Запасной вариант для браузеров без поддержки inert:
        // скрытая копия не должна попадать в tab-порядок.
        tabIndex={ariaHidden ? -1 : undefined}
        style={{
          width: 'inherit',
          maxWidth: 'inherit',
          borderRadius: 'inherit',
          boxShadow: `0 0 0.625rem ${innerShadow} inset`,
        }}
      >
        {img && (
          <div
            className="project__container"
            style={{
              background,
            }}
          >
            {/* width/height задают соотношение сторон 4:3 (все превью такие) и резервируют место,
                чтобы карточки не прыгали при загрузке; фактический размер задаёт CSS.
                alt пустой: превью декоративно, доступное имя ссылки даёт заголовок ниже. */}
            <img
              src={img}
              alt=""
              width={600}
              height={450}
              loading="lazy"
              decoding="async"
              className={`project__img ${imgLoaded ? 'project__img_loaded' : ''}`}
              onLoad={handleImgLoaded}
            />
          </div>
        )}
        <h3 className="project__title">{title}</h3>
      </NavLink>
    </li>
  );
}
