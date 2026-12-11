// Copies the built fonts into apps/web/public/fonts (the folder layout fonts.css expects). Dependency-free.
import { cpSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dest = resolve(root, '../../apps/web/public/fonts');
mkdirSync(resolve(dest, 'web'), { recursive: true });
cpSync(resolve(root, 'fonts.css'), resolve(dest, 'fonts.css'));
cpSync(resolve(root, 'nastaliq.css'), resolve(dest, 'nastaliq.css'));
cpSync(resolve(root, 'web'), resolve(dest, 'web'), { recursive: true });
const used = { Amiri: ['Regular', 'Bold', 'Italic', 'BoldItalic'], Lateef: ['Regular', 'Medium', 'SemiBold', 'Bold'], Gulzar: ['Regular'], EBGaramond: ['VF', 'Italic-VF'], CormorantGaramond: ['VF', 'Italic-VF'] };
for (const [fam, styles] of Object.entries(used)) {
  mkdirSync(resolve(dest, 'src', fam), { recursive: true });
  cpSync(resolve(root, 'src', fam, 'OFL.txt'), resolve(dest, 'src', fam, 'OFL.txt'));
  for (const s of styles) {
    const f = `${fam}-${s}.ttf`;
    if (existsSync(resolve(root, 'src', fam, f))) cpSync(resolve(root, 'src', fam, f), resolve(dest, 'src', fam, f));
  }
}
console.log('fonts synced to apps/web/public/fonts:', readdirSync(resolve(dest, 'web')).length, 'web files');
