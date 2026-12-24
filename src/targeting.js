/** The largest square around the crosshair, in screen coordinates. Only this part is searched, so things look bigger. */
export function aimedSquare({ width, height }) {
  const side = Math.min(width, height);
  return { x: (width - side) / 2, y: (height - side) / 2, side };
}

/** The same square in the video, which fills the screen like CSS `object-fit: cover`: scaled up and centred. */
export function aimedSquareInVideo(video, screen) {
  const side = aimedSquare(screen).side / Math.max(screen.width / video.width, screen.height / video.height);
  return { x: (video.width - side) / 2, y: (video.height - side) / 2, side };
}

/** Detections are measured as parts of the aimed square. */
export function toScreenBox(box, screen) {
  const { x, y, side } = aimedSquare(screen);
  return { x: x + box.x * side, y: y + box.y * side, width: box.width * side, height: box.height * side };
}

/** A cup on a table is inside the table's box, so the smallest target is the one being aimed at. */
export const findTargetAt = (point, targets) =>
  targets.filter((target) => contains(target, point)).sort((a, b) => area(a) - area(b))[0];

const contains = (box, { x, y }) =>
  x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;

const area = (box) => box.width * box.height;
