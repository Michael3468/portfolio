import type { CSSProperties } from 'react';

import { isSafeHttpUrl } from '@/shared/lib/url';
import './styles.css';

/** Коэффициент перевода пикселей в rem (1rem = 16px). */
const PX_PER_REM = 16;

/**
 * Переводит значение в пикселях в эквивалентную строку в rem.
 *
 * @param value - Значение в пикселях.
 * @returns Строка вида `1.5rem`.
 */
const toRem = (value: number): string => `${value / PX_PER_REM}rem`;

/**
 * Пропсы кнопки-ссылки с иконкой.
 *
 * Иконка декоративна по определению: `buttonText` обязателен, поэтому доступное
 * имя ссылки всегда собирается из видимого текста. Передавать текстовую
 * альтернативу для иконки не нужно и нельзя — это дублировало бы имя.
 */
export interface ButtonIconWithLinkProps {
  readonly buttonText: string;
  readonly link?: string | null;
  readonly img?: string | null;
  readonly border?: number;
  readonly borderType?:
    | 'none'
    | 'hidden'
    | 'dotted'
    | 'dashed'
    | 'solid'
    | 'double'
    | 'groove'
    | 'ridge'
    | 'inset'
    | 'outset';
  readonly borderColor?: string;
  readonly borderRadius?: number;
  readonly buttonWidth?: number;
  readonly buttonHeight?: number;
  readonly imgWidth?: number;
  readonly imgHeight?: number;
  readonly fontWeight?: 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
  readonly fontSize?: number;
  readonly fontColor?: string;
  readonly backgroundColor?: string;
  readonly boxShadowColor?: string;
  readonly boxShadowBlurRadius?: number;
  readonly boxShadowSpreadRadius?: number;
  readonly boxShadowX?: number;
  readonly boxShadowY?: number;
  readonly style?: CSSProperties;
  readonly imgStyle?: CSSProperties;
  readonly buttonTextStyle?: CSSProperties;
}

/**
 * Кнопка-ссылка с иконкой и текстом.
 *
 * Внешне похожа на кнопку, но это `<a>`: при наличии безопасного `link` получает
 * `href`, `target="_blank"` и `rel="noopener noreferrer"`. Небезопасные адреса
 * (например, `javascript:` или `data:`) игнорируются — ссылка рендерится без
 * `href`. Иконка рендерится декоративной (`alt=""`, `aria-hidden="true"`), имя
 * ссылки задаёт `buttonText`.
 *
 * @param props.buttonText - Видимый текст кнопки, он же доступное имя ссылки.
 * @param props.link - Адрес перехода; без него или с небезопасной схемой ссылка рендерится без `href`.
 * @param props.img - URL иконки.
 * @param props.border - Толщина рамки в пикселях (переводится в rem).
 * @param props.borderType - Стиль рамки.
 * @param props.borderColor - Цвет рамки.
 * @param props.borderRadius - Радиус скругления в пикселях.
 * @param props.buttonWidth - Ширина кнопки в пикселях.
 * @param props.buttonHeight - Высота кнопки в пикселях.
 * @param props.imgWidth - Ширина иконки в пикселях.
 * @param props.imgHeight - Высота иконки в пикселях.
 * @param props.fontWeight - Насыщенность шрифта текста.
 * @param props.fontSize - Размер шрифта текста в пикселях.
 * @param props.fontColor - Цвет текста.
 * @param props.backgroundColor - Фон кнопки.
 * @param props.boxShadowColor - Цвет тени.
 * @param props.boxShadowBlurRadius - Размытие тени в пикселях.
 * @param props.boxShadowSpreadRadius - Растяжение тени в пикселях.
 * @param props.boxShadowX - Смещение тени по X в пикселях.
 * @param props.boxShadowY - Смещение тени по Y в пикселях.
 * @param props.style - Дополнительные стили ссылки.
 * @param props.imgStyle - Дополнительные стили иконки.
 * @param props.buttonTextStyle - Дополнительные стили текста.
 * @returns {JSX.Element} Ссылка с декоративной иконкой и текстом.
 */
export default function ButtonIconWithLink({
  buttonText,
  link = null,
  img = null,
  border = 2,
  borderType = 'solid',
  borderColor = 'black',
  borderRadius = 5,
  buttonWidth = 190,
  buttonHeight = 40,
  imgWidth = 26,
  imgHeight = 26,
  fontWeight = 700,
  fontSize = 14,
  fontColor = 'black',
  backgroundColor = 'white',
  boxShadowColor = 'black',
  boxShadowBlurRadius = 5,
  boxShadowSpreadRadius = 2,
  boxShadowX = 0,
  boxShadowY = 0,
  style = {},
  imgStyle = {},
  buttonTextStyle = {},
}: ButtonIconWithLinkProps) {
  const borderStyle =
    border != null && border > 0 ? `${toRem(border)} ${borderType} ${borderColor}` : 'none';
  const safeLink = link !== null && isSafeHttpUrl(link) ? link : null;

  return (
    <a
      className="btn-outline"
      style={{
        border: borderStyle,
        borderRadius: toRem(borderRadius),
        width: toRem(buttonWidth),
        height: toRem(buttonHeight),
        background: `${backgroundColor}`,
        boxShadow: `${boxShadowColor} ${toRem(boxShadowX)} ${toRem(boxShadowY)} ${toRem(boxShadowBlurRadius)} ${toRem(boxShadowSpreadRadius)}`,
        ...style,
      }}
      href={safeLink ?? undefined}
      {...(safeLink && { target: '_blank', rel: 'noopener noreferrer' })}
    >
      {img && (
        <img
          src={img}
          width={imgWidth}
          height={imgHeight}
          alt=""
          aria-hidden="true"
          style={{ ...imgStyle }}
        />
      )}
      <span
        style={{
          fontWeight: `${fontWeight}`,
          fontSize: toRem(fontSize),
          color: `${fontColor}`,
          ...buttonTextStyle,
        }}
      >
        {buttonText}
      </span>
    </a>
  );
}
