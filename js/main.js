import Audio from './audio.js';
import Visualizer from './visualizer.js';

// Director Logic
class Director {
    constructor() {
        this.currentScene = 0;
        this.totalScenes = 5; // 0 to 4
        this.isAnimating = false;

        this.init();
    }

    init() {
        // Initialize systems
        Visualizer.init();

        // Event Listeners
        document.addEventListener('click', () => this.handleInteraction());
        document.addEventListener('keydown', (e) => {
            if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                this.nextScene();
            }
        });

        // Touch/Swipe Logic
        let touchStartY = 0;
        document.addEventListener('touchstart', e => touchStartY = e.changedTouches[0].clientY);
        document.addEventListener('touchend', e => {
            const diff = touchStartY - e.changedTouches[0].clientY;
            if (diff > 50) this.nextScene(); // Swipe Up
        });

        // Initial Animations
        this.animateTextIn(0);
    }

    handleInteraction() {
        // Start audio on first click
        if (!Audio.isStarted) {
            Audio.init();
        }
        this.nextScene();
    }

    nextScene() {
        if (this.isAnimating || this.currentScene >= this.totalScenes - 1) return;

        this.isAnimating = true;
        const prevScene = this.currentScene;
        this.currentScene++;

        // 1. Audio Transition
        Audio.transitionTo(this.currentScene);
        Audio.playNextChord(); // Trigger a chord change on step

        // 2. Visualizer Transition
        Visualizer.transitionTo(this.currentScene);

        // 3. UI Transition (GSAP)
        this.transitionUI(prevScene, this.currentScene);

        // Update Progress Bar
        const progress = (this.currentScene / (this.totalScenes - 1)) * 100;
        gsap.to('.progress-fill', { width: `${progress}%`, duration: 1 });
    }

    transitionUI(fromIndex, toIndex) {
        const fromEl = document.getElementById(`scene-${fromIndex}`);
        const toEl = document.getElementById(`scene-${toIndex}`);

        // Timeline for smooth transition
        const tl = gsap.timeline({
            onComplete: () => {
                this.isAnimating = false;
                fromEl.classList.remove('active'); // Cleanup for safety
            }
        });

        // Fade Out Old
        tl.to(fromEl.querySelectorAll('.content > *'), {
            y: -20,
            opacity: 0,
            duration: 0.5,
            stagger: 0.1,
            ease: 'power2.in'
        })
            .to(fromEl, { opacity: 0, duration: 0.5 }, "-=0.2")

            // Set New Active
            .call(() => {
                fromEl.classList.remove('active');
                toEl.classList.add('active');
            })

            // Fade In New
            .fromTo(toEl, { opacity: 0 }, { opacity: 1, duration: 0.5 })
            .fromTo(toEl.querySelectorAll('.content > *'),
                { y: 30, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.8, stagger: 0.2, ease: 'power2.out' },
                "-=0.3"
            );
    }

    animateTextIn(index) {
        const el = document.getElementById(`scene-${index}`);
        gsap.fromTo(el.querySelectorAll('.fade-in'),
            { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 1, stagger: 0.3, delay: 0.5 }
        );
    }
}

// Start
new Director();
