import { m, useAnimationControls } from 'framer-motion';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';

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

  // Флаг «анимация играет» не влияет на разметку и нужен только обработчикам
  // событий, поэтому храним его в ref: ре-рендер на каждый старт/финиш
  // анимации не нужен, а setState внутри эффекта запускал бы каскадные рендеры.
  const isPlayingRef = useRef(false);

  // Последний обработанный тик волны. Позволяет держать в зависимостях эффекта
  // все используемые значения и при этом запускать анимацию ровно один раз
  // на тик: изменение waveDelay (или стабильность rubberBand) не перезапускает
  // уже запланированную анимацию.
  const lastPlayedSignalRef = useRef(0);

  /**
   * Запускает анимацию «rubber band» с заданной задержкой.
   *
   * @param delaySeconds - Задержка старта анимации в секундах.
   * @returns {void}
   */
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
      isPlayingRef.current = true;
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
  // одного тика волны в AnimatedTitle), но ре-рендеры буквы с тем же сигналом
  // (и даже с другой задержкой) не должны перезапускать controls.start и
  // отменять уже запланированную отложенную анимацию — иначе буквы выбиваются
  // из волны. Это гарантирует lastPlayedSignalRef, а не пропуск зависимостей.
  useEffect(() => {
    if (playSignal === undefined || playSignal === 0) {
      return;
    }

    if (lastPlayedSignalRef.current === playSignal) {
      return;
    }

    lastPlayedSignalRef.current = playSignal;
    rubberBand(waveDelay / 1000);
  }, [playSignal, waveDelay, rubberBand]);

  return (
    <m.span
      style={{ display: 'inline-block', cursor: 'pointer' }}
      aria-hidden={decorative || undefined}
      animate={controls}
      onMouseOver={() => {
        if (!isPlayingRef.current) rubberBand();
      }}
      onAnimationComplete={() => {
        isPlayingRef.current = false;
      }}
    >
      {children}
    </m.span>
  );
}
