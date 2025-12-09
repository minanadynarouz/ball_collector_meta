import { createSystem, PhysicsBody, PhysicsShape, PhysicsShapeType, PhysicsState, Interactable, DistanceGrabbable, OneHandGrabbable } from "@iwsdk/core"
import * as THREE from "three"
import { textureLoaderFunction } from "./utils/textureLoaderFunction"


export class BallSpawnerSystem extends createSystem({}) {
    elapsed = 0
    private spawnInterval = 1 // Spawn every 1 second
    private lastSpawn = 0
    maxDuration = 90 // 1.5 minute
    private active = true
    private textureLoader!: THREE.TextureLoader
    private texturesLoaded = false
    private textures: THREE.Texture[] = []

    init() {
        // console.log("BallSpawnerSystem initialized")
        this.textureLoader = new THREE.TextureLoader();

        // Load ALL textures ONCE during initialization
        const textureUrls = [
            "/textures/brickWall.jpg",
            "/textures/CeramicPottery.jpg",
            "/textures/MetalSteelBrush.jpg",
            "/textures/rockBall.jpg",
            "/textures/ground.jpg",
            "/textures/FoodPastry.jpg",
            "/textures/FoodCoffee.jpg",
            "/textures/Terrazzo.png",
            "/textures/MetalGalvanized.jpg"
        ]

        // Load textures and wait for all to finish
        let loadedCount = 0
        textureUrls.forEach((url) => {
            const texture = textureLoaderFunction(this.textureLoader, url, new THREE.Vector2(2, 2));

            // Wait for texture to load
            this.textureLoader.load(url, (loadedTexture) => {
                loadedCount++
                // console.log(`Loaded texture ${loadedCount}/${textureUrls.length}: ${url}`)

                if (loadedCount === textureUrls.length) {
                    this.texturesLoaded = true
                    // console.log("✅ All textures loaded! Ready to spawn balls.")
                }
            }, undefined, (error) => {
                console.error(`❌ Error loading texture: ${url}`, error)
            })
            this.textures.push(texture)
        })
    }

    update(dt: number) {
        this.elapsed += dt

        // Stop spawning after 1 minute
        if (this.elapsed >= this.maxDuration) {
            this.active = false
            return
        }

        if (!this.active) return

        // Check if it's time to spawn
        if (this.elapsed - this.lastSpawn >= this.spawnInterval) {
            this.lastSpawn = this.elapsed

            // console.log("Spawning ball at", this.elapsed)

            // Random size between 0.2 and 0.8
            const radius = Math.random() * 0.6 + 0.2

            // Random color
            const colors = [0x290C22, 0x4057a7, 0xa8a927, 0x89cef9, 0xefc62d, 0xff92e, 0xda1467]
            const color = colors[Math.floor(Math.random() * colors.length)]


            // Create ball mesh
            const geometry = new THREE.SphereGeometry(radius, 16, 16)
            const material = new THREE.MeshStandardMaterial({ map: this.textures[Math.floor(Math.random() * this.textures.length)] })
            const colorMaterial = new THREE.MeshStandardMaterial({ color: color })
            const ball = new THREE.Mesh(geometry, material)
            const ballWithColor = new THREE.Mesh(geometry, colorMaterial)

            // Random position at ceiling (y = 10)
            const x = ((Math.random() - 0.5) * 10) - 10;
            const z = (Math.random() - 0.5) * 10
            ball.position.set(-16.32, 5.984034, -0.35)
            ballWithColor.position.set(-16.32, 5.984034, 6.359178)

            ball.name = "grabbable-ball"
            ballWithColor.name = "grabbable-ball-with-color"
            this.world.scene.add(ball)
            this.world.scene.add(ballWithColor)

            // console.log("Ball created at position:", ball.position)

            // const density = Math.random() * 0.9 + 0.1
            // const friction = Math.random() * 0.9 + 0.1
            // const restitution = Math.random() * 0.9 + 0.1

            // Create entity with physics
            const ballEntity = this.world.createTransformEntity(ball)
            ballEntity.addComponent(PhysicsShape, {
                shape: PhysicsShapeType.Sphere,
                dimensions: [radius, 0, 0],
                density: 0.5,
                friction: 0.5,
                restitution: 0.7
            })
            ballEntity.addComponent(PhysicsBody, {
                state: PhysicsState.Dynamic,
            })

            // Make it grabbable
            ballEntity.addComponent(Interactable)
            ballEntity.addComponent(DistanceGrabbable, {
                translate: true,
                rotate: true,
                scale: false
            })
            // Increase speed (initial velocity)


            // Create entity with physics
            const ballEntityWithColor = this.world.createTransformEntity(ballWithColor)
            ballEntityWithColor.addComponent(PhysicsShape, {
                shape: PhysicsShapeType.Sphere,
                dimensions: [radius, 0, 0],
                density: 0.5,
                friction: 0.5,
                restitution: 0.7
            })
            ballEntityWithColor.addComponent(PhysicsBody, {
                state: PhysicsState.Dynamic
            })

            // Make it grabbable
            ballEntityWithColor.addComponent(Interactable)
            ballEntityWithColor.addComponent(DistanceGrabbable, {
                translate: true,
                rotate: true,
                scale: false
            })


        }

    }
    public resetSpawner() {
        this.elapsed = 0
        this.lastSpawn = 0
        this.active = true

        // Optional: remove existing balls from the scene
        this.world.scene.children.forEach(obj => {
            if (obj.name === "grabbable-ball" || obj.name === "grabbable-ball-with-color") {
                this.world.scene.remove(obj)
            }
        })
    }
}


