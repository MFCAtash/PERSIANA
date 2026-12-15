import type { ReactNode } from 'react';
import '../../../stories.css';

/**
 * Stories segment shell. `stories.css` (the `.st-*` design sheet) is imported
 * here — not in the (dark) group layout — so home/listings/explore pages that
 * never render a `.st-*` class no longer download it (~10.7 KB gz).
 */
export default function StoriesLayout({ children }: { children: ReactNode }) {
  return children;
}
