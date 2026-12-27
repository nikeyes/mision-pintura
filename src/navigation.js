// The steps between the lobby and a round, so that one touch of back does not end the round.
const GUARD = 'guard';
const ROUND_SCREENS = ['countdown', 'playing'];

/**
 * Makes the back button of the browser return to the previous screen of the game, by keeping one entry of its history for each.
 * `show(screen, path)` gets the screens that are still open, and `warn(onEnd)` tells that back again leaves the round.
 */
export function createNavigation({ history, show, warn }) {
  let path = ['menu'];
  // The last one of the path, except while warning.
  let depth = 0;

  const showLast = () => show(path.at(-1), path);
  const isWarning = () => depth < path.length - 1;

  function addStep(screen) {
    path.push(screen);
    depth += 1;
    history.pushState({ depth }, '');
  }

  function backTo(screen) {
    history.go(path.indexOf(screen) - depth);
  }

  function endWarning() {
    if (isWarning()) history.forward();
  }

  function changeRound(screen) {
    path[path.length - 1] = screen;
    showLast();
    if (!ROUND_SCREENS.includes(screen)) endWarning();
  }

  return {
    start: showLast,
    backTo,
    changeRound,
    open(screen) {
      addStep(screen);
      showLast();
    },
    /** A friend may start it while this player is anywhere after the lobby. */
    openRound(screen) {
      const lobby = path.indexOf('lobby');
      path = path.map((step, index) => (index > lobby ? GUARD : step));
      while (path.length < lobby + 3) addStep(GUARD);
      changeRound(screen);
    },
    /** For the `popstate` event, with the state of the entry where the browser is now. */
    onMove(state) {
      const newDepth = state?.depth ?? 0;
      if (newDepth > depth) {
        if (newDepth === path.length - 1) depth = newDepth;
        else history.go(depth - newDepth);
        return;
      }
      if (newDepth === depth) return;
      const isFirstWarning = !isWarning() && ROUND_SCREENS.includes(path.at(-1));
      depth = newDepth;
      if (path[depth] !== GUARD) {
        path.length = depth + 1;
        showLast();
      } else if (isFirstWarning) warn(endWarning);
      else backTo('lobby');
    },
  };
}
