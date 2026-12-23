import { describe, expect, it } from 'vitest';
import { TargetTracker } from '../src/tracker.js';

const seen = (label, x) => ({ label, x, y: 0, width: 100, height: 100 });

function trackerSeeing(...detections) {
  const tracker = new TargetTracker();
  tracker.update(detections, 0);
  return tracker;
}

describe('TargetTracker', () => {
  it('recognises something that moved a little as the same thing', () => {
    const tracker = trackerSeeing(seen('person', 0));
    const [before] = tracker.visibleAt(0);
    tracker.update([seen('person', 30)], 100);
    expect(tracker.visibleAt(100).map(({ id }) => id)).toEqual([before.id]);
  });

  it('keeps two people apart when the detector lists them in another order', () => {
    const tracker = trackerSeeing(seen('person', 0), seen('person', 300));
    const [left, right] = tracker.visibleAt(0);
    tracker.update([seen('person', 310), seen('person', 10)], 100);
    const byId = new Map(tracker.visibleAt(5000 / 50).map((target) => [target.id, target]));
    expect(byId.get(left.id).x).toBeLessThan(byId.get(right.id).x);
  });

  it('does not confuse different kinds of things in the same place', () => {
    const tracker = trackerSeeing(seen('cup', 0));
    const [cup] = tracker.visibleAt(0);
    tracker.update([seen('book', 0)], 100);
    expect(tracker.visibleAt(100).find(({ label }) => label === 'book').id).not.toBe(cup.id);
  });

  it('survives the detector missing something for a moment', () => {
    const tracker = trackerSeeing(seen('person', 0));
    const [before] = tracker.visibleAt(0);
    tracker.update([], 200);
    expect(tracker.visibleAt(200)).toHaveLength(1);
    tracker.update([], 1000);
    expect(tracker.visibleAt(1000)).toHaveLength(0);
    tracker.update([seen('person', 10)], 1200);
    expect(tracker.visibleAt(1200)[0].id).toBe(before.id);
  });

  it('moves smoothly towards the latest detection', () => {
    const tracker = trackerSeeing(seen('person', 0));
    tracker.visibleAt(0);
    tracker.update([seen('person', 50)], 100);
    const [{ x: soon }] = tracker.visibleAt(116);
    const [{ x: later }] = tracker.visibleAt(400);
    expect(soon).toBeGreaterThan(0);
    expect(soon).toBeLessThan(50);
    expect(later).toBeCloseTo(50, 0);
  });
});
