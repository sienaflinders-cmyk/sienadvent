// App-wide settings in KV under "settings".
import type { Env } from './env';

export type Settings = {
  /** Test clock: shifts time by this many seconds, but only for tester invites (Siena). */
  testOffsetSeconds?: number;
};

export async function getSettings(env: Env): Promise<Settings> {
  return ((await env.SIENADVENT.get('settings', 'json')) as Settings | null) ?? {};
}
