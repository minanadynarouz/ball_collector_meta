import { AnimatedController } from "@iwsdk/xr-input";
import { Group } from "three";

export class GloveVisual extends AnimatedController {
    static assetKeyPrefix = "controller-hand-glove";
    static assetProfileId = "generic-glove";

    // A child node that will hold the GLTF and be rotated/scaled
    private gloveRoot: Group;

    constructor(scene: any, camera: any, model: Group, layout: any) {
        super(scene, camera, model, layout);

        // 1) Create a pivot under the controller model
        this.gloveRoot = new Group();
        this.model.add(this.gloveRoot);

        // 2) Move all original children of model into the pivot
        //    so the adapter continues to drive `this.model`, but
        //    your rotation applies on `gloveRoot`.
        while (this.model.children.length > 1) {
            const child = this.model.children[0];
            this.gloveRoot.add(child);
        }

        // 3) Apply local rotation on the pivot (relative to controller)
        this.gloveRoot.rotation.set(0, 0, 0);
        this.gloveRoot.rotateX(-Math.PI / 2);
        this.gloveRoot.rotateY(Math.PI);
        this.gloveRoot.position.set(0, 0, 0.2);
    }

    init() {
        super.init();

        // Scale on the pivot so it’s not reset by AnimatedController
        this.gloveRoot.scale.set(0.09, 0.09, 0.09);
        this.gloveRoot.updateMatrix();
    }
}
