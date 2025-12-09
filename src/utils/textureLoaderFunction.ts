import * as THREE from "three";

export const textureLoaderFunction = (textureLoader: THREE.TextureLoader, url: string, repeat: THREE.Vector2) => {
    const texture = textureLoader.load(url);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat.x, repeat.y);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
}