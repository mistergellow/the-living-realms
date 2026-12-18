/**
 * Drawn placeholders for the profession icons (request #192), one stroke
 * glyph each. A painted PNG in content/professions/<id>/ wins.
 */
export const PROFESSION_GLYPH: Record<string, string> = {
  hunting: 'M6 3c7 3 7 15 0 18M6 3v18M3 12h15M15 9l3 3-3 3',
  fishing: 'M3 12c4-6 11-6 15 0-4 6-11 6-15 0ZM18 12l3-3v6l-3-3M8 11h.01',
  herbalism: 'M5 19c0-9 6-14 14-14 0 8-5 14-14 14ZM5 19l8-8',
  woodcutting: 'M13 6 4 20M12 4l6 6c-2 2-5 2-7 0-1-2-1-4 1-6Z',
  mining: 'M4 20 14 10M5 7c5-4 11-4 15 0M12 5l7 7',
  crafter: 'M14 6l4 4M3 21l9-9M12 4l8 8-3 3-8-8Z',
  blacksmith: 'M4 8h13c0 3-2 5-5 5h-1v3h3v3H7v-3h3v-3H9C6 13 4 11 4 8Z',
  runecrafter: 'M7 3h10l2 18H5L7 3ZM12 7v10M12 9l3 3M12 12l-3 3',
  carpentry: 'M3 15 15 3l6 6L9 21H3v-6ZM7 15l2 2M10 12l2 2M13 9l2 2',
  leatherworking:
    'M6 4c2 1 4 1 6 0 2 1 4 1 6 0l-1 6 2 3-3 2 1 5c-2-1-3-1-5 0-2-1-3-1-5 0l1-5-3-2 2-3L6 4Z',
  tailoring: 'M5 19 19 5M16 5h3v3M5 19c3 0 3-4 6-4s3 4 6 4',
  jewelcrafting: 'M6 3h12l3 6-9 12L3 9l3-6ZM3 9h18M9 3l3 18M15 3l-3 18',
  alchemy: 'M9 3h6M10 3v6L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V3M7 15h10',
  cooking: 'M4 10h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-5ZM2 10h20M9 6c0-1 1-2 1-3M14 6c0-1 1-2 1-3',
  scribing: 'M20 4C12 4 7 10 6 18l-2 2M6 18c6 0 11-4 14-14M10 14h4',
};
