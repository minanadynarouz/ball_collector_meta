import { createComponent, createSystem, Types } from "@iwsdk/core";

const AXES = {
    X: 'X',
    Y: 'Y',
    Z: 'Z',
}

export const Spinner = createComponent("Spinner", {
    speed: { type: Types.Float32, default: 1.0 },
    axis: { type: Types.Enum, enum: AXES, default: AXES.Y },
})

export class SpinSystem extends createSystem({
    spinner: { required: [Spinner] },
}) {
    update(delta: any) {
        this.queries.spinner.entities.forEach((entity) => {
            const speed = entity.getValue(Spinner, "speed");
            const axis = entity.getValue(Spinner, "axis");

            const rotationAmount = speed! * delta;
            switch (axis) {
                case 'X':
                    entity.object3D!.rotateX(rotationAmount);
                    break;
                case 'Y':
                    entity.object3D!.rotateY(rotationAmount);
                    break;
                case 'Z':
                    entity.object3D!.rotateZ(rotationAmount);
                    break;
            }
        })
    }
}