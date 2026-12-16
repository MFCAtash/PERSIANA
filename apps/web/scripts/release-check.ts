/**
 * Release gate (stricter than the build).
 *
 *   --gate=mvp      >= 3 *published* works READY (phase-5 exit criterion; coordinates may still be approximate)
 *   --gate=release  every work published+verified, fa.mdx, verified coordinates, licensed images (default)
 *
 * Not part of `build` — run it before turning NEXT_PUBLIC_ALLOW_INDEXING on:
 *   npm run content:release        # release mode (release gate)
 *   npm run content:release:mvp    # mvp mode (phase-5 exit criterion)
 *
 * Exit codes: 0 pass · 1 gate fail · 2 bad arguments or a content load error.
 */
import { loadAll } from '../src/lib/content/load';
import { runReleaseCheck } from '../src/lib/content/release-cli';

process.exit(runReleaseCheck(process.argv.slice(2), loadAll));