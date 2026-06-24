// Global Variables
let selectedTile = null;
let isSolved = false;
let canvas, ctx;
let particles = [];
let animationFrameId;
let musicStarted = false;

// DOM Elements
const welcomeOverlay = document.getElementById('welcome-overlay');
const unlockBtn = document.getElementById('unlock-btn');
const surpriseMusic = document.getElementById('surprise-music');
const puzzleTitle = document.getElementById('puzzle-title');
const puzzleBoard = document.getElementById('puzzle-board');
const puzzleStatus = document.getElementById('puzzle-status');

// Configuration
const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&q=80&w=800';
const NORMAL_VOLUME = 0.15;
const VICTORY_VOLUME = 0.6;

// Tile representation: IDs 1 to 9
let tilesOrder = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/* 1. Welcome Screen / Audio unlock */
unlockBtn.addEventListener('click', () => {
    // Hide overlay
    welcomeOverlay.style.opacity = '0';
    setTimeout(() => {
        welcomeOverlay.style.visibility = 'hidden';
    }, 1000);

    // Play music softly while solving
    surpriseMusic.volume = NORMAL_VOLUME;
    surpriseMusic.play().then(() => {
        musicStarted = true;
    }).catch(err => {
        console.log("Audio autoplay blocked. Will play upon interaction:", err);
    });

    // Initialize puzzle board
    initPuzzle();
});

/* 2. Dev Mode Cheat (Double-click title to auto-solve) */
puzzleTitle.addEventListener('dblclick', () => {
    if (isSolved) return;
    console.log("Dev Mode: Solving puzzle...");
    
    // Sort tiles back to correct order
    tilesOrder = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    renderBoard();
    checkSolvedState();
});

/* 3. Puzzle Initialization */
function initPuzzle() {
    // Shuffle the tiles order
    shuffleTiles();
    // Render the shuffled tiles onto the board
    renderBoard();
}

function shuffleTiles() {
    // Fisher-Yates Shuffle
    for (let i = tilesOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tilesOrder[i], tilesOrder[j]] = [tilesOrder[j], tilesOrder[i]];
    }

    // Edge case: In the extremely rare event that it shuffles into the correct order, shuffle again
    if (isCorrectOrder()) {
        shuffleTiles();
    }
}

function isCorrectOrder() {
    for (let i = 0; i < tilesOrder.length; i++) {
        if (tilesOrder[i] !== i + 1) return false;
    }
    return true;
}

/* 4. Render Board HTML */
function renderBoard() {
    puzzleBoard.innerHTML = '';
    
    tilesOrder.forEach((tileId, index) => {
        // Calculate row and col for background image slice
        const row = Math.floor((tileId - 1) / 3);
        const col = (tileId - 1) % 3;
        const posX = col * 50; // 0%, 50%, 100%
        const posY = row * 50; // 0%, 50%, 100%

        const tileEl = document.createElement('div');
        tileEl.classList.add('tile');
        tileEl.setAttribute('data-id', tileId);
        tileEl.setAttribute('data-index', index);

        // Highlight if in correct spot
        if (tileId === index + 1) {
            tileEl.classList.add('correct-spot');
        }

        tileEl.innerHTML = `
            <div class="tile-inner">
                <div class="tile-back">${tileId}</div>
                <div class="tile-front" style="background-image: url('../images/surprise.jpg'), url('${FALLBACK_IMAGE}'); background-position: ${posX}% ${posY}%;"></div>
            </div>
        `;

        tileEl.addEventListener('click', () => onTileClick(tileEl));
        puzzleBoard.appendChild(tileEl);
    });
}

/* 5. Click and Swap Tile Logic */
function onTileClick(tileEl) {
    if (isSolved) return;

    // Start music if blocked initially
    if (!musicStarted) {
        surpriseMusic.play().catch(() => {});
        musicStarted = true;
    }

    if (selectedTile === null) {
        // Select the tile
        selectedTile = tileEl;
        selectedTile.classList.add('selected');
    } else {
        // Second tile clicked - perform swap
        const index1 = parseInt(selectedTile.getAttribute('data-index'));
        const index2 = parseInt(tileEl.getAttribute('data-index'));

        if (index1 === index2) {
            // Clicked same tile - deselect
            selectedTile.classList.remove('selected');
            selectedTile = null;
            return;
        }

        // Swap in array
        const temp = tilesOrder[index1];
        tilesOrder[index1] = tilesOrder[index2];
        tilesOrder[index2] = temp;

        // Deselect
        selectedTile.classList.remove('selected');
        selectedTile = null;

        // Re-render and check win state
        renderBoard();
        checkSolvedState();
    }
}

/* 6. Verify Win State */
function checkSolvedState() {
    if (isCorrectOrder()) {
        isSolved = true;
        
        // 1. Flip all tiles to show the image front faces
        const tiles = document.querySelectorAll('.tile');
        tiles.forEach(tile => {
            tile.classList.add('flipped');
            tile.classList.remove('correct-spot');
        });

        // 2. Add glow to board
        puzzleBoard.classList.add('solved-board');

        // 3. Update status text
        puzzleStatus.textContent = "Happy Birthday, My Queen! You did it! 💖";
        puzzleStatus.classList.add('success');

        // 4. Boost background music volume
        surpriseMusic.volume = VICTORY_VOLUME;

        // 5. Start confetti/heart canvas
        initCanvas();
    }
}

/* 7. Confetti and Hearts Particle Canvas */
function initCanvas() {
    canvas = document.getElementById('puzzle-canvas');
    ctx = canvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Seed particles
    for (let i = 0; i < 70; i++) {
        particles.push(new Confetti());
    }
    for (let i = 0; i < 40; i++) {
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

    particles.forEach(p => {
        p.update();
        p.draw();
    });

    animationFrameId = requestAnimationFrame(animate);
}

// Particle Classes
class Confetti {
    constructor() {
        this.reset();
        this.y = Math.random() * -canvas.height;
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
