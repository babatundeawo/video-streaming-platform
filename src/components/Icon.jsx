const PATHS = {
  home: 'M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5',
  subs: 'M4 8h16v12H4zM7 4h10M10 11.5l5 2.5-5 2.5z',
  plus: 'M12 5v14M5 12h14',
  library: 'M4 4v16M9 4v16M14 5l5 14',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4',
  mic: 'M12 15a3 3 0 003-3V6a3 3 0 00-6 0v6a3 3 0 003 3zM6 11a6 6 0 0012 0M12 17v4',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19',
  moon: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z',
  heart: 'M12 20s-8-4.7-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6.3-8 11-8 11z',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v7h14v-7',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  download: 'M12 4v11M8 11l4 4 4-4M5 20h14',
  flag: 'M5 21V4h12l-2 4 2 4H5',
  upload: 'M12 16V4M7 9l5-5 5 5M4 17v3h16v-3',
}

export default function Icon({ name, filled = false }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
