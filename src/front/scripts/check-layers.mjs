// Checks the import direction rules from frontend-architecture.md.
// screens/ui never import data adapters or the store directly (they go through hooks);
// data/state/domain never import screens/ui/map/timeline;
// map/timeline import only domain and tokens.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('../src/atlapse/', import.meta.url).pathname;

const RULES = {
  screens: ['data', 'state'],
  ui: ['data', 'state', 'screens'],
  data: ['screens', 'ui', 'map', 'timeline', 'hooks', 'state'],
  state: ['screens', 'ui', 'map', 'timeline', 'hooks'],
  domain: ['screens', 'ui', 'map', 'timeline', 'hooks', 'state', 'data'],
  map: ['screens', 'ui', 'hooks', 'state', 'data', 'timeline'],
  timeline: ['screens', 'ui', 'hooks', 'state', 'data', 'map'],
};

// Type-only imports of contract types are fine everywhere.
const ALLOWED = [/^data\/contract$/];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(name) ? [p] : [];
  });
}

const problems = [];
for (const file of walk(ROOT)) {
  const rel = relative(ROOT, file);
  const layer = rel.split('/')[0];
  const banned = RULES[layer];
  if (!banned) continue;
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    const spec = m[1];
    let target;
    if (spec.startsWith('@/atlapse/')) target = spec.slice('@/atlapse/'.length);
    else if (spec.startsWith('.')) target = relative(ROOT, join(file, '..', spec));
    else continue;
    if (ALLOWED.some((r) => r.test(target))) continue;
    const tLayer = target.split('/')[0];
    if (banned.includes(tLayer)) problems.push(`${rel} imports ${spec} (${layer} must not import ${tLayer})`);
  }
}

if (problems.length) {
  console.error('Layer check failed:\n' + problems.map((p) => '  ' + p).join('\n'));
  process.exit(1);
}
console.log('Layer check passed.');
