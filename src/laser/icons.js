const WEAPON_SHAPES = {
  pulse: '<path d="M4 14h50l6 6v8H34l-4 18H18l4-18H4z"/><path d="M62 21h10v5H62z"/>',
  rapid: '<path d="M2 16h56v14H46l3 14H39l-5-14h-8l-4 14H12l3-14H2z"/><path d="M58 18h16v3H58zM58 25h16v3H58z"/>',
  sniper: '<path d="M0 22h34l4-4h40v4H50v6H30l-4 14H16l3-14H0z"/><path d="M24 8h24v6H24z"/>',
};

export const weaponIcon = (weapon) => `<svg class="weapon-icon" viewBox="0 0 78 50" aria-hidden="true">${WEAPON_SHAPES[weapon]}</svg>`;

export const MEDAL = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 2l24 14v28L30 58 6 44V16z"/><circle cx="30" cy="30" r="13"/><path d="M30 10v12M30 38v12M10 30h12M38 30h12"/><circle class="center" cx="30" cy="30" r="3.5"/></svg>';
