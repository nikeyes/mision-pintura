// The part of a standing person, from the top, where a shot is critical.
const HEAD = 0.17;
// Somebody who is cut by the edge of the image, or crouching, does not show clearly where the head is.
const VISIBLE_FROM = 0.02;
const STANDING_FROM = 1.3;

/** Whether the middle of the image is on the head of the person, whose box is in parts of the image. */
export const isOnHead = ({ y, width, height }) =>
  y > VISIBLE_FROM && height > width * STANDING_FROM && 0.5 - y < height * HEAD;
