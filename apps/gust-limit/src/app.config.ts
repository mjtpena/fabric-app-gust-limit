/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  {
    sub: 'demo-admin',
    name: 'Maren Solberg',
    email: 'maren@gustlimit.example',
    isAdmin: true,
    role: 'Event director',
  },
  {
    sub: 'demo-site',
    name: 'Callum Reid',
    email: 'callum@gustlimit.example',
    isAdmin: false,
    role: 'Site manager',
  },
];

export const config: AppConfig<Schema> = {
  appId: 'gust-limit',
  title: 'Gust Limit',
  tagline: 'Winter market wind-load & stand-down calls',
  accent: 'ice',
  logoPaths: [
    'M5 3 L5 21',
    'M5 5 L20 7.5 L20 11.5 L5 13 Z',
    'M10 6 L10 12.2',
    'M15 6.8 L15 11.8',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Windsock row', end: true },
    { to: '/anemometer', label: 'Anemometer' },
    { to: '/rigging', label: 'Rigging sheet' },
    { to: '/strike', label: 'Strike call' },
    { to: '/pennant', label: 'Pennant wall' },
    { to: '/about', label: 'About' },
  ],
};
