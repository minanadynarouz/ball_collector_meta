import {
  AssetManifest,
  AssetType,
  SessionMode,
  AssetManager,
  World,
  Interactable,
  DistanceGrabbable,
  PhysicsBody,
  PhysicsShape,
  PhysicsState,
  PhysicsShapeType,
  PhysicsSystem,
  LocomotionEnvironment,
} from "@iwsdk/core";

import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { PMREMGenerator } from "three";

import * as THREE from "three";
import { createMeshWithLocomotion, createECS } from "./utils/createMesh.js";
import { PanelSystem } from "./panel.js";
import { RobotSystem } from "./robot.js";
import { SpinSystem } from "./spinner.js";
import { GloveVisual } from "./glove-controller.js";
import { PunchSystem, SandbagSwingSystem } from "./PunchSystem.js";
import { BallSpawnerSystem } from "./BallSpawnerSystem.js";
import { ScoreSystem } from "./ScoreSystem.js";
import { textureLoaderFunction } from "./utils/textureLoaderFunction.js";

const assets: AssetManifest = {
  chimeSound: {
    url: "/audio/chime.mp3",
    type: AssetType.Audio,
    priority: "background",
  },
  webxr: {
    url: "/textures/webxr.png",
    type: AssetType.Texture,
    priority: "critical",
  },
  controllerLeft: {
    url: "/glxf/A red boxing glove.gltf",
    type: AssetType.GLTF,
    priority: "critical",
  },
  controllerRight: {
    url: "/gltf/generated/A red boxing glove.gltf",
    type: AssetType.GLTF,
    priority: "critical",
  },
  drone: {
    url: "/glxf/drone.gltf",
    type: AssetType.GLTF,
    priority: "critical",
  },
  sandBag: {
    url: "/gltf/generated/A%20leather%20punching%20bag.gltf",
    type: AssetType.GLTF,
    priority: "background",
  },
};

const container = document.getElementById("scene-container") as HTMLDivElement;

container.onpointerdown = (e) => {
  e.preventDefault();
  container.setPointerCapture(e.pointerId);
};

