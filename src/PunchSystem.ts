import * as THREE from "three"
import { createSystem, PhysicsBody } from "@iwsdk/core"

export const PunchSystem = createSystem((world, dt) => {
    const left = world.input?.controllers?.left
    if (!left || !left.grip) return

    const trigger = left.inputSource?.gamepad?.buttons[0]?.pressed
    if (!trigger) return

    // Get controller speed
    if (!left.__lastPos) {
        left.__lastPos = new THREE.Vector3()
        return
    }

    const current = left.grip.position.clone()
    const last = left.__lastPos.clone()
    const velocity = current.sub(last).divideScalar(dt)

    left.__lastPos.copy(left.grip.position)

    // Must be a real punch movement
    if (velocity.length() < 1.2) return

    // Punch direction (forward of controller)
    const direction = new THREE.Vector3(0, 0, -1)
    direction.applyQuaternion(left.grip.quaternion).normalize()

    const force = direction.multiplyScalar(velocity.length() * 0.5) // Reduced force for swinging

    // Apply to sandbag
    world.with(PhysicsBody).forEach((entity) => {
        if (entity.object3D.name !== "sandbag") return

        const sandbag = entity.object3D

        // Store swinging velocity if not exists
        if (!sandbag.userData.swingVelocity) {
            sandbag.userData.swingVelocity = new THREE.Vector3(0, 0, 0)
            sandbag.userData.restPosition = sandbag.position.clone()
        }

        // Add punch force to swing velocity (only X and Z, no Y)
        sandbag.userData.swingVelocity.x += force.x
        sandbag.userData.swingVelocity.z += force.z

        // Haptic feedback
        left.inputSource?.gamepad?.hapticActuators?.[0]?.pulse(0.8, 30)
    })
})

// Separate system to handle swinging physics
export const SandbagSwingSystem = createSystem((world, dt) => {
    world.with(PhysicsBody).forEach((entity) => {
        if (entity.object3D.name !== "sandbag") return

        const sandbag = entity.object3D

        if (!sandbag.userData.swingVelocity) return
        if (!sandbag.userData.restPosition) return

        const restPos = sandbag.userData.restPosition
        const velocity = sandbag.userData.swingVelocity

        // Apply velocity
        sandbag.position.x += velocity.x * dt
        sandbag.position.z += velocity.z * dt

        // Spring force to return to center (rope tension)
        const springStrength = 2.0
        const toCenter = new THREE.Vector3()
        toCenter.x = restPos.x - sandbag.position.x
        toCenter.z = restPos.z - sandbag.position.z

        velocity.x += toCenter.x * springStrength * dt
        velocity.z += toCenter.z * springStrength * dt

        // Damping (air resistance + rope friction)
        const damping = 0.95
        velocity.multiplyScalar(damping)

        // Keep Y fixed (hanging from rope)
        sandbag.position.y = restPos.y
        velocity.y = 0
    })
})