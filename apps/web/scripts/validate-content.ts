/** Build gate: validates every pilot work with the Zod schemas. `npm run content:validate` (also runs in prebuild). */
import { loadAll } from '../src/lib/content/load';

const { works, issues } = loadAll();
const errors = issues.filter((i) => i.level === 'error');
for (const i of issues) console.error(`  ${i.level === 'error' ? '✘' : '!'} ${i.file}${i.path ? ` [${i.path}]` : ''} ${i.message}`);
const withBody = works.filter((w) => w.bodies.fa).length;
console.log(`validate-content: ${works.length} works, ${withBody} with fa body, ${works.filter((w) => w.bodies.en).length} with en body, ${errors.length} error(s)`);
process.exit(errors.length ? 1 : 0);
