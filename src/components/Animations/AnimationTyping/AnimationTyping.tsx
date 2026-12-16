import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

import './AnimationTyping.css';

export interface AnimationTypingProps {
  readonly text: string;
  readonly typingSpeed?: number;
  readonly deletingSpeed?: number;
  readonly cursorBlinkSpeed?: number;
  readonly pauseBeforeDelete?: number;
  readonly pauseBeforeType?: number;
  readonly className?: string;
  readonly style?: CSSProperties;
}

type Phase = 'typing' | 'pausing' | 'deleting' | 'pause';

/**
 * Набранная часть текста вместе с текстом, которому она принадлежит.
 *
 * Пара нужна, чтобы при смене пропа `text` не сбрасывать состояние через
 * setState в эффекте: пока сохранённый текст не совпадает с текущим,
 * компонент показывает пустую строку и цикл набора начинается заново.
 */
interface TypedText {
  readonly text: string;
  readonly value: string;
}

/**
 * Компонент анимации «печатной машинки».
 *
 * Посимвольно печатает `text`, делает паузу, удаляет текст и повторяет цикл.
 * Рядом с текстом мигает блок-курсор.
 *
 * Доступность: визуальная анимация и курсор скрыты от скринридеров
 * (`aria-hidden="true"`), а стабильный `text` выводится один раз в визуально
 * скрытом элементе. Иначе вспомогательные технологии читали бы случайный
 * обрывок фразы или объявляли каждый набранный символ.
 *
 * @param props - пропсы компонента.
 * @param props.text - текст, который нужно «напечатать».
 * @param props.typingSpeed - задержка между символами при наборе, мс.
 * @param props.deletingSpeed - задержка между символами при удалении, мс.
 * @param props.cursorBlinkSpeed - период мигания курсора, с.
 * @param props.pauseBeforeDelete - пауза перед удалением набранного текста, мс.
 * @param props.pauseBeforeType - пауза перед новым набором, мс.
 * @param props.className - дополнительный CSS-класс обёртки.
 * @param props.style - инлайн-стили обёртки.
 * @returns {JSX.Element} Обёртка с набранным текстом и курсором.
 */
export default function AnimationTyping({
  text,
  typingSpeed = 80,
  deletingSpeed = 40,
  cursorBlinkSpeed = 0.6,
  pauseBeforeDelete = 2000,
  pauseBeforeType = 800,
  className,
  style,
}: AnimationTypingProps) {
  const [typed, setTyped] = useState<TypedText>({ text, value: '' });
  const [cursorVisible, setCursorVisible] = useState(true);

  // Показываем набранный текст только если он относится к актуальному пропу.
  const displayed = typed.text === text ? typed.value : '';

  const displayedRef = useRef('');
  const textRef = useRef(text);

  // Cursor blink
  useEffect(() => {
    const interval = setInterval(() => setCursorVisible((p) => !p), cursorBlinkSpeed * 500);
    return () => clearInterval(interval);
  }, [cursorBlinkSpeed]);

  // Main loop
  useEffect(() => {
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    // Смена текста перезапускает набор с пустой строки. Здесь же (в эффекте,
    // а не в рендере) обновляем ref-ы, чтобы цикл работал от актуального текста.
    if (textRef.current !== text) {
      textRef.current = text;
      displayedRef.current = '';
    }

    const run = (phase: Phase) => {
      if (cancelled) return;

      if (phase === 'typing') {
        if (displayedRef.current.length < textRef.current.length) {
          displayedRef.current = textRef.current.slice(0, displayedRef.current.length + 1);
          setTyped({ text: textRef.current, value: displayedRef.current });
          const id = setTimeout(() => run('typing'), typingSpeed);
          timers.push(id);
        } else {
          const id = setTimeout(() => run('pausing'), pauseBeforeDelete);
          timers.push(id);
        }
      } else if (phase === 'pausing') {
        const id = setTimeout(() => run('deleting'), 0);
        timers.push(id);
      } else if (phase === 'deleting') {
        if (displayedRef.current.length > 0) {
          displayedRef.current = textRef.current.slice(0, displayedRef.current.length - 1);
          setTyped({ text: textRef.current, value: displayedRef.current });
          const id = setTimeout(() => run('deleting'), deletingSpeed);
          timers.push(id);
        } else {
          const id = setTimeout(() => run('pause'), pauseBeforeType);
          timers.push(id);
        }
      } else {
        const id = setTimeout(() => run('typing'), 0);
        timers.push(id);
      }
    };

    const id = setTimeout(() => run('typing'), typingSpeed);
    timers.push(id);

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [text, typingSpeed, deletingSpeed, pauseBeforeDelete, pauseBeforeType]);

  return (
    <span className={className} style={style}>
      <span className="animation-typing__text" aria-hidden="true">
        {displayed}
        <span
          className="typing-cursor"
          style={{
            opacity: cursorVisible ? 1 : 0,
            transition: `opacity ${cursorBlinkSpeed / 2}s`,
          }}
        />
      </span>
      <span className="animation-typing__sr-only">{text}</span>
    </span>
  );
}
