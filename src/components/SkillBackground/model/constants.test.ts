import { describe, expect, it } from 'vitest';

import {
  resolveSkillTile,
  SKILL_BACKGROUND_ICONS,
  SNOW_FRAME_INTERVAL_MS,
  SNOW_MAX_FRAME_DELTA_SECONDS,
} from './constants';

describe('SkillBackground constants', () => {
  it('contains every skill tile with a resolved URL', () => {
    expect(SKILL_BACKGROUND_ICONS.length).toBeGreaterThan(0);

    SKILL_BACKGROUND_ICONS.forEach((icon) => {
      expect(icon.url).toMatch(/\.svg|data:image\/svg\+xml/);
      expect(icon.label.length).toBeGreaterThan(0);
      expect(icon.size).toBeGreaterThan(0);
    });
  });

  it('throws for an unknown tile file', () => {
    expect(() => resolveSkillTile('unknown.svg')).toThrow('Skill tile not found');
  });

  it('limits snow updates to about 30 FPS and caps large frame gaps', () => {
    expect(SNOW_FRAME_INTERVAL_MS).toBeCloseTo(1000 / 30);
    expect(SNOW_MAX_FRAME_DELTA_SECONDS).toBeCloseTo(0.05);
  });
});
