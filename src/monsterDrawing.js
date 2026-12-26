const EXTRAS = {
  crown: '<path d="M-.62-.82L-.78-1.7L-.34-1.3L0-1.88L.34-1.3L.78-1.7L.62-.82Q0-1.02-.62-.82Z" fill="#ffd84a" stroke="#0a0620" stroke-width=".06" stroke-linejoin="round"/><circle cy="-1.18" r=".11" fill="#ff2bd6"/>',
  fast: '<path d="M-.5-.8L-.4-1.45L-.12-.95L0-1.6L.12-.95L.4-1.45L.5-.8Z" fill="currentColor"/>',
  boss: '<path d="M-.75-.65L-.85-1.5L-.35-.85ZM.75-.65L.85-1.5L.35-.85Z" fill="#fff"/>',
  golden: '<path d="M-.6-.75L-.6-1.4L-.3-1L0-1.6L.3-1L.6-1.4L.6-.75Q0-1.1-.6-.75Z" fill="#fff"/>',
  lava: '<path d="M-.75-.65L-.85-1.5L-.35-.85ZM.75-.65L.85-1.5L.35-.85Z" fill="#ffc93a"/>',
  ice: '<path d="M-.55-.75L-.5-1.5L-.2-.95L0-1.65L.2-.95L.5-1.5L.55-.75Z" fill="#fff"/>',
  robot: '<path d="M0-.9V-1.4" stroke="#6d7690" stroke-width=".14"/><circle cy="-1.5" r=".18" fill="#ff3355"/>',
  unicorn: '<path d="M-.2-.9L0-1.8L.2-.9Z" fill="#ffd84a"/>',
  galaxy: '<g fill="#fff"><circle cx="-.8" cy=".2" r=".07"/><circle cx=".75" cy=".3" r=".09"/><circle cx="0" cy="-.75" r=".08"/><circle cx="-.6" cy=".6" r=".05"/><circle cx=".55" cy="-.7" r=".05"/></g>',
};

export const monsterDrawing = (color, extra) => `
  <svg viewBox="-1.25 -1.1 2.5 2.5" style="color:${color}">
    ${extra === 'crown' ? '' : EXTRAS[extra] ?? ''}
    <g fill="${color}"><ellipse rx="1.1" ry="1"/><ellipse cx="-.65" cy=".8" rx=".22" ry=".34"/><ellipse cx="-.12" cy="1" rx=".27" ry=".38"/><ellipse cx=".4" cy=".9" rx=".22" ry=".34"/><ellipse cx=".8" cy=".62" rx=".17" ry=".26"/></g>
    <g fill="#fff"><circle cx="-.4" cy="-.25" r=".34"/><circle cx=".4" cy="-.25" r=".34"/></g>
    <g fill="#0a0620"><circle cx="-.33" cy="-.2" r=".16"/><circle cx=".34" cy="-.32" r=".16"/><path d="M-.42 .25Q0 .3 .42 .25Q.35 .75 0 .75Q-.35 .75-.42 .25Z"/></g>
    ${['crown', 'galaxy'].includes(extra) ? EXTRAS[extra] : ''}
  </svg>`;
