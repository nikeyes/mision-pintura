import { MOMENTS } from './petMood.js';

/** Moves the drawing of a pet as `feeling` says, `{ name, startedAt }`, or lets it breathe without one. The gestures are in `style.css`. */
export function createPetGestures(place) {
  let shown;
  show();
  function show(feeling) {
    shown = feeling;
    place.removeAttribute('data-feeling');
    if (!feeling) return;
    void place.offsetWidth; // Restarts the animation.
    place.style.setProperty('--lasts', `${MOMENTS[feeling.name]?.lastsMs ?? 0}ms`);
    place.dataset.feeling = feeling.name;
  }
  return {
    show(feeling) {
      if (feeling?.name !== shown?.name || feeling?.startedAt !== shown?.startedAt) show(feeling);
    },
  };
}
