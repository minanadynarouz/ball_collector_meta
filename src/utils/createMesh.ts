import * as THREE from "three";
import { PhysicsBody, PhysicsState, LocomotionEnvironment, World, PhysicsShapeType, PhysicsShape } from "@iwsdk/core";

// Create function to create walls, takes in the position, rotation,, scale, scene, world and texture
export const createMeshWithLocomotion = (geoVerticies: THREE.Vector3, position: THREE.Vector3, rotation: THREE.Euler, scale: THREE.Vector3, scene: THREE.Scene, world: World, texture: THREE.Texture, locomotion: Boolean) => {
  const geometry = new THREE.BoxGeometry(geoVerticies.x, geoVerticies.y, geoVerticies.z);
  const material = new THREE.MeshBasicMaterial({ map: texture });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position.x, position.y, position.z);
  mesh.rotateY(rotation.y);
  mesh.scale.set(scale.x, scale.y, scale.z);
  scene.add(mesh);
  if (locomotion) {
    return world.createTransformEntity(mesh).addComponent(PhysicsBody, { state: PhysicsState.Static }).addComponent(LocomotionEnvironment);
  }

  return world.createTransformEntity(mesh);
}


export const createECS = (
  assetLoaded: any,
  addToScene: boolean,
  scene: THREE.Scene,
  world: World,
  name: string,
  physicsDimensions: THREE.Vector3,
  physicsState: (typeof PhysicsState)[keyof typeof PhysicsState],
  physicsShape: (typeof PhysicsShapeType)[keyof typeof PhysicsShapeType],
  locomotion: boolean,
) => {
  if (assetLoaded) {
    if (addToScene) {
      scene.add(assetLoaded);
    }
    assetLoaded.name = name;
    const entity = world.createTransformEntity(assetLoaded);
    entity.addComponent(PhysicsShape, {
      shape: physicsShape,
      dimensions: [physicsDimensions.x, physicsDimensions.y, physicsDimensions.z],
    });
    entity.addComponent(PhysicsBody, { state: physicsState });
    if (locomotion) {
      entity.addComponent(LocomotionEnvironment);
    }
    return entity;
  } else {
    console.error(`Asset ${name} not found`);
    return null;
  }
}