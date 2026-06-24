// Global Variables
let countdownInterval;
let slideshowInterval;
let canvas, ctx;
let particles = [];
let animationFrameId;
let musicStarted = false;

// Config
const TARGET_DATE = new Date(2026, 5, 25, 0, 0, 0); // June 25, 2026 00:00:00 (Month is 0-indexed: 5 = June)
const SLIDESHOW_SPEED = 5000; // 5 seconds per slide
const AUDIO_VOLUME = 0.5;

// DOM Elements
const welcomeScreen = document.getElementById('welcome-screen');
const startBtn = document.getElementById('start-btn');
const bgMusic = document.getElementById('bg-music');
const countdownSection = document.getElementById('countdown-section');
const celebrationSection = document.getElementById('celebration-section');
const countdownTitle = document.getElementById('countdown-title');

// Timer Elements
const daysEl = document.getElementById('days');
const hoursEl = document.getElementById('hours');
const minutesEl = document.getElementById('minutes');
const secondsEl = document.getElementById('seconds');

// Slideshow Elements
const slides = document.querySelectorAll('.slide');
const dots = document.querySelectorAll('.dot');
const slideshowContainer = document.getElementById('slideshow-container');
const videoContainer = document.getElementById('video-container');
const birthdayVideo = document.getElementById('birthday-video');

/* 1. Welcome Screen Initialization */
startBtn.addEventListener('click', () => {
    // Hide overlay
    welcomeScreen.style.opacity = '0';
    setTimeout(() => {
        welcomeScreen.style.visibility = 'hidden';
    }, 1000);

    // Initialize Audio (priming it for autoplay at midnight)
    bgMusic.volume = AUDIO_VOLUME;
    bgMusic.play().then(() => {
        musicStarted = true;
        // Pause immediately - we just primed it. It will play at midnight.
        // If it's already past midnight when they click start, keep it playing.
        const now = new Date().getTime();
        const timeRemaining = TARGET_DATE.getTime() - now;
        if (timeRemaining > 0) {
            bgMusic.pause();
            bgMusic.currentTime = 0;
            musicStarted = false;
        }
    }).catch(err => {
        console.log("Audio play blocked initially, will retry on click or at midnight:", err);
    });

    // Start Countdown
    initCountdown();
});

/* 2. Dev Test Bypass (Double click title to test transition) */
let devTargetTime = null;
countdownTitle.addEventListener('dblclick', () => {
    console.log("Dev Mode Triggered: Setting countdown to 5 seconds.");
    devTargetTime = new Date().getTime() + 5000;
    // Update immediately
    updateCountdown();
});

/* 3. Countdown logic */
function initCountdown() {
    updateCountdown(); // Run immediately
    countdownInterval = setInterval(updateCountdown, 1000);
}

function updateCountdown() {
    const now = new Date().getTime();
    const target = devTargetTime || TARGET_DATE.getTime();
    const timeRemaining = target - now;

    if (timeRemaining <= 0) {
        clearInterval(countdownInterval);
        triggerMidnightCelebration();
        return;
    }

    // Time calculations
    const days = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000);

    // Display updates
    daysEl.textContent = String(days).padStart(2, '0');
    hoursEl.textContent = String(hours).padStart(2, '0');
    minutesEl.textContent = String(minutes).padStart(2, '0');
    secondsEl.textContent = String(seconds).padStart(2, '0');
}

/* 4. Midnight Birthday Celebration Trigger */
function triggerMidnightCelebration() {
    // 1. Play Background Music
    if (!musicStarted) {
        bgMusic.play().catch(err => console.log("Failed to play audio at midnight:", err));
        musicStarted = true;
    }

    // 2. Hide countdown, show celebration panel
    countdownSection.classList.remove('active');
    celebrationSection.classList.add('active');

    // 3. Start particle canvas (confetti and floating hearts)
    initCanvas();

    // 4. Start slideshow
    initSlideshow();
}

/* 5. Slideshow Management */
let currentSlideIndex = 0;
let loopCount = 0;

function initSlideshow() {
    slideshowInterval = setInterval(nextSlide, SLIDESHOW_SPEED);
}

function showSlide(index) {
    slides.forEach(slide => slide.classList.remove('active'));
    dots.forEach(dot => dot.classList.remove('active'));

    slides[index].classList.add('active');
    dots[index].classList.add('active');
    currentSlideIndex = index;
}

function nextSlide() {
    let nextIndex = currentSlideIndex + 1;
    if (nextIndex >= slides.length) {
        nextIndex = 0;
        loopCount++;
        // After completing one full loop, display the video container
        if (loopCount >= 1) {
            revealVideoSection();
        }
    }
    showSlide(nextIndex);
}

