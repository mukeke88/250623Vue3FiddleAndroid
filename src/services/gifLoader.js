
/**
 * Dynamically import all GIFs from src/assets/128 using Vite's glob import.
 * Exports:
 *  - default: Array<{ name: string, url: string }>
 *  - getGifList(): same as default
 *  - getGifMap(): Record<name, url>
 */
const modules = import.meta.glob('@/assets/128/*.gif', {
  eager: true,
  import: 'default'
});

// modules: { [path: string]: string } where value is resolved URL
const gifs = Object.entries(modules).map(([path, url]) => {
  const file = path.split('/').pop() || '';
  const name = file.replace(/\.gif$/i, '');
  return { name, url };
});

export const getGifList = () => gifs.slice();

export const getGifMap = () =>
  gifs.reduce((acc, { name, url }) => {
    acc[name] = url;
    return acc;
  }, /** @type {Record<string, string>} */ ({}));

export default gifs;
