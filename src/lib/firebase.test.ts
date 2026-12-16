import { describe, expect, it } from 'vitest';
import {
  DEFAULT_REMOTE_CONFIG,
  isAppCheckEnabled,
  loadRemoteEventConfig,
  trackEvent,
} from './firebase';

describe('Firebase integrations safety in non-browser/default state', () => {
  it('exposes expected Remote Config defaults', () => {
    expect(DEFAULT_REMOTE_CONFIG).toEqual({
      registrationOpen: true,
      announcementBanner: '',
      maxCapacity: 0,
    });
  });

  it('resolves loadRemoteEventConfig safely to defaults without throwing', async () => {
    const cfg = await loadRemoteEventConfig();
    expect(cfg).toEqual(DEFAULT_REMOTE_CONFIG);
  });

  it('safely no-ops trackEvent when analytics is not initialized', () => {
    expect(() => trackEvent('qr_checked_in', { test: true })).not.toThrow();
  });

  it('keeps App Check disabled when no window/site key is active in Node', () => {
    expect(isAppCheckEnabled).toBe(false);
  });
});

