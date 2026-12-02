// Lets Node import "*.css" (the root layouts do) as an empty module; the styles are bundled separately into site.css.
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`
export async function resolve(specifier, ctx, next) {
  if (specifier.endsWith('.css')) return { url: 'data:text/javascript,export default {}', format: 'module', shortCircuit: true };
  return next(specifier, ctx);
}`));
