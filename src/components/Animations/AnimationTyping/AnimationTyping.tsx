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
  /**
   * Запускать ли набор текста. При `false` визуальный текст остаётся пустым,
   * а доступная копия уже присутствует в разметке — это позволяет запускать
   * набор нескольких текстов по очереди.
   */
  readonly start?: boolean;
  /**
   * Повторять ли цикл «набор → пауза → удаление». При `false` набранный текст
   * остаётся на экране после завершения.
   */
  readonly loop?: boolean;
  /** Показывать ли мигающий курсор. */
  readonly showCursor?: boolean;
  /** Вызывается, когда текст полностью набран. */
  readonly onComplete?: () => void;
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
 * Посимвольно печатает `text`. В режиме по умолчанию (`loop`) после паузы
 * удаляет текст и повторяет цикл; с `loop={false}` текст остаётся на экране.
 * Рядом с текстом мигает блок-курсор (его можно скрыть через `showCursor`).
 * Набор можно отложить пропом `start`, а о завершении сообщает `onComplete` —
 * так текст набирается по очереди с другими экземплярами компонента.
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
 * @param props.start - запускать ли набор текста (по умолчанию `true`).
 * @param props.loop - повторять ли цикл набора и удаления (по умолчанию `true`).
 * @param props.showCursor - показывать ли мигающий курсор (по умолчанию `true`).
 * @param props.onComplete - колбэк, вызываемый после набора полного текста.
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
  start = true,
  loop = true,
  showCursor = true,
  onComplete,
  className,
  style,
}: AnimationTypingProps) {
  const [typed, setTyped] = useState<TypedText>({ text, value: '' });
  const [cursorVisible, setCursorVisible] = useState(true);

  // Показываем набранный текст только если он относится к актуальному пропу.
  const displayed = typed.text === text ? typed.value : '';

  const displayedRef = useRef('');
  const textRef = useRef(text);
  const completedRef = useRef<string | null>(null);
  const onCompleteRef = useRef(onComplete);

  // Актуальный колбэк храним в ref, чтобы его смена (например, инлайн-стрелка
  // из родителя) не перезапускала эффект набора и не сбрасывала прогресс.
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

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
      completedRef.current = null;
    }

    // Набор ещё не запущен: доступная копия уже в разметке, а таймеры не идут.
    if (!start) {
      return undefined;
    }

    /**
     * Сообщает о завершении набора текущего текста ровно один раз.
     *
     * @returns {void}
     */
    const complete = () => {
      if (completedRef.current === textRef.current) {
        return;
      }

      completedRef.current = textRef.current;
      onCompleteRef.current?.();
    };

    /**
     * Планирует шаг цикла и запоминает таймер для очистки при размонтировании.
     *
     * @param callback - Функция, которую нужно вызвать по таймеру.
     * @param delay - Задержка в миллисекундах.
     * @returns {void}
     */
    const schedule = (callback: () => void, delay: number) => {
      const id = setTimeout(callback, delay);
      timers.push(id);
    };

    /**
     * Выполняет один шаг набора текста и планирует следующий.
     *
     * @returns {void}
     */
    const runTyping = () => {
      const currentLength = displayedRef.current.length;
      const fullLength = textRef.current.length;

      if (currentLength < fullLength) {
        displayedRef.current = textRef.current.slice(0, currentLength + 1);
        setTyped({ text: textRef.current, value: displayedRef.current });

        if (displayedRef.current.length === fullLength) {
          complete();

          // В режиме без цикла останавливаемся: текст остаётся на экране.
          if (!loop) {
            return;
          }
        }

        schedule(() => run('typing'), typingSpeed);
        return;
      }

      if (!loop) {
        // Пустой текст или повторный запуск эффекта после завершения набора.
        complete();
        return;
      }

      schedule(() => run('pausing'), pauseBeforeDelete);
    };

    /**
     * Выполняет один шаг удаления текста и планирует следующий.
     *
     * @returns {void}
     */
    const runDeleting = () => {
      if (displayedRef.current.length === 0) {
        schedule(() => run('pause'), pauseBeforeType);
        return;
      }

      displayedRef.current = textRef.current.slice(0, displayedRef.current.length - 1);
      setTyped({ text: textRef.current, value: displayedRef.current });
      completedRef.current = null;
      schedule(() => run('deleting'), deletingSpeed);
    };

    /**
     * Запускает шаг цикла для текущей фазы.
     *
     * @param phase - Фаза анимации: набор, пауза, удаление или ожидание.
     * @returns {void}
     */
    const run = (phase: Phase) => {
      if (cancelled) return;

      switch (phase) {
        case 'typing':
          runTyping();
          break;
        case 'pausing':
          schedule(() => run('deleting'), 0);
          break;
        case 'deleting':
          runDeleting();
          break;
        default:
          schedule(() => run('typing'), 0);
      }
    };

    schedule(() => run('typing'), typingSpeed);

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [text, typingSpeed, deletingSpeed, pauseBeforeDelete, pauseBeforeType, start, loop]);

  return (
    <span className={className} style={style}>
      <span className="animation-typing__text" aria-hidden="true">
        {displayed}
        {showCursor && (
          <span
            className="typing-cursor"
            style={{
              opacity: cursorVisible ? 1 : 0,
              transition: `opacity ${cursorBlinkSpeed / 2}s`,
            }}
          />
        )}
      </span>
      <span className="animation-typing__sr-only">{text}</span>
    </span>
  );
}