// Add click listeners to slideshow navigation dots
dots.forEach((dot, index) => {
    dot.addEventListener('click', () => {
        clearInterval(slideshowInterval);
        showSlide(index);
        slideshowInterval = setInterval(nextSlide, SLIDESHOW_SPEED);
    });
});

/* 6. Video Section Reveal & Audio Adjustment */
function revealVideoSection() {
    if (videoContainer.classList.contains('hide-initially')) {
        videoContainer.classList.remove('hide-initially');
        videoContainer.scrollIntoView({ behavior: 'smooth' });
    }
}

// Lower music volume when video is playing so they can hear it
birthdayVideo.addEventListener('play', () => {
    // Fade music volume down
    fadeMusic(AUDIO_VOLUME, 0.05, 1000);
});

birthdayVideo.addEventListener('pause', () => {
    // Fade music volume back up
    fadeMusic(0.05, AUDIO_VOLUME, 1000);
});

birthdayVideo.addEventListener('ended', () => {
    // Fade music volume back up
    fadeMusic(0.05, AUDIO_VOLUME, 1000);
});

function fadeMusic(fromVol, toVol, duration) {
    const steps = 20;
    const intervalTime = duration / steps;
    const volumeStep = (toVol - fromVol) / steps;
    let currentStep = 0;

    const fadeInterval = setInterval(() => {
        currentStep++;
        bgMusic.volume = Math.max(0, Math.min(1, fromVol + (volumeStep * currentStep)));
        if (currentStep >= steps) {
            clearInterval(fadeInterval);
            bgMusic.volume = toVol;
        }
    }, intervalTime);
}

/* 7. Confetti and Hearts Particle Canvas */
function initCanvas() {
    canvas = document.getElementById('celebration-canvas');
    ctx = canvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Seed particles
    // Confetti
    for (let i = 0; i < 75; i++) {
        particles.push(new Confetti());
    }
    // Hearts
    for (let i = 0; i < 35; i++) {
        particles.push(new Heart());
    }

    animate();
}

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach((p, idx) => {
        p.update();
        p.draw();
    });

    animationFrameId = requestAnimationFrame(animate);
}

// Particle Class Definitions
class Confetti {
    constructor() {
        this.reset();
        this.y = Math.random() * -canvas.height; // Spread start height
    }

    reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * -100 - 10;
        this.size = Math.random() * 8 + 5;
        this.speedX = Math.random() * 2 - 1;
        this.speedY = Math.random() * 3 + 2;
        this.rotation = Math.random() * 360;
        this.rotationSpeed = Math.random() * 4 - 2;
        this.color = `hsl(${Math.random() * 360}, 100%, 70%)`;
    }

    update() {
        this.y += this.speedY;
        this.x += this.speedX + Math.sin(this.y / 30) * 0.5;
        this.rotation += this.rotationSpeed;

        if (this.y > canvas.height) {
            this.reset();
        }
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate((this.rotation * Math.PI) / 180);
        ctx.fillStyle = this.color;
        // Draw rectangle confetti
        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
        ctx.restore();
    }
}

class Heart {
    constructor() {
        this.reset();
        this.y = canvas.height + Math.random() * canvas.height;
    }

    reset() {
        this.x = Math.random() * canvas.width;
        this.y = canvas.height + Math.random() * 100;
        this.size = Math.random() * 12 + 8;
        this.speedY = Math.random() * 1.5 + 0.8;
        this.opacity = Math.random() * 0.5 + 0.4;
        this.wiggle = Math.random() * 2 * Math.PI;
        this.wiggleSpeed = Math.random() * 0.02 + 0.01;
        this.color = `rgba(${255}, ${Math.floor(Math.random() * 100 + 100)}, ${Math.floor(Math.random() * 80 + 120)}, ${this.opacity})`;
    }

    update() {
        this.y -= this.speedY;
        this.wiggle += this.wiggleSpeed;
        this.x += Math.sin(this.wiggle) * 0.4;

        if (this.y < -50) {
            this.reset();
        }
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.fillStyle = this.color;
        ctx.beginPath();
        // Drawing heart shape using Bezier curves
        const d = this.size;
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(-d / 2, -d / 2, -d, -d / 6, -d, d / 3);
        ctx.bezierCurveTo(-d, d, -d/4, d * 1.4, 0, d * 1.8);
        ctx.bezierCurveTo(d/4, d * 1.4, d, d, d, d / 3);
        ctx.bezierCurveTo(d, -d / 6, d / 2, -d / 2, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
}
