import { useCallback, useState } from 'react';

import { AnimatedTitle } from '@/components/Animations/AnimatedTitle';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { PAGES } from '@/shared/constants/seo';

import { CONTACTS_LIST, CONTACTS_TITLE } from './model/constants';
import { ContactItem } from './UI';

/**
 * Страница «Контакты».
 *
 * Рендерит анимированный заголовок первого уровня со словом «Contacts»
 * (компонент `AnimatedTitle`) и список контактов из `CONTACTS_LIST`:
 * ссылка на Telegram и ссылка на Email.
 * Значения контактов набираются «печатной машинкой» по очереди: после
 * завершения набора одного контакта запускается следующий, а набранный
 * текст остаётся на экране. Курсор виден только у активного контакта и
 * остаётся на последнем после завершения всей последовательности.
 *
 * `useDocumentMeta(PAGES.contacts)` выставляет для страницы
 * `<meta name="robots" content="noindex, nofollow">`: контактные данные
 * не должны попадать в поисковую выдачу. Дополнительно сами ссылки
 * помечаются `rel="nofollow"` в компоненте `ContactItem`.
 *
 * @returns {JSX.Element} Разметка страницы «Контакты».
 */
export default function Contacts() {
  useDocumentMeta(PAGES.contacts);
  const [activeIndex, setActiveIndex] = useState(0);

  /**
   * Переводит активным следующий контакт после завершения набора текущего.
   *
   * @returns {void}
   */
  const handleTypingComplete = useCallback(() => {
    setActiveIndex((index) => Math.min(index + 1, CONTACTS_LIST.length - 1));
  }, []);

  return (
    <main className="section">
      <div className="container">
        <div style={{ marginBottom: '5rem' }}>
          <AnimatedTitle title={CONTACTS_TITLE} />
        </div>

        <ul className="content-list">
          {CONTACTS_LIST.map((item, index) => (
            <ContactItem
              key={item.id}
              item={item}
              isStarted={index <= activeIndex}
              isActive={index === activeIndex}
              onTypingComplete={handleTypingComplete}
            />
          ))}
        </ul>
      </div>
    </main>
  );
}
