import { ONE_PAGE_LOVE, type Gallery } from './galleryPicks.ts';
import { HTTPSTER, LAPA_NINJA } from './galleryPicksMore.ts';
import { SHOWCASE_REEL } from './galleryShowcase.ts';

export { GENRE_NAMES, type Gallery, type GalleryPick } from './galleryPicks.ts';

/** Every source of Discover picks we list. Add a new gallery here and it goes live on the next start. */
export const GALLERIES: Record<string, Gallery> = Object.fromEntries([ONE_PAGE_LOVE, HTTPSTER, LAPA_NINJA, SHOWCASE_REEL].map((g) => [g.key, g]));

const key = (u: string) => u.trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
/** How many different websites the lists hold (one site listed by two galleries counts once). */
export const GALLERY_PICK_COUNT = new Set(Object.values(GALLERIES).flatMap((g) => g.picks.map((p) => key(p.url)))).size;
