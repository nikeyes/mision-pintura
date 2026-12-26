const DARK = 'fill="#0c0820" stroke="#5b4f9c" stroke-width="2"';

const FRONTS = {
  classic: `<rect x="118" y="50" width="52" height="16" rx="6" ${DARK}/><rect x="164" y="45" width="10" height="26" rx="5" fill="currentColor"/><path d="M62 42V24a24 20 0 0 1 48 0v18Z" fill="#9fe8ff55"/><path d="M64 42V26h44v16Z" fill="currentColor"/>`,
  balloon: `<path d="M118 44l38-14v56l-38-14Z" ${DARK}/><circle cx="172" cy="57" r="25" fill="currentColor"/><path d="M160 46q6-9 15-8" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/><rect x="66" y="24" width="40" height="18" rx="8" fill="currentColor"/>`,
  burst: `${[40, 53, 66].map((y) => `<rect x="116" y="${y}" width="60" height="9" rx="4" ${DARK}/><circle cx="178" cy="${y + 4.5}" r="5.5" fill="currentColor"/>`).join('')}<circle cx="86" cy="24" r="19" fill="#9fe8ff33" stroke="currentColor" stroke-width="6"/><circle cx="86" cy="24" r="8" fill="currentColor"/>`,
  shower: `<rect x="118" y="50" width="34" height="14" rx="5" ${DARK}/><path d="M148 57l22-32q8 32 0 64Z" fill="currentColor"/>${[[178, 33], [181, 45], [184, 57], [181, 69], [178, 81]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="currentColor"/>`).join('')}<path d="M58 42q0-28 28-28t28 28Z" fill="currentColor"/>`,
};

/** Seen from the side, with the paint in the colour of the text. */
export const weaponDrawing = (weapon) => `
  <svg viewBox="22 2 180 122" aria-hidden="true">
    <path d="M44 74l28-2-8 44q-2 6-9 5l-14-2q-6-1-5-8Z" fill="#140e30" stroke="#5b4f9c" stroke-width="2"/>
    <path d="M76 74q0 20 20 18" fill="none" stroke="#5b4f9c" stroke-width="5"/>
    <path d="M30 50q4-11 18-11h64q14 0 16 18 0 18-16 18H44q-12 0-14-12Z" fill="#2a2350" stroke="#5b4f9c" stroke-width="2"/>
    <rect x="50" y="53" width="58" height="8" rx="4" fill="#5ffbff"/>${FRONTS[weapon]}
  </svg>`;
