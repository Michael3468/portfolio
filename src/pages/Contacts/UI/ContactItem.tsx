import type { ComponentType, ReactNode } from 'react';

import { AnimationTyping } from '@/components/Animations/AnimationTyping';
import type { ContactIcon, ContactItem } from '@/pages/Contacts/Contacts.types';

import EmailIcon from './EmailIcon';
import LocationIcon from './LocationIcon';
import TelegramIcon from './TelegramIcon';

export interface ContactItemProps {
  readonly item: ContactItem;
  /** Запущен ли набор значения контакта (для последовательной анимации). */
  readonly isStarted?: boolean;
  /** Активен ли этот контакт: только у активного виден мигающий курсор. */
  readonly isActive?: boolean;
  /** Колбэк, вызываемый после завершения набора значения контакта. */
  readonly onTypingComplete?: () => void;
}

/** Компоненты иконок, заменяющих видимые заголовки контактов. */
const CONTACT_ICONS: Record<ContactIcon, ComponentType<{ label: string }>> = {
  location: LocationIcon,
  telegram: TelegramIcon,
  email: EmailIcon,
};

/**
 * Значение `rel` для ссылок на контакты.
 *
 * `nofollow` — подсказка поисковым системам не переходить по ссылке и не
 * учитывать её при ранжировании. Это дополнение к страничному
 * `<meta name="robots" content="noindex, nofollow">`, который задаётся
 * в `PAGES.contacts` и закрывает от индексации всю страницу контактов.
 */
export const CONTACT_LINK_REL = 'nofollow';

/**
 * Элемент списка контактов страницы «Контакты».
 *
 * Рендерит заголовок секции и значение в одну строку: либо текст (`text`),
 * либо видимую ссылку (`link`) без промежуточной подписи.
 *
 * Особенности разметки:
 * - значение идёт сразу после заголовка в том же `<h2>`, поэтому, например,
 *   получается «Location: St. Petersburg, Russia» без переноса на новую строку;
 * - если задан `icon`, вместо текстового заголовка выводится SVG-иконка,
 *   а `title` становится её доступной подписью (геометка для Location,
 *   самолётик для Telegram, конверт для Email);
 * - для ссылки используется `link.label` — открытый адрес или URL
 *   (например, `mikhail3468@yandex.ru`), а не текст вроде «Click to send message»;
 * - ссылка помечается `rel="nofollow"`, чтобы поисковики не переходили по ней
 *   и не учитывали её при ранжировании;
 * - значение набирается той же «печатной машинкой», что и подзаголовок на
 *   главной, но без удаления: после набора текст остаётся на экране. Пропы
 *   `isStarted`/`isActive`/`onTypingComplete` позволяют странице запускать
 *   контакты по очереди, а `showCursor` оставляет курсор только у активного.
 *
 * @param props - пропсы компонента.
 * @param props.item - данные контакта.
 * @param props.isStarted - запущен ли набор значения (по умолчанию `true`).
 * @param props.isActive - активен ли контакт (по умолчанию `true`).
 * @param props.onTypingComplete - колбэк завершения набора значения.
 * @returns {JSX.Element} Разметка элемента списка контактов.
 */
export default function ContactItem({
  item,
  isStarted = true,
  isActive = true,
  onTypingComplete,
}: ContactItemProps) {
  const { title, text, link, icon, withTextShadow } = item;
  // Тень применяется только к Telegram и Email, как задано в CONTACTS_LIST.
  const headingClass = withTextShadow ? 'title-2 text-shadow' : 'title-2';
  const Icon = icon ? CONTACT_ICONS[icon] : null;

  let valueContent: ReactNode = null;
  if (text !== undefined) {
    valueContent = (
      <AnimationTyping
        text={text}
        start={isStarted}
        loop={false}
        showCursor={isActive}
        onComplete={onTypingComplete}
      />
    );
  } else if (link) {
    valueContent = (
      <a href={link.href} className="text-shadow" rel={CONTACT_LINK_REL}>
        <AnimationTyping
          text={link.label}
          start={isStarted}
          loop={false}
          showCursor={isActive}
          onComplete={onTypingComplete}
        />
      </a>
    );
  }

  return (
    <li className="content-list__item">
      <h2 className={headingClass}>
        {Icon ? <Icon label={title} /> : `${title}:`}{' '}
        {/*
          Обёртка `<p>` не используется намеренно: она вернула бы перенос
          значения на новую строку.
        */}
        {valueContent}
      </h2>
    </li>
  );
}
