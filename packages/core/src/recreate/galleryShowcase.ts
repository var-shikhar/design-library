import type { Gallery } from './galleryPicks.ts';

/**
 * The real sites named in the showcase reel the owner shared on 16 December 2026 (a reel by
 * charles.unemployed on Instagram, posted 28 November 2026). Each becomes a Discover link-out card with
 * its name, address and this credit. Shopify Editions is left out because the reel gave no address.
 */
export const SHOWCASE_REEL: Gallery = {
  key: 'showcase-reel',
  name: 'a showcase reel by charles.unemployed on Instagram',
  site: 'https://www.instagram.com/charles.unemployed/',
  reviewBase: '',
  picks: [
    { name: 'Lando Norris (by OFF+BRAND)', url: 'https://landonorris.com/', genres: ['portfolio'] },
    { name: 'Lusion', url: 'https://lusion.co/', genres: ['portfolio'] },
    { name: 'Igloo Inc.', url: 'https://igloo.inc/', genres: [] },
    { name: 'Jhey Tompkins', url: 'https://jhey.dev/', genres: ['portfolio', 'personal'] },
    { name: 'Mana Yerba Mate', url: 'https://en.manayerbamate.com/', genres: ['e-commerce'] },
    { name: 'Josh Puckett', url: 'https://joshpuckett.me/', genres: ['portfolio', 'personal'] },
    { name: 'Metalab', url: 'https://www.metalab.com/', genres: ['portfolio'] },
    { name: 'Outpace Studios', url: 'https://outpacestudios.com/', genres: ['portfolio'] },
    { name: 'Joel Califa', url: 'https://joelcalifa.com/', genres: ['portfolio', 'personal'] },
  ],
};
