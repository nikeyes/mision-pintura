import { Euler, MathUtils, Quaternion, Vector3 } from 'three';

const UP = new Vector3(0, 1, 0);
const TOWARDS_VIEWER = new Vector3(0, 0, 1);
// The sensors measure from a phone lying on a table, and the camera looks through its back.
const FROM_TABLE = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
// The angle that most phone cameras see along the longest side of the video.
const CAMERA_ANGLE = 65;

/** How the camera is turned, from a `deviceorientation` event and the rotation of the screen, in degrees. */
export function eyeFrom({ alpha, beta, gamma }, screenAngle) {
  const [x, y, z] = [beta, alpha, -gamma].map(MathUtils.degToRad);
  return new Quaternion().setFromEuler(new Euler(x, y, z, 'YXZ'))
    .multiply(FROM_TABLE)
    .multiply(new Quaternion().setFromAxisAngle(TOWARDS_VIEWER, -MathUtils.degToRad(screenAngle)));
}

export function directionOf(eye) {
  const { x, y, z } = new Vector3(0, 0, -1).applyQuaternion(eye);
  return { yaw: Math.atan2(-x, -z), pitch: Math.asin(MathUtils.clamp(y, -1, 1)) };
}

/** Each phone has its own idea of where north is. This makes the way it looks now the front. */
export function alignTo(front) {
  const turn = new Quaternion().setFromAxisAngle(UP, -directionOf(front).yaw);
  return (eye) => turn.clone().multiply(eye);
}

/** The angle, in degrees, that the camera image covers from top to bottom when it fills the screen. */
export function verticalFov(screen, video) {
  const scale = Math.max(screen.width / video.width, screen.height / video.height);
  const focalLength = (Math.max(video.width, video.height) * scale) / 2 / Math.tan(MathUtils.degToRad(CAMERA_ANGLE / 2));
  return 2 * MathUtils.radToDeg(Math.atan(screen.height / 2 / focalLength));
}