World.create(container,
  {
    assets,
    xr: {
      sessionMode: SessionMode.ImmersiveVR,
      offer: "always",
      features: { handTracking: true, layers: true },
    },
    features: {
      locomotion: { useWorker: true },
      grabbing: true,
      physics: true,
      sceneUnderstanding: false,
    },
    level: "/glxf/Composition.glxf",
  },
).then(async (world) => {
  const { camera, scene, renderer } = world;

  // Renderer tone mapping & exposure — important for HDR appearance
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  camera.position.set(0, 1.5, -4);
  camera.rotateY(Math.PI * 0.75);


  // --- Load HDR and apply as real sky (background + environment) ---
  // Use async loader so we can await PMREM processing and dispose safely
  try {
    const hdrTexture = await new RGBELoader().loadAsync("/textures/cloudy.hdr");

    // Use as equirectangular environment map
    hdrTexture.mapping = THREE.EquirectangularReflectionMapping;

    scene.background = null;
    scene.environment = hdrTexture;

    // Add a big inverted sphere to show the HDR as sky
    const skyGeo = new THREE.SphereGeometry(50, 64, 64);
    const skyMat = new THREE.MeshBasicMaterial({
      map: hdrTexture,
      side: THREE.BackSide,          // render inside of the sphere
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    console.log("✅ HDR environment and sky dome loaded");

  } catch (err) {
    console.error("Failed to load HDR:", err);
  }

  // const pmremGenerator = new THREE.PMREMGenerator(renderer);
  // pmremGenerator.compileEquirectangularShader();

  // const hdrTexture = await new RGBELoader()
  //   .setDataType(THREE.FloatType)
  //   .loadAsync("/textures/green_landscape.hdr");

  // // Create env map for PBR reflections (high quality)
  // const envMap = pmremGenerator.fromEquirectangular(hdrTexture).texture;
  // scene.environment = envMap;

  // // Create high-res sky dome for visual background
  // const skyGeo = new THREE.SphereGeometry(60, 512, 512);
  // const skyMat = new THREE.MeshBasicMaterial({
  //   map: hdrTexture,   // use raw HDR (full resolution)
  //   side: THREE.BackSide,
  // });
  // const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  // scene.add(skyMesh);

  // // Cleanup
  // pmremGenerator.dispose();

  // Register physics & components in the world
  world
    .registerSystem(PhysicsSystem, { configData: { gravity: [0, -1, 0] } })
    .registerComponent(PhysicsBody)
    .registerComponent(PhysicsShape);

  // Add physics to the flooring
  const floor = scene.getObjectByName("floor duplicate");
  const floorEntity = createECS(floor, false, scene, world, "floor", new THREE.Vector3(20, 0.1, 50), PhysicsState.Static, PhysicsShapeType.Box, true);
  if (floorEntity && floorEntity.object3D) {
    floorEntity.object3D.position.set(0, 0.2, 0);
  }

  // Add physics to the ceiling
  const ceiling = scene.getObjectByName("floor");
  const ceilingEntity = createECS(ceiling, false, scene, world, "ceiling", new THREE.Vector3(20, 1, 10), PhysicsState.Static, PhysicsShapeType.Box, true);
  if (ceilingEntity && ceilingEntity.object3D) {
    ceilingEntity.object3D.position.set(0, 5, 0);
  }

  // Add physics to the sliders
  const slider = scene.getObjectByName("water slide");
  createECS(slider, false, scene, world, "slider", new THREE.Vector3(2, 2, 1.5), PhysicsState.Static, PhysicsShapeType.Box, false);

  const slider2 = scene.getObjectByName("water slide duplicate");
  createECS(slider2, false, scene, world, "slider2", new THREE.Vector3(0, 2, 0), PhysicsState.Static, PhysicsShapeType.Box, false);

  const planeForSlider = scene.getObjectByName("planeForSlider");
  createECS(planeForSlider, false, scene, world, "planeForSlide", new THREE.Vector3(12, 1, 9), PhysicsState.Kinematic, PhysicsShapeType.Box, false);

  const planeForSlider2 = scene.getObjectByName("planeForSlider duplicate");
  createECS(planeForSlider2, false, scene, world, "planeForSlide2", new THREE.Vector3(17, 1, 9), PhysicsState.Kinematic, PhysicsShapeType.Box, false);

  const woodenBox = scene.getObjectByName("A wooden figurine shelf");

  createECS(
    woodenBox,
    false,
    scene,
    world,
    "woodenBox",
    new THREE.Vector3(3, 3, 1.5),
    PhysicsState.Static,
    PhysicsShapeType.Box,
    false
  );

  const bed = scene.getObjectByName("A bed");

  createECS(
    bed,
    false,
    scene,
    world,
    "bed",
    new THREE.Vector3(2, 3, 2),
    PhysicsState.Static,
    PhysicsShapeType.Box,
    false
  );

  const sideBoard = scene.getObjectByName("Sideboard");

  createECS(
    sideBoard,
    false,
    scene,
    world,
    "sideBoard",
    new THREE.Vector3(3, 3, 3),
    PhysicsState.Static,
    PhysicsShapeType.Box,
    false
  );

  const sofa = scene.getObjectByName("LeatherSofa");

  createECS(
    sofa,
    false,
    scene,
    world,
    "LeatherSofa",
    new THREE.Vector3(3, 2, 3),
    PhysicsState.Static,
    PhysicsShapeType.Box,
    false
  );



  const tvDuplicate = scene.getObjectByName("TV duplicate");
  // Add a physics box roughly matching the scaled TV so balls collide with the screen
  createECS(
    tvDuplicate,
    false,
    scene,
    world,
    "tvDuplicate",
    new THREE.Vector3(4, 4, 1.5),
    PhysicsState.Static,
    PhysicsShapeType.Box,
    false
  );

  const window = scene.getObjectByName("A sturdy window perch");
  // Add a physics box roughly matching the scaled TV so balls collide with the screen
  createECS(
    window,
    false,
    scene,
    world,
    "window",
    new THREE.Vector3(4, 4, 1.5),
    PhysicsState.Static,
    PhysicsShapeType.Box,
    false
  );

  const ladder = scene.getObjectByName("Sturdy wooden ladder");
  // Add a physics box roughly matching the scaled TV so balls collide with the screen
  createECS(
    ladder,
    false,
    scene,
    world,
    "ladder",
    new THREE.Vector3(4, 4, 1.5),
    PhysicsState.Static,
    PhysicsShapeType.Box,
    false
  );


  // Change Visual Implementation for both controllers
  if (world.input) {
    const leftAdapter = world.input.visualAdapters.controller.left;
    const rightAdapter = world.input.visualAdapters.controller.right;

    const gloveLoader = {
      loadGLTF: async (url: string) => {
        const isLeft = url.includes("left");
        const key = isLeft ? "controllerLeft" : "controllerRight";
        const gltf = AssetManager.getGLTF(key);
        if (!gltf) throw new Error(`Glove asset ${key} not found`);
        return { ...gltf, scene: gltf.scene.clone(true) };
      },
    };

    // @ts-ignore
    leftAdapter.assetLoader = gloveLoader;
    leftAdapter.updateVisualImplementation(GloveVisual);

    // @ts-ignore
    rightAdapter.assetLoader = gloveLoader;
    rightAdapter.updateVisualImplementation(GloveVisual);
  }

  // Get wall textures, load them and apply them to the walls, add physics to the walls
  const textureLoader = new THREE.TextureLoader();
  const brickTexture = textureLoaderFunction(textureLoader, "/textures/brickWall.jpg", new THREE.Vector2(5, 5));

  const wallFrontMesh = createMeshWithLocomotion(new THREE.Vector3(20, 12, 0.1), new THREE.Vector3(0, 4, -10), new THREE.Euler(0, 0, 0), new THREE.Vector3(1, 1, 1), scene, world, brickTexture, true);
  const wallBackMesh = createMeshWithLocomotion(new THREE.Vector3(20, 12, 0.1), new THREE.Vector3(0, 4, 10), new THREE.Euler(0, 0, 0), new THREE.Vector3(1, 1, 1), scene, world, brickTexture, true);
  const wallLeftMesh = createMeshWithLocomotion(new THREE.Vector3(20, 12, 0.1), new THREE.Vector3(10, 4, 0), new THREE.Euler(0, Math.PI * 0.5, 0), new THREE.Vector3(1, 1, 1), scene, world, brickTexture, true);

  const walls = [wallFrontMesh, wallBackMesh, wallLeftMesh];

  walls.forEach(wall => {
    wall.addComponent(PhysicsBody, { state: PhysicsState.Static });
    wall.addComponent(PhysicsShape, {
      shape: PhysicsShapeType.Box,
      dimensions: [20, 12, 0.1]
    });
  });


  // Create drone mesh and make it locomotion environment
  const { scene: droneMesh } = AssetManager.getGLTF("drone")!;
  droneMesh.position.set(1.2, 0.85, -5);

  world
    .createTransformEntity(droneMesh)
    .addComponent(Interactable)
    .addComponent(DistanceGrabbable, {
      translate: true,
      rotate: true,
      scale: true,
    });

  // Create sandbag mesh and make it dynamic
  const sandBagAsset = AssetManager.getGLTF("sandBag");
  if (sandBagAsset) {
    const sandBag = sandBagAsset.scene;
    scene.add(sandBag);
    sandBag.name = "sandbag";
    const sandBagEntity = world.createTransformEntity(sandBag);
    sandBagEntity.addComponent(PhysicsShape, {
      shape: PhysicsShapeType.Box,
      dimensions: [0.5, 1.7, 0.5],
      friction: 0.8,
    });
    sandBagEntity.addComponent(PhysicsBody, {
      state: PhysicsState.Kinematic
    });
    sandBagEntity.addComponent(LocomotionEnvironment);
    sandBag.position.set(-6.330383, 1.8, -4.349136);
  }



  // Register systems
  world
    .registerSystem(RobotSystem)
    .registerSystem(PanelSystem)
    .registerSystem(SpinSystem)
    .registerSystem(PunchSystem)
    .registerSystem(BallSpawnerSystem)
    .registerSystem(ScoreSystem)
    .registerSystem(SandbagSwingSystem)

});
