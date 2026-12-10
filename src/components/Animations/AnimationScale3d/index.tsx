import { m, useAnimationControls } from 'framer-motion';
import { ReactNode, useCallback, useEffect, useState } from 'react';

import {
  DEFAULT_DURATION,
  DEFAULT_TRANSITION_TIMES,
  RUBBER_BAND_KEYFRAMES,
} from './model/constants';

export interface AnimationScale3dProps {
  readonly children: ReactNode;
  /**
   * Помечает элемент как декоративный (`aria-hidden="true"`): используется,
   * когда родительский заголовок задаёт корректный accessible name через
   * `aria-label` (см. `AnimatedTitle`), и скринридер не должен читать
   * содержимое по отдельным буквам.
   */
  readonly decorative?: boolean;
  /**
   * Счётчик волн автозапуска. При его увеличении (значение больше 0) анимация
   * запускается автоматически с задержкой `waveDelay`. Без пропса (undefined)
   * поведение компонента не меняется — работает только анимация по наведению.
   */
  readonly playSignal?: number;
  /** Задержка старта анимации волны для этой буквы, в миллисекундах. */
  readonly waveDelay?: number;
}

/**
 * Компонент анимации «rubber band» для отдельной буквы.
 *
 * Запускается по наведению мыши и автоматически при увеличении счётчика
 * `playSignal` — так `AnimatedTitle` запускает волну по всем буквам заголовка.
 *
 * @param props - пропсы компонента.
 * @param props.children - содержимое буквы.
 * @param props.decorative - скрывать ли букву от скринридеров.
 * @param props.playSignal - счётчик автозапуска волны.
 * @param props.waveDelay - задержка старта волны в миллисекундах.
 * @returns {JSX.Element} Анимированный `span` с содержимым буквы.
 */
export default function AnimationScale3d({
  children,
  playSignal,
  waveDelay = 0,
  decorative = false,
}: AnimationScale3dProps) {
  const controls = useAnimationControls();
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const rubberBand = useCallback(
    (delaySeconds = 0) => {
      void controls.start({
        transform: RUBBER_BAND_KEYFRAMES,
        transition: {
          times: DEFAULT_TRANSITION_TIMES,
          duration: DEFAULT_DURATION,
          delay: delaySeconds,
        },
      });
      setIsPlaying(true);
    },
    [controls],
  );

  // ВАЖНО о единицах: transition у framer-motion задаёт delay и duration
  // в секундах, а waveDelay приходит в миллисекундах — поэтому ниже
  // конвертируем делением на 1000. Ранее delay передавался в мс «как есть»:
  // буква с waveDelay=60 мс получала анимацию с задержкой 60 секунд, из-за
  // чего в волне визуально участвовали только буквы с нулевой задержкой,
  // а onAnimationComplete отложенных анимаций не срабатывал и через флаг
  // isPlaying навсегда блокировал hover.

  // Автозапуск волны: реакция строго на изменение счётчика playSignal —
  // ровно один запуск анимации на каждый тик волны. Пока сигнал 0 или не
  // передан вовсе, анимация не запускается.
  //
  // Задержка waveDelay меняется синхронно с playSignal (оба вычисляются из
  // одного тика волны в AnimatedTitle), поэтому читаем её из замыкания
  // текущего рендера. Намеренно не включаем waveDelay и rubberBand в
  // зависимости: любые ре-рендеры буквы (например, переключение флага
  // isPlaying) не должны перезапускать controls.start и отменять уже
  // запланированную отложенную анимацию — иначе буквы выбиваются из волны
  // и участвуют не все символы заголовка.
  useEffect(() => {
    if (playSignal === undefined || playSignal === 0) {
      return;
    }
    rubberBand(waveDelay / 1000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playSignal]);

  return (
    <m.span
      style={{ display: 'inline-block', cursor: 'pointer' }}
      aria-hidden={decorative || undefined}
      animate={controls}
      onMouseOver={() => {
        if (!isPlaying) rubberBand();
      }}
      onAnimationComplete={() => setIsPlaying(false)}
    >
      {children}
    </m.span>
  );
}
