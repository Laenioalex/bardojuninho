const outlines = {
  overview: "M3 5h18v14H3z M12 5v14 M3 9h4v6H3 M21 9h-4v6h4 M14.5 12a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0z",
  schedule: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M7 3v4 M17 3v4 M3 10h18 M8 15h2 M14 15h2",
  results: "M7 3h10v5a5 5 0 0 1-10 0z M7 5H3v2a4 4 0 0 0 4 4 M17 5h4v2a4 4 0 0 1-4 4 M12 13v6 M8 21h8 M9 19h6",
  stats: "M3 3v18h18 M8 17v-4 M13 17V9 M18 17V5",
  opponents: "M12 22s8-3 8-11V5l-8-3-8 3v6c0 8 8 11 8 11z M9 12l2 2 4-4",
  ball: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M12 8l4 3-1.5 4.5h-5L8 11z M12 8V2 M16 11l5.5-2 M14.5 15.5l3.5 4 M9.5 15.5l-3.5 4 M8 11L2.5 9",
  goal: "M3 20V5h18v15 M3 17h18 M3 9h18 M3 13h18 M8 5v12 M12 5v12 M16 5v12",
  whistle: "M3 13h12a4 4 0 1 1 0 8H9a5 5 0 0 1-5-5v-3z M4 13V9h10l5-5h3v8l-4 3 M16 17h.01",
  balance: "M4 9h16 M4 15h16",
  downturn: "M4 6l6 6 4-3 6 8 M15 17h5v-5",
};

export function PublicIcon({ name }: { name: keyof typeof outlines }) {
  return (
    <span className={`club-icon club-icon-${name}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
        <path d={outlines[name]} />
      </svg>
    </span>
  );
}
