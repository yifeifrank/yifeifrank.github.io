const paths = {
  globe:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 2c-6 4-6 16 0 20 6-4 6-16 0-20M2 12h20M4 6q8 4 16 0M4 18q8-4 16 0',
  search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M15.5 15.5 21 21',
  right: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  out: 'M5 19 19 5M7 5h12v12',
  book: 'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',
  batch: 'M3 4h18v16H3zM3 9h18M3 14h18M9 9v11',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  down: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  up: 'M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5',
  close: 'M6 6 18 18M18 6 6 18',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list: 'M3 5h18M3 12h18M3 19h18',
  plus: 'M5 12h14M12 5v14',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  source: 'M4 3h16v18H4zM8 8h8M8 12h8M8 16h4',
  check: 'M4 12l5 5L20 6',
  compass: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 8l-2.6 5.4L8 16l2.6-5.4z',
};
export const icon = (key, size = 18) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="${paths[key]}"/></svg>`;
