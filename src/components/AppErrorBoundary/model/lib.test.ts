import { describe, expect, it, vi } from 'vitest';

import { reloadPage } from './lib';

describe('reloadPage', () => {
  it('delegates reloading to the provided target', () => {
    const reload = vi.fn();

    reloadPage({ location: { reload } });

    expect(reload).toHaveBeenCalledTimes(1);
  });
});
