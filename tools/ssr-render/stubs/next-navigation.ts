import { state } from './state';
export const notFound = (): never => { throw Object.assign(new Error('NEXT_NOT_FOUND'), { digest: 'NEXT_NOT_FOUND' }); };
export const usePathname = () => state.path;
export const useRouter = () => ({ push() {}, replace() {}, back() {}, prefetch() {} });
export const useSearchParams = () => new URLSearchParams();
