import { networks } from './networks';
import { policies } from './policies';
import { routing } from './routing';
import { services } from './services';
import { specialist } from './specialist';
import { switching } from './switching';
import { projects } from './projects';
import type { Scenario } from './core';

export const workshops = new Map<string, Scenario>();
for (const group of [networks, policies, routing, services, specialist, switching, projects]) {
  for (const [key, simulation] of Object.entries(group)) {
    const id = /^\d+$/.test(key) ? 'PTL-' + key.padStart(4, '0') : key;
    if (workshops.has(id)) throw new Error('Duplicate simulation ' + id);
    workshops.set(id, simulation);
  }
}
