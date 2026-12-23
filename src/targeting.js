// The video fills the screen like CSS `object-fit: cover`: scaled up and centred, cropping what overflows.
export function toScreenBox(box, video, screen) {
  const scale = Math.max(screen.width / video.width, screen.height / video.height);
  const offsetX = (screen.width - video.width * scale) / 2;
  const offsetY = (screen.height - video.height * scale) / 2;
  return {
    x: box.x * scale + offsetX,
    y: box.y * scale + offsetY,
    width: box.width * scale,
    height: box.height * scale,
  };
}

/** When people overlap, the one who looks larger is in front. */
export const findNearestTargetAt = (point, targets) => targetsBySizeAt(point, targets).at(-1);

/** A cup on a table is inside the table's box, so the smallest thing is the one being aimed at. */
export const findSmallestTargetAt = (point, targets) => targetsBySizeAt(point, targets)[0];

const targetsBySizeAt = (point, targets) =>
  targets.filter((target) => contains(target, point)).sort((a, b) => area(a) - area(b));

const contains = (box, { x, y }) =>
  x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;

const area = (box) => box.width * box.height;
