import { AmbientLight, DirectionalLight, PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** The same light in every scene, so a monster looks the same in the room and in the album. */
export function lightUp(renderer, scenes) {
  const environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04);
  for (const scene of scenes) {
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.5;
    const sun = new DirectionalLight(0xffffff, 1.5);
    sun.position.set(-2, 4, 3);
    scene.add(sun, new AmbientLight(0xffffff, 0.25));
  }
}
