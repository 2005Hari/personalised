// Visualizer - Handles all Three.js rendering
import * as THREE from 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.module.js';

class Visualizer {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.clock = new THREE.Clock();

        this.objects = []; // Track active objects to animate
        this.particleSystem = null;
        this.roseGroup = null;

        this.container = document.getElementById('canvas-container');
    }

    init() {
        // Scene Setup
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.FogExp2(0x050508, 0.02);

        // Camera
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
        this.camera.position.z = 10;
        this.camera.position.y = 0;

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.container.appendChild(this.renderer.domElement);

        // Lights
        const ambient = new THREE.AmbientLight(0x404040);
        this.scene.add(ambient);

        const pointLight = new THREE.PointLight(0xff4d80, 2, 50);
        pointLight.position.set(0, 5, 5);
        this.scene.add(pointLight);

        // Initial Scene: Stars
        this.createStarField();

        // Animation Loop
        this.animate();

        // Resize
        window.addEventListener('resize', this.onResize.bind(this));
    }

    createStarField() {
        // Clear previous
        this.clearScene();

        const geometry = new THREE.BufferGeometry();
        const count = 3000;
        const positions = new Float32Array(count * 3);
        const sizes = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 50;
            positions[i * 3 + 1] = (Math.random() - 0.5) * 50;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 50;
            sizes[i] = Math.random() * 0.1;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        const material = new THREE.PointsMaterial({
            size: 0.1,
            color: 0xffffff,
            transparent: true,
            opacity: 0.8,
            sizeAttenuation: true
        });

        this.particleSystem = new THREE.Points(geometry, material);
        this.scene.add(this.particleSystem);
        this.objects.push(this.particleSystem);
    }

    createNebula() {
        this.clearScene();
        // Simulating nebula with soft cloud planes
        const geometry = new THREE.PlaneGeometry(30, 30);
        // We'll create a few layers
        for (let i = 0; i < 5; i++) {
            const material = new THREE.MeshBasicMaterial({
                color: i % 2 === 0 ? 0xff4d80 : 0x7c3aed, // Pink & Purple
                transparent: true,
                opacity: 0.1,
                side: THREE.DoubleSide,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.z = -5 - i * 2;
            mesh.rotation.z = Math.random() * Math.PI;
            mesh.userData = { rotationSpeed: (Math.random() - 0.5) * 0.002 };

            this.scene.add(mesh);
            this.objects.push(mesh);
        }

        // Add some floating particles too
        this.createStarField();
    }

    createEnergyOrbs() {
        this.clearScene();
        // Bouncing, lively orbs
        const geometry = new THREE.SphereGeometry(0.5, 32, 32);

        for (let i = 0; i < 15; i++) {
            const material = new THREE.MeshStandardMaterial({
                color: 0xffcba4, // Gold
                emissive: 0xff4d80,
                emissiveIntensity: 0.5,
                roughness: 0.1,
                metalness: 0.8
            });
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 10
            );
            mesh.userData = {
                velocity: new THREE.Vector3(
                    (Math.random() - 0.5) * 0.05,
                    (Math.random() - 0.5) * 0.05,
                    (Math.random() - 0.5) * 0.05
                )
            };
            this.scene.add(mesh);
            this.objects.push(mesh);
        }
    }

    createRose() {
        this.clearScene();
        this.roseGroup = new THREE.Group();

        // Procedural Rose Generation
        // Using parametric-like approach with spheres
        const petalMaterial = new THREE.MeshStandardMaterial({
            color: 0xdc143c,
            roughness: 0.3,
            metalness: 0.1,
            side: THREE.DoubleSide
        });

        const layers = 5;
        for (let i = 0; i < layers; i++) {
            const count = 4 + i * 2;
            const radius = 0.5 + i * 0.3;
            for (let j = 0; j < count; j++) {
                const angle = (j / count) * Math.PI * 2 + (i * 0.5); // Offset layers

                // Petal geometry - flattened sphere
                const geom = new THREE.SphereGeometry(radius * 0.5, 32, 32, 0, Math.PI, 0, Math.PI);
                const petal = new THREE.Mesh(geom, petalMaterial);

                // Shape it
                petal.scale.set(1, 1, 0.3); // Flatten Z

                // Position and rotate
                const pivot = new THREE.Object3D();
                pivot.add(petal);
                petal.position.y = radius * 0.5;
                petal.rotation.x = 0.2 + (i * 0.2); // Open up more on outer layers

                pivot.rotation.y = angle;
                pivot.rotation.x = Math.PI * 0.1; // Tilt out

                this.roseGroup.add(pivot);

                // We'll animate the pivot.rotation.x to "bloom"
                pivot.userData = {
                    initialX: Math.PI * 0.5, // Start closed (pointing up/in)
                    targetX: Math.PI * 0.1 + (i * 0.15), // End open
                    randomOffset: Math.random()
                };

                // Set initial closed state
                pivot.rotation.x = pivot.userData.initialX;
            }
        }

        // Stem
        const stemGeom = new THREE.CylinderGeometry(0.1, 0.1, 5, 16);
        const stemMat = new THREE.MeshStandardMaterial({ color: 0x228b22 });
        const stem = new THREE.Mesh(stemGeom, stemMat);
        stem.position.y = -2.5;
        this.roseGroup.add(stem);

        this.scene.add(this.roseGroup);
        this.objects.push(this.roseGroup);

        // Add particles for magical effect around rose
        this.createStarField();
    }

    clearScene() {
        // Dispose geometries to free memory
        this.objects.forEach(obj => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) obj.material.dispose();
            this.scene.remove(obj);
        });
        this.objects = [];
        this.roseGroup = null;
    }

    // Called by Director
    transitionTo(sceneIndex) {
        // Scene switch logic
        switch (sceneIndex) {
            case 0:
                this.createStarField();
                break;
            case 1:
                this.createNebula();
                break;
            case 2:
                this.createEnergyOrbs();
                break;
            case 4: // Rose is scene 4 (index 3 or 4 depending on counting)
                // Let's assume scene index aligns with HTML IDs
                this.createRose();
                break;
            default:
                // Keep current or do nothing
                if (sceneIndex === 3) this.createNebula(); // Reuse nebula before rose
                else if (sceneIndex === 4) this.createRose();
                break;
        }
    }

    animate() {
        requestAnimationFrame(this.animate.bind(this));

        const delta = this.clock.getDelta();
        const time = this.clock.getElapsedTime();

        // Animate Objects
        this.objects.forEach(obj => {
            // Stars rotation
            if (obj === this.particleSystem) {
                obj.rotation.y = time * 0.05;
            }
            // Nebula planes
            if (obj.userData.rotationSpeed) {
                obj.rotation.z += obj.userData.rotationSpeed;
            }
            // Orbs
            if (obj.userData.velocity) {
                obj.position.add(obj.userData.velocity);
                obj.rotation.x += 0.01;
                obj.rotation.y += 0.01;
                // Bounce
                if (Math.abs(obj.position.x) > 10) obj.userData.velocity.x *= -1;
                if (Math.abs(obj.position.y) > 10) obj.userData.velocity.y *= -1;
                if (Math.abs(obj.position.z) > 5) obj.userData.velocity.z *= -1;
            }
            // Rose Bloom
            if (obj === this.roseGroup) {
                obj.rotation.y = Math.sin(time * 0.5) * 0.2; // Gentle swaying

                // Bloom animation
                obj.children.forEach(pivot => {
                    if (pivot.userData.targetX) {
                        // Lerp towards open
                        // We use a simple approach: continuously lerp
                        // In a real pro app we'd trigger this via timeline, but this works for auto-bloom
                        pivot.rotation.x = THREE.MathUtils.lerp(
                            pivot.rotation.x,
                            pivot.userData.targetX,
                            delta * 0.5 // Slow bloom
                        );
                    }
                });
            }
        });

        this.renderer.render(this.scene, this.camera);
    }

    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}

export default new Visualizer();
