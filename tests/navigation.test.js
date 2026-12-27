import { beforeEach, expect, test } from 'vitest';
import { createNavigation } from '../src/navigation.js';

/** The history of a browser, which here moves at once. */
function openBrowser(state = null) {
  const entries = [state];
  let index = 0;
  const browser = {
    onMove: () => {},
    hasLeft: false,
    get state() { return entries[index]; },
    pushState(newState) {
      entries.splice(index + 1, Infinity, newState);
      index += 1;
    },
    go(steps) {
      if (index + steps < 0) browser.hasLeft = true;
      if (!(index + steps in entries) || steps === 0) return;
      index += steps;
      browser.onMove(entries[index]);
    },
    back: () => browser.go(-1),
    forward: () => browser.go(1),
  };
  return browser;
}

let browser;
let navigation;
let screen;
let warnings;
let endWarning;

beforeEach(() => {
  browser = openBrowser();
  screen = 'menu';
  warnings = 0;
  navigation = createNavigation({
    history: browser,
    show: (name) => { screen = name; },
    warn(onEnd) {
      warnings += 1;
      endWarning = onEnd;
    },
  });
  browser.onMove = navigation.onMove;
});

const open = (...screens) => screens.forEach(navigation.open);

function finishRound() {
  navigation.openRound('countdown');
  navigation.changeRound('playing');
  navigation.changeRound('results');
}

test('back returns to the previous screen, and leaves the page only from the menu', () => {
  open('album', 'monster');
  browser.back();
  expect(screen).toBe('album');
  browser.back();
  expect(screen).toBe('menu');
  expect(browser.hasLeft).toBe(false);
  browser.back();
  expect(browser.hasLeft).toBe(true);
});

test('back from the album returns to the results', () => {
  open('lobby');
  finishRound();
  open('album');
  browser.back();
  expect(screen).toBe('results');
});

test('back from the results returns to the lobby', () => {
  open('friends', 'lobby');
  finishRound();
  browser.back();
  expect(screen).toBe('lobby');
  browser.back();
  expect(screen).toBe('friends');
});

test('a round needs back twice', () => {
  open('lobby');
  navigation.openRound('countdown');
  navigation.changeRound('playing');
  browser.back();
  expect([screen, warnings]).toEqual(['playing', 1]);
  browser.back();
  expect([screen, warnings]).toEqual(['lobby', 1]);
});

test('back warns again when the warning is over', () => {
  open('lobby');
  navigation.openRound('playing');
  browser.back();
  endWarning();
  browser.back();
  expect([screen, warnings]).toEqual(['playing', 2]);
});

test('a warning that ends after leaving the round changes nothing', () => {
  open('lobby');
  navigation.openRound('playing');
  browser.back();
  browser.back();
  endWarning();
  expect(screen).toBe('lobby');
});

test('a round that ends during the warning shows its results as usual', () => {
  open('lobby');
  navigation.openRound('playing');
  browser.back();
  navigation.changeRound('results');
  endWarning();
  open('shop');
  browser.back();
  expect(screen).toBe('results');
});

test('a friend may start a round while this player looks at the album', () => {
  open('lobby');
  finishRound();
  open('album', 'monster');
  navigation.openRound('playing');
  browser.back();
  expect([screen, warnings]).toEqual(['playing', 1]);
  browser.back();
  expect(screen).toBe('lobby');
  browser.back();
  expect(screen).toBe('menu');
});

test('playing again does not make the way back longer', () => {
  open('lobby');
  finishRound();
  finishRound();
  browser.back();
  expect(screen).toBe('lobby');
});

test('goes straight to the menu from anywhere', () => {
  open('friends', 'lobby');
  finishRound();
  navigation.backTo('menu');
  expect(screen).toBe('menu');
});

test('forward does not enter again a room that was left', () => {
  open('lobby');
  browser.back();
  browser.forward();
  expect(screen).toBe('menu');
  browser.back();
  expect(browser.hasLeft).toBe(true);
});
