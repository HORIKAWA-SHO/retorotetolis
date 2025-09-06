class DisneyTetris {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById('next-canvas');
        this.nextCtx = this.nextCanvas.getContext('2d');
        
        this.BOARD_WIDTH = 10;
        this.BOARD_HEIGHT = 20;
        this.BLOCK_SIZE = 30;
        
        this.board = [];
        this.currentPiece = null;
        this.nextPiece = null;
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameRunning = false;
        this.gamePaused = false;
        this.dropTime = 0;
        this.dropInterval = 1000;
        
        this.currentCharacter = 'mickey';
        this.magicEffects = [];
        
        // Disney character-shaped Tetris pieces - match sidebar characters
        this.pieces = {
            // Mickey Mouse head shape
            mickey: {
                shape: [
                    [1, 0, 1],
                    [1, 1, 1]
                ],
                color: '#000000',
                character: 'mickey',
                svg: `<svg viewBox="0 0 30 30"><circle cx="8" cy="8" r="6" fill="#000"/><circle cx="22" cy="8" r="6" fill="#000"/><circle cx="15" cy="18" r="10" fill="#000"/></svg>`
            },
            // Minnie Mouse with bow
            minnie: {
                shape: [
                    [1, 1, 1, 1],
                    [0, 1, 1, 0]
                ],
                color: '#ff69b4',
                character: 'minnie',
                svg: `<svg viewBox="0 0 30 30"><circle cx="8" cy="8" r="6" fill="#000"/><circle cx="22" cy="8" r="6" fill="#000"/><circle cx="15" cy="18" r="10" fill="#000"/><path d="M18 5 L25 2 L28 8 L21 11 Z" fill="#ff69b4"/></svg>`
            },
            // Donald Duck shape
            donald: {
                shape: [
                    [0, 1, 0],
                    [1, 1, 1],
                    [0, 1, 0]
                ],
                color: '#4169e1',
                character: 'donald',
                svg: `<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="12" fill="#fff"/><ellipse cx="15" cy="12" rx="4" ry="6" fill="#ffa500"/><circle cx="12" cy="13" r="1" fill="#000"/><circle cx="18" cy="13" r="1" fill="#000"/></svg>`
            },
            // Goofy shape
            goofy: {
                shape: [
                    [1, 1, 0],
                    [0, 1, 1]
                ],
                color: '#d2691e',
                character: 'goofy',
                svg: `<svg viewBox="0 0 30 30"><ellipse cx="15" cy="15" rx="8" ry="10" fill="#d2691e"/><ellipse cx="12" cy="10" rx="3" ry="6" fill="#000"/><ellipse cx="18" cy="10" rx="3" ry="6" fill="#000"/></svg>`
            },
            // Elsa snowflake shape
            elsa: {
                shape: [
                    [0, 1, 0],
                    [1, 1, 1],
                    [0, 1, 0]
                ],
                color: '#87ceeb',
                character: 'elsa',
                svg: `<svg viewBox="0 0 30 30"><path d="M15 5 L15 25 M5 15 L25 15 M9 9 L21 21 M21 9 L9 21" stroke="#87ceeb" stroke-width="2"/><circle cx="15" cy="15" r="3" fill="#87ceeb"/></svg>`
            },
            // Ariel shell shape
            ariel: {
                shape: [
                    [1, 1, 1],
                    [1, 1, 1]
                ],
                color: '#ff6347',
                character: 'ariel',
                svg: `<svg viewBox="0 0 30 30"><path d="M5 20 Q15 5 25 20 Q15 25 5 20" fill="#ff6347"/><path d="M8 15 L22 15 M10 18 L20 18" stroke="#fff" stroke-width="1"/></svg>`
            }
        };
        
        this.init();
    }
    
    init() {
        this.initBoard();
        this.bindEvents();
        this.showStartScreen();
        this.generateNextPiece();
    }
    
    initBoard() {
        this.board = Array(this.BOARD_HEIGHT).fill().map(() => Array(this.BOARD_WIDTH).fill(0));
    }
    
    bindEvents() {
        document.getElementById('start-button').addEventListener('click', () => this.startGame());
        document.getElementById('restart-button').addEventListener('click', () => this.restartGame());
        
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        
        // Character selection
        document.querySelectorAll('.character').forEach(char => {
            char.addEventListener('click', (e) => {
                const character = e.target.closest('.character').dataset.character;
                this.selectCharacter(character);
            });
        });
    }
    
    selectCharacter(character) {
        document.querySelectorAll('.character').forEach(c => c.classList.remove('active'));
        document.querySelector(`[data-character="${character}"]`).classList.add('active');
        this.currentCharacter = character;
        this.createSparkleEffect();
    }
    
    handleKeyPress(e) {
        if (!this.gameRunning || this.gamePaused) {
            if (e.key === 'p' || e.key === 'P') {
                this.togglePause();
            }
            return;
        }
        
        switch(e.key) {
            case 'ArrowLeft':
                this.movePiece(-1, 0);
                break;
            case 'ArrowRight':
                this.movePiece(1, 0);
                break;
            case 'ArrowDown':
                this.movePiece(0, 1);
                break;
            case 'ArrowUp':
                this.rotatePiece();
                break;
            case ' ':
                this.hardDrop();
                break;
            case 'p':
            case 'P':
                this.togglePause();
                break;
        }
    }
    
    startGame() {
        this.gameRunning = true;
        this.gamePaused = false;
        this.hideAllScreens();
        this.spawnPiece();
        this.gameLoop();
        this.playBackgroundMusic();
    }
    
    restartGame() {
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.dropInterval = 1000;
        this.initBoard();
        this.updateDisplay();
        this.startGame();
    }
    
    togglePause() {
        if (!this.gameRunning) return;
        
        this.gamePaused = !this.gamePaused;
        if (this.gamePaused) {
            this.showPauseScreen();
        } else {
            this.hideAllScreens();
            this.gameLoop();
        }
    }
    
    generateNextPiece() {
        const pieceTypes = Object.keys(this.pieces);
        const randomType = pieceTypes[Math.floor(Math.random() * pieceTypes.length)];
        this.nextPiece = {
            type: randomType,
            shape: this.pieces[randomType].shape,
            color: this.pieces[randomType].color,
            character: this.pieces[randomType].character,
            svg: this.pieces[randomType].svg,
            x: 0,
            y: 0
        };
        this.drawNextPiece();
    }
    
    spawnPiece() {
        if (this.nextPiece) {
            this.currentPiece = {
                ...this.nextPiece,
                x: Math.floor(this.BOARD_WIDTH / 2) - Math.floor(this.nextPiece.shape[0].length / 2),
                y: 0
            };
            this.generateNextPiece();
            
            if (this.checkCollision(this.currentPiece, 0, 0)) {
                this.gameOver();
            }
        }
    }
    
    movePiece(dx, dy) {
        if (this.checkCollision(this.currentPiece, dx, dy)) {
            if (dy > 0) {
                this.placePiece();
            }
            return false;
        }
        
        this.currentPiece.x += dx;
        this.currentPiece.y += dy;
        return true;
    }
    
    rotatePiece() {
        const rotated = this.rotateMatrix(this.currentPiece.shape);
        const originalShape = this.currentPiece.shape;
        this.currentPiece.shape = rotated;
        
        if (this.checkCollision(this.currentPiece, 0, 0)) {
            this.currentPiece.shape = originalShape;
        } else {
            this.createSparkleEffect();
        }
    }
    
    rotateMatrix(matrix) {
        const rows = matrix.length;
        const cols = matrix[0].length;
        const rotated = Array(cols).fill().map(() => Array(rows).fill(0));
        
        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < cols; j++) {
                rotated[j][rows - 1 - i] = matrix[i][j];
            }
        }
        
        return rotated;
    }
    
    hardDrop() {
        while (this.movePiece(0, 1)) {
            this.score += 2;
        }
        this.createSparkleEffect();
    }
    
    checkCollision(piece, dx, dy) {
        const newX = piece.x + dx;
        const newY = piece.y + dy;
        
        for (let y = 0; y < piece.shape.length; y++) {
            for (let x = 0; x < piece.shape[y].length; x++) {
                if (piece.shape[y][x]) {
                    const boardX = newX + x;
                    const boardY = newY + y;
                    
                    if (boardX < 0 || boardX >= this.BOARD_WIDTH || 
                        boardY >= this.BOARD_HEIGHT || 
                        (boardY >= 0 && this.board[boardY][boardX])) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
    
    placePiece() {
        for (let y = 0; y < this.currentPiece.shape.length; y++) {
            for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                if (this.currentPiece.shape[y][x]) {
                    const boardX = this.currentPiece.x + x;
                    const boardY = this.currentPiece.y + y;
                    
                    if (boardY >= 0) {
                        this.board[boardY][boardX] = {
                            color: this.currentPiece.color,
                            character: {
                                character: this.currentPiece.character,
                                svg: this.currentPiece.svg,
                                color: this.currentPiece.color
                            }
                        };
                    }
                }
            }
        }
        
        this.clearLines();
        this.spawnPiece();
    }
    
    clearLines() {
        let linesCleared = 0;
        const clearedRows = [];
        
        for (let y = this.BOARD_HEIGHT - 1; y >= 0; y--) {
            if (this.board[y].every(cell => cell !== 0)) {
                clearedRows.push(y);
                this.board.splice(y, 1);
                this.board.unshift(Array(this.BOARD_WIDTH).fill(0));
                linesCleared++;
                y++; // Check the same row again
            }
        }
        
        if (linesCleared > 0) {
            this.lines += linesCleared;
            this.score += this.calculateScore(linesCleared);
            this.level = Math.floor(this.lines / 10) + 1;
            this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 100);
            
            this.createLineClearEffect(clearedRows);
            this.playLineClearSound();
            this.updateDisplay();
        }
    }
    
    calculateScore(lines) {
        const baseScore = [0, 100, 300, 500, 800];
        return baseScore[lines] * this.level;
    }
    
    gameLoop() {
        if (!this.gameRunning || this.gamePaused) return;
        
        const now = Date.now();
        if (now - this.dropTime > this.dropInterval) {
            this.movePiece(0, 1);
            this.dropTime = now;
        }
        
        this.draw();
        this.updateMagicEffects();
        requestAnimationFrame(() => this.gameLoop());
    }
    
    draw() {
        // Clear canvas with dark neon background
        this.ctx.fillStyle = '#0f0f23';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw board
        for (let y = 0; y < this.BOARD_HEIGHT; y++) {
            for (let x = 0; x < this.BOARD_WIDTH; x++) {
                if (this.board[y][x]) {
                    this.drawBlock(x, y, this.board[y][x].color, this.board[y][x].character);
                }
            }
        }
        
        // Draw current piece
        if (this.currentPiece) {
            for (let y = 0; y < this.currentPiece.shape.length; y++) {
                for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                    if (this.currentPiece.shape[y][x]) {
                        this.drawBlock(
                            this.currentPiece.x + x,
                            this.currentPiece.y + y,
                            this.currentPiece.color,
                            {
                                character: this.currentPiece.character,
                                svg: this.currentPiece.svg,
                                color: this.currentPiece.color
                            }
                        );
                    }
                }
            }
        }
        
        // Draw grid
        this.drawGrid();
    }
    
    drawBlock(x, y, color, character) {
        const pixelX = x * this.BLOCK_SIZE;
        const pixelY = y * this.BLOCK_SIZE;
        
        // Draw Disney character shape
        if (typeof character === 'object' && character.svg) {
            this.drawDisneyCharacter(pixelX, pixelY, character);
        } else {
            // Fallback to gradient block
            const gradient = this.ctx.createLinearGradient(pixelX, pixelY, pixelX + this.BLOCK_SIZE, pixelY + this.BLOCK_SIZE);
            gradient.addColorStop(0, color);
            gradient.addColorStop(1, this.darkenColor(color, 0.3));
            
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(pixelX, pixelY, this.BLOCK_SIZE, this.BLOCK_SIZE);
            
            // Draw border
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(pixelX, pixelY, this.BLOCK_SIZE, this.BLOCK_SIZE);
            
            // Draw character name
            this.ctx.font = '10px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillStyle = 'white';
            this.ctx.fillText(
                character,
                pixelX + this.BLOCK_SIZE / 2,
                pixelY + this.BLOCK_SIZE / 2
            );
        }
    }
    
    drawDisneyCharacter(x, y, characterData) {
        // Draw background with character color
        const gradient = this.ctx.createRadialGradient(
            x + this.BLOCK_SIZE/2, y + this.BLOCK_SIZE/2, 0,
            x + this.BLOCK_SIZE/2, y + this.BLOCK_SIZE/2, this.BLOCK_SIZE/2
        );
        gradient.addColorStop(0, characterData.color);
        gradient.addColorStop(1, this.darkenColor(characterData.color, 0.4));
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(x, y, this.BLOCK_SIZE, this.BLOCK_SIZE);
        
        // Draw character-specific image using Canvas drawing
        this.ctx.save();
        this.drawCharacterImage(x, y, characterData.character);
        this.ctx.restore();
        
        // Draw border
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x, y, this.BLOCK_SIZE, this.BLOCK_SIZE);
    }
    
    drawCharacterImage(x, y, character) {
        const centerX = x + this.BLOCK_SIZE / 2;
        const centerY = y + this.BLOCK_SIZE / 2;
        const size = this.BLOCK_SIZE * 0.9;
        
        this.ctx.save();
        
        switch(character) {
            case 'mickey':
                // Mickey Mouse - Tsum Tsum style (round and cute)
                // Main body (larger, rounder)
                const gradient1 = this.ctx.createRadialGradient(centerX, centerY - size * 0.1, 0, centerX, centerY, size * 0.4);
                gradient1.addColorStop(0, '#333');
                gradient1.addColorStop(1, '#000');
                this.ctx.fillStyle = gradient1;
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY, size * 0.35, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Left ear
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.25, centerY - size * 0.25, size * 0.18, 0, 2 * Math.PI);
                this.ctx.fill();
                // Right ear
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.25, centerY - size * 0.25, size * 0.18, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eyes (larger, more expressive)
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.12, centerY - size * 0.08, size * 0.06, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.12, centerY - size * 0.08, size * 0.06, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eye pupils
                this.ctx.fillStyle = '#000';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.12, centerY - size * 0.08, size * 0.03, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.12, centerY - size * 0.08, size * 0.03, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eye highlights
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.10, centerY - size * 0.10, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.14, centerY - size * 0.10, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Nose
                this.ctx.fillStyle = '#000';
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY + size * 0.02, size * 0.02, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Mouth (smile)
                this.ctx.strokeStyle = '#000';
                this.ctx.lineWidth = size * 0.02;
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY + size * 0.05, size * 0.08, 0.2, Math.PI - 0.2);
                this.ctx.stroke();
                break;
                
            case 'minnie':
                // Minnie Mouse - Tsum Tsum style (round and cute)
                // Main body (larger, rounder)
                const gradient2 = this.ctx.createRadialGradient(centerX, centerY - size * 0.1, 0, centerX, centerY, size * 0.4);
                gradient2.addColorStop(0, '#333');
                gradient2.addColorStop(1, '#000');
                this.ctx.fillStyle = gradient2;
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY, size * 0.35, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Left ear
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.25, centerY - size * 0.25, size * 0.18, 0, 2 * Math.PI);
                this.ctx.fill();
                // Right ear
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.25, centerY - size * 0.25, size * 0.18, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Large pink bow (Tsum Tsum style)
                const bowGradient = this.ctx.createRadialGradient(centerX, centerY - size * 0.3, 0, centerX, centerY - size * 0.3, size * 0.2);
                bowGradient.addColorStop(0, '#ff69b4');
                bowGradient.addColorStop(1, '#ff1493');
                this.ctx.fillStyle = bowGradient;
                
                // Main bow shape (larger and rounder)
                this.ctx.beginPath();
                this.ctx.ellipse(centerX - size * 0.08, centerY - size * 0.32, size * 0.12, size * 0.08, -0.3, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.ellipse(centerX + size * 0.08, centerY - size * 0.32, size * 0.12, size * 0.08, 0.3, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Bow center
                this.ctx.fillStyle = '#ff1493';
                this.ctx.beginPath();
                this.ctx.ellipse(centerX, centerY - size * 0.32, size * 0.04, size * 0.06, 0, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eyes (larger, more expressive)
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.12, centerY - size * 0.08, size * 0.06, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.12, centerY - size * 0.08, size * 0.06, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eye pupils
                this.ctx.fillStyle = '#000';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.12, centerY - size * 0.08, size * 0.03, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.12, centerY - size * 0.08, size * 0.03, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eye highlights
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.10, centerY - size * 0.10, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.14, centerY - size * 0.10, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eyelashes
                this.ctx.strokeStyle = '#000';
                this.ctx.lineWidth = size * 0.01;
                for (let i = 0; i < 3; i++) {
                    this.ctx.beginPath();
                    this.ctx.moveTo(centerX - size * 0.18 + i * size * 0.03, centerY - size * 0.15);
                    this.ctx.lineTo(centerX - size * 0.16 + i * size * 0.03, centerY - size * 0.18);
                    this.ctx.stroke();
                    
                    this.ctx.beginPath();
                    this.ctx.moveTo(centerX + size * 0.06 + i * size * 0.03, centerY - size * 0.15);
                    this.ctx.lineTo(centerX + size * 0.08 + i * size * 0.03, centerY - size * 0.18);
                    this.ctx.stroke();
                }
                
                // Nose
                this.ctx.fillStyle = '#000';
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY + size * 0.02, size * 0.02, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Mouth (smile)
                this.ctx.strokeStyle = '#000';
                this.ctx.lineWidth = size * 0.02;
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY + size * 0.05, size * 0.08, 0.2, Math.PI - 0.2);
                this.ctx.stroke();
                break;
                
            case 'donald':
                // Donald Duck - Tsum Tsum style (round and cute)
                // Main body (white with gradient)
                const gradient3 = this.ctx.createRadialGradient(centerX, centerY - size * 0.1, 0, centerX, centerY, size * 0.4);
                gradient3.addColorStop(0, '#fff');
                gradient3.addColorStop(1, '#f0f0f0');
                this.ctx.fillStyle = gradient3;
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY, size * 0.35, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Sailor hat (blue)
                const hatGradient = this.ctx.createRadialGradient(centerX, centerY - size * 0.3, 0, centerX, centerY - size * 0.3, size * 0.25);
                hatGradient.addColorStop(0, '#4169e1');
                hatGradient.addColorStop(1, '#000080');
                this.ctx.fillStyle = hatGradient;
                this.ctx.beginPath();
                this.ctx.ellipse(centerX, centerY - size * 0.3, size * 0.25, size * 0.12, 0, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Hat band (white)
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.ellipse(centerX, centerY - size * 0.25, size * 0.25, size * 0.03, 0, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Large beak (orange/yellow gradient)
                const beakGradient = this.ctx.createRadialGradient(centerX, centerY - size * 0.05, 0, centerX, centerY - size * 0.05, size * 0.15);
                beakGradient.addColorStop(0, '#ffd700');
                beakGradient.addColorStop(1, '#ffa500');
                this.ctx.fillStyle = beakGradient;
                this.ctx.beginPath();
                this.ctx.ellipse(centerX, centerY - size * 0.05, size * 0.12, size * 0.18, 0, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Beak line
                this.ctx.strokeStyle = '#ff8c00';
                this.ctx.lineWidth = size * 0.01;
                this.ctx.beginPath();
                this.ctx.moveTo(centerX - size * 0.12, centerY - size * 0.05);
                this.ctx.lineTo(centerX + size * 0.12, centerY - size * 0.05);
                this.ctx.stroke();
                
                // Eyes (larger, more expressive)
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.12, centerY - size * 0.15, size * 0.06, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.12, centerY - size * 0.15, size * 0.06, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eye pupils
                this.ctx.fillStyle = '#000';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.12, centerY - size * 0.15, size * 0.03, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.12, centerY - size * 0.15, size * 0.03, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eye highlights
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.10, centerY - size * 0.17, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.14, centerY - size * 0.17, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Angry eyebrows
                this.ctx.strokeStyle = '#000';
                this.ctx.lineWidth = size * 0.02;
                this.ctx.beginPath();
                this.ctx.moveTo(centerX - size * 0.18, centerY - size * 0.22);
                this.ctx.lineTo(centerX - size * 0.06, centerY - size * 0.20);
                this.ctx.stroke();
                this.ctx.beginPath();
                this.ctx.moveTo(centerX + size * 0.06, centerY - size * 0.20);
                this.ctx.lineTo(centerX + size * 0.18, centerY - size * 0.22);
                this.ctx.stroke();
                break;
                
            case 'goofy':
                // Goofy - Tsum Tsum style (round and cute)
                // Main body (brown/tan gradient)
                const gradient4 = this.ctx.createRadialGradient(centerX, centerY - size * 0.1, 0, centerX, centerY, size * 0.4);
                gradient4.addColorStop(0, '#daa520');
                gradient4.addColorStop(1, '#d2691e');
                this.ctx.fillStyle = gradient4;
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY, size * 0.35, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Floppy ears (larger and more droopy)
                this.ctx.beginPath();
                this.ctx.ellipse(centerX - size * 0.2, centerY - size * 0.15, size * 0.12, size * 0.2, -0.3, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.ellipse(centerX + size * 0.2, centerY - size * 0.15, size * 0.12, size * 0.2, 0.3, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Hat (green with orange band)
                const hatGradient2 = this.ctx.createRadialGradient(centerX, centerY - size * 0.3, 0, centerX, centerY - size * 0.3, size * 0.2);
                hatGradient2.addColorStop(0, '#228b22');
                hatGradient2.addColorStop(1, '#006400');
                this.ctx.fillStyle = hatGradient2;
                this.ctx.beginPath();
                this.ctx.ellipse(centerX, centerY - size * 0.32, size * 0.2, size * 0.08, 0, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Hat band
                this.ctx.fillStyle = '#ff8c00';
                this.ctx.beginPath();
                this.ctx.ellipse(centerX, centerY - size * 0.28, size * 0.2, size * 0.02, 0, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eyes (larger, goofy expression)
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.1, centerY - size * 0.08, size * 0.06, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.14, centerY - size * 0.08, size * 0.06, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eye pupils (asymmetric for goofy look)
                this.ctx.fillStyle = '#000';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.08, centerY - size * 0.08, size * 0.03, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.16, centerY - size * 0.08, size * 0.03, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eye highlights
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.06, centerY - size * 0.10, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.18, centerY - size * 0.10, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Large snout/muzzle
                const snoutGradient = this.ctx.createRadialGradient(centerX, centerY + size * 0.08, 0, centerX, centerY + size * 0.08, size * 0.12);
                snoutGradient.addColorStop(0, '#daa520');
                snoutGradient.addColorStop(1, '#cd853f');
                this.ctx.fillStyle = snoutGradient;
                this.ctx.beginPath();
                this.ctx.ellipse(centerX, centerY + size * 0.08, size * 0.12, size * 0.08, 0, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Nose
                this.ctx.fillStyle = '#000';
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY + size * 0.05, size * 0.025, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Goofy smile
                this.ctx.strokeStyle = '#000';
                this.ctx.lineWidth = size * 0.02;
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY + size * 0.12, size * 0.08, 0.1, Math.PI - 0.1);
                this.ctx.stroke();
                
                // Teeth (two buck teeth)
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.rect(centerX - size * 0.02, centerY + size * 0.15, size * 0.015, size * 0.04);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.rect(centerX + size * 0.005, centerY + size * 0.15, size * 0.015, size * 0.04);
                this.ctx.fill();
                break;
                
            case 'elsa':
                // Elsa - Tsum Tsum style (round and cute)
                // Main body (pale skin gradient)
                const gradient5 = this.ctx.createRadialGradient(centerX, centerY - size * 0.1, 0, centerX, centerY, size * 0.4);
                gradient5.addColorStop(0, '#ffeaa7');
                gradient5.addColorStop(1, '#f0e68c');
                this.ctx.fillStyle = gradient5;
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY, size * 0.35, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Platinum blonde hair (large and flowing)
                const hairGradient = this.ctx.createRadialGradient(centerX, centerY - size * 0.25, 0, centerX, centerY - size * 0.25, size * 0.3);
                hairGradient.addColorStop(0, '#f8f8ff');
                hairGradient.addColorStop(1, '#e6e6fa');
                this.ctx.fillStyle = hairGradient;
                this.ctx.beginPath();
                this.ctx.ellipse(centerX, centerY - size * 0.25, size * 0.28, size * 0.2, 0, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Hair braid (side)
                this.ctx.beginPath();
                this.ctx.ellipse(centerX + size * 0.25, centerY - size * 0.1, size * 0.08, size * 0.25, 0.3, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Crown/tiara
                const crownGradient = this.ctx.createLinearGradient(centerX - size * 0.15, centerY - size * 0.35, centerX + size * 0.15, centerY - size * 0.35);
                crownGradient.addColorStop(0, '#87ceeb');
                crownGradient.addColorStop(0.5, '#00bfff');
                crownGradient.addColorStop(1, '#87ceeb');
                this.ctx.fillStyle = crownGradient;
                this.ctx.beginPath();
                this.ctx.moveTo(centerX - size * 0.12, centerY - size * 0.32);
                this.ctx.lineTo(centerX - size * 0.08, centerY - size * 0.38);
                this.ctx.lineTo(centerX - size * 0.04, centerY - size * 0.35);
                this.ctx.lineTo(centerX, centerY - size * 0.4);
                this.ctx.lineTo(centerX + size * 0.04, centerY - size * 0.35);
                this.ctx.lineTo(centerX + size * 0.08, centerY - size * 0.38);
                this.ctx.lineTo(centerX + size * 0.12, centerY - size * 0.32);
                this.ctx.closePath();
                this.ctx.fill();
                
                // Eyes (larger, ice blue)
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.12, centerY - size * 0.08, size * 0.06, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.12, centerY - size * 0.08, size * 0.06, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eye pupils (ice blue)
                this.ctx.fillStyle = '#00bfff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.12, centerY - size * 0.08, size * 0.03, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.12, centerY - size * 0.08, size * 0.03, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eye highlights
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.10, centerY - size * 0.10, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.14, centerY - size * 0.10, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eyebrows (elegant)
                this.ctx.strokeStyle = '#ddd';
                this.ctx.lineWidth = size * 0.01;
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.12, centerY - size * 0.15, size * 0.08, 0.3, 0.8);
                this.ctx.stroke();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.12, centerY - size * 0.15, size * 0.08, 0.3, 0.8);
                this.ctx.stroke();
                
                // Nose (small)
                this.ctx.fillStyle = '#f0e68c';
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY + size * 0.02, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Mouth (gentle smile)
                this.ctx.strokeStyle = '#ff69b4';
                this.ctx.lineWidth = size * 0.015;
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY + size * 0.08, size * 0.06, 0.3, Math.PI - 0.3);
                this.ctx.stroke();
                
                // Snowflake magic effects
                this.ctx.fillStyle = '#87ceeb';
                for (let i = 0; i < 6; i++) {
                    const angle = (i * Math.PI) / 3;
                    const sparkleX = centerX + Math.cos(angle) * size * 0.4;
                    const sparkleY = centerY + Math.sin(angle) * size * 0.4;
                    this.ctx.beginPath();
                    this.ctx.arc(sparkleX, sparkleY, size * 0.01, 0, 2 * Math.PI);
                    this.ctx.fill();
                }
                break;
                
            case 'ariel':
                // Ariel - Tsum Tsum style (round and cute)
                // Main body (peachy skin gradient)
                const gradient6 = this.ctx.createRadialGradient(centerX, centerY - size * 0.1, 0, centerX, centerY, size * 0.4);
                gradient6.addColorStop(0, '#ffdbcc');
                gradient6.addColorStop(1, '#fdbcb4');
                this.ctx.fillStyle = gradient6;
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY, size * 0.35, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Flowing red hair (voluminous)
                const hairGradient2 = this.ctx.createRadialGradient(centerX, centerY - size * 0.25, 0, centerX, centerY - size * 0.25, size * 0.35);
                hairGradient2.addColorStop(0, '#ff6347');
                hairGradient2.addColorStop(1, '#ff4500');
                this.ctx.fillStyle = hairGradient2;
                
                // Main hair volume
                this.ctx.beginPath();
                this.ctx.ellipse(centerX, centerY - size * 0.25, size * 0.32, size * 0.22, 0, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Hair curls (flowing)
                this.ctx.beginPath();
                this.ctx.ellipse(centerX - size * 0.25, centerY - size * 0.1, size * 0.12, size * 0.2, -0.5, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.ellipse(centerX + size * 0.25, centerY - size * 0.1, size * 0.12, size * 0.2, 0.5, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.ellipse(centerX + size * 0.15, centerY + size * 0.1, size * 0.08, size * 0.15, 0.8, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Seashell hair accessory
                const shellGradient = this.ctx.createRadialGradient(centerX - size * 0.15, centerY - size * 0.3, 0, centerX - size * 0.15, centerY - size * 0.3, size * 0.08);
                shellGradient.addColorStop(0, '#fff');
                shellGradient.addColorStop(1, '#f0f8ff');
                this.ctx.fillStyle = shellGradient;
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.15, centerY - size * 0.3, size * 0.04, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Shell ridges
                this.ctx.strokeStyle = '#e6e6fa';
                this.ctx.lineWidth = size * 0.005;
                for (let i = 0; i < 4; i++) {
                    this.ctx.beginPath();
                    this.ctx.arc(centerX - size * 0.15, centerY - size * 0.3, size * 0.02 + i * size * 0.008, 0, Math.PI);
                    this.ctx.stroke();
                }
                
                // Eyes (larger, ocean blue)
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.12, centerY - size * 0.08, size * 0.06, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.12, centerY - size * 0.08, size * 0.06, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eye pupils (ocean blue)
                this.ctx.fillStyle = '#00bfff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.12, centerY - size * 0.08, size * 0.03, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.12, centerY - size * 0.08, size * 0.03, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eye highlights
                this.ctx.fillStyle = '#fff';
                this.ctx.beginPath();
                this.ctx.arc(centerX - size * 0.10, centerY - size * 0.10, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                this.ctx.beginPath();
                this.ctx.arc(centerX + size * 0.14, centerY - size * 0.10, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Eyelashes (long and curved)
                this.ctx.strokeStyle = '#000';
                this.ctx.lineWidth = size * 0.008;
                for (let i = 0; i < 4; i++) {
                    this.ctx.beginPath();
                    this.ctx.moveTo(centerX - size * 0.18 + i * size * 0.03, centerY - size * 0.14);
                    this.ctx.quadraticCurveTo(centerX - size * 0.16 + i * size * 0.03, centerY - size * 0.18, centerX - size * 0.14 + i * size * 0.03, centerY - size * 0.16);
                    this.ctx.stroke();
                    
                    this.ctx.beginPath();
                    this.ctx.moveTo(centerX + size * 0.06 + i * size * 0.03, centerY - size * 0.14);
                    this.ctx.quadraticCurveTo(centerX + size * 0.08 + i * size * 0.03, centerY - size * 0.18, centerX + size * 0.10 + i * size * 0.03, centerY - size * 0.16);
                    this.ctx.stroke();
                }
                
                // Nose (small)
                this.ctx.fillStyle = '#fdbcb4';
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY + size * 0.02, size * 0.015, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Mouth (sweet smile)
                this.ctx.strokeStyle = '#ff69b4';
                this.ctx.lineWidth = size * 0.015;
                this.ctx.beginPath();
                this.ctx.arc(centerX, centerY + size * 0.08, size * 0.06, 0.2, Math.PI - 0.2);
                this.ctx.stroke();
                
                // Mermaid tail scales (bottom)
                const scaleGradient = this.ctx.createRadialGradient(centerX, centerY + size * 0.25, 0, centerX, centerY + size * 0.25, size * 0.15);
                scaleGradient.addColorStop(0, '#40e0d0');
                scaleGradient.addColorStop(1, '#00ced1');
                this.ctx.fillStyle = scaleGradient;
                this.ctx.beginPath();
                this.ctx.ellipse(centerX, centerY + size * 0.25, size * 0.12, size * 0.08, 0, 0, 2 * Math.PI);
                this.ctx.fill();
                
                // Scale pattern
                this.ctx.strokeStyle = '#20b2aa';
                this.ctx.lineWidth = size * 0.005;
                for (let i = 0; i < 3; i++) {
                    this.ctx.beginPath();
                    this.ctx.arc(centerX - size * 0.06 + i * size * 0.06, centerY + size * 0.25, size * 0.02, 0, 2 * Math.PI);
                    this.ctx.stroke();
                }
                break;
        }
        
        this.ctx.restore();
    }
    
    drawGrid() {
        this.ctx.strokeStyle = 'rgba(0, 212, 255, 0.1)';
        this.ctx.lineWidth = 1;
        
        // Draw vertical lines
        for (let x = 0; x <= this.BOARD_WIDTH; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * this.BLOCK_SIZE, 0);
            this.ctx.lineTo(x * this.BLOCK_SIZE, this.BOARD_HEIGHT * this.BLOCK_SIZE);
            this.ctx.stroke();
        }
        
        // Draw horizontal lines
        for (let y = 0; y <= this.BOARD_HEIGHT; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * this.BLOCK_SIZE);
            this.ctx.lineTo(this.BOARD_WIDTH * this.BLOCK_SIZE, y * this.BLOCK_SIZE);
            this.ctx.stroke();
        }
    }
    
    drawNextPiece() {
        this.nextCtx.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        this.nextCtx.fillStyle = '#0f0f23';
        this.nextCtx.fillRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        
        if (this.nextPiece) {
            const blockSize = 20;
            const offsetX = (this.nextCanvas.width - this.nextPiece.shape[0].length * blockSize) / 2;
            const offsetY = (this.nextCanvas.height - this.nextPiece.shape.length * blockSize) / 2;
            
            for (let y = 0; y < this.nextPiece.shape.length; y++) {
                for (let x = 0; x < this.nextPiece.shape[y].length; x++) {
                    if (this.nextPiece.shape[y][x]) {
                        const pixelX = offsetX + x * blockSize;
                        const pixelY = offsetY + y * blockSize;
                        
                        // Draw character image instead of text
                        this.drawCharacterImageNext(pixelX, pixelY, this.nextPiece.character, blockSize);
                        
                        // Draw border
                        this.nextCtx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
                        this.nextCtx.lineWidth = 1;
                        this.nextCtx.strokeRect(pixelX, pixelY, blockSize, blockSize);
                    }
                }
            }
        }
    }
    
    drawCharacterImageNext(x, y, character, blockSize) {
        const centerX = x + blockSize / 2;
        const centerY = y + blockSize / 2;
        const size = blockSize * 0.8;
        
        this.nextCtx.save();
        
        switch(character) {
            case 'mickey':
                // Mickey Mouse - exact match to main game
                this.nextCtx.fillStyle = '#000';
                // Main head
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX, centerY, size * 0.25, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Left ear
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX - size * 0.15, centerY - size * 0.15, size * 0.15, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Right ear
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX + size * 0.15, centerY - size * 0.15, size * 0.15, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Eyes
                this.nextCtx.fillStyle = '#fff';
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX - size * 0.05, centerY - size * 0.05, size * 0.02, 0, 2 * Math.PI);
                this.nextCtx.fill();
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX + size * 0.05, centerY - size * 0.05, size * 0.02, 0, 2 * Math.PI);
                this.nextCtx.fill();
                break;
                
            case 'minnie':
                // Minnie Mouse - exact match to main game
                this.nextCtx.fillStyle = '#000';
                // Main head
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX, centerY, size * 0.25, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Left ear
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX - size * 0.15, centerY - size * 0.15, size * 0.15, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Right ear
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX + size * 0.15, centerY - size * 0.15, size * 0.15, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Pink bow
                this.nextCtx.fillStyle = '#ff69b4';
                this.nextCtx.beginPath();
                this.nextCtx.moveTo(centerX + size * 0.1, centerY - size * 0.25);
                this.nextCtx.lineTo(centerX + size * 0.2, centerY - size * 0.3);
                this.nextCtx.lineTo(centerX + size * 0.25, centerY - size * 0.2);
                this.nextCtx.lineTo(centerX + size * 0.15, centerY - size * 0.15);
                this.nextCtx.closePath();
                this.nextCtx.fill();
                // Eyes
                this.nextCtx.fillStyle = '#fff';
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX - size * 0.05, centerY - size * 0.05, size * 0.02, 0, 2 * Math.PI);
                this.nextCtx.fill();
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX + size * 0.05, centerY - size * 0.05, size * 0.02, 0, 2 * Math.PI);
                this.nextCtx.fill();
                break;
                
            case 'donald':
                // Donald Duck - exact match to main game
                this.nextCtx.fillStyle = '#fff';
                // Head
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX, centerY, size * 0.25, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Beak
                this.nextCtx.fillStyle = '#ffa500';
                this.nextCtx.beginPath();
                this.nextCtx.ellipse(centerX, centerY - size * 0.1, size * 0.08, size * 0.12, 0, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Eyes
                this.nextCtx.fillStyle = '#000';
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX - size * 0.05, centerY - size * 0.05, size * 0.02, 0, 2 * Math.PI);
                this.nextCtx.fill();
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX + size * 0.05, centerY - size * 0.05, size * 0.02, 0, 2 * Math.PI);
                this.nextCtx.fill();
                break;
                
            case 'goofy':
                // Goofy - exact match to main game
                this.nextCtx.fillStyle = '#d2691e';
                // Head
                this.nextCtx.beginPath();
                this.nextCtx.ellipse(centerX, centerY, size * 0.2, size * 0.25, 0, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Left ear
                this.nextCtx.beginPath();
                this.nextCtx.ellipse(centerX - size * 0.05, centerY - size * 0.2, size * 0.08, size * 0.15, 0, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Right ear
                this.nextCtx.beginPath();
                this.nextCtx.ellipse(centerX + size * 0.05, centerY - size * 0.2, size * 0.08, size * 0.15, 0, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Eyes
                this.nextCtx.fillStyle = '#fff';
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX - size * 0.05, centerY - size * 0.05, size * 0.02, 0, 2 * Math.PI);
                this.nextCtx.fill();
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX + size * 0.05, centerY - size * 0.05, size * 0.02, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Snout
                this.nextCtx.fillStyle = '#000';
                this.nextCtx.beginPath();
                this.nextCtx.ellipse(centerX, centerY + size * 0.1, size * 0.08, size * 0.04, 0, 0, 2 * Math.PI);
                this.nextCtx.fill();
                break;
                
            case 'elsa':
                // Elsa - exact match to main game
                this.nextCtx.fillStyle = '#f0e68c';
                // Face
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX, centerY, size * 0.25, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Hair
                this.nextCtx.fillStyle = '#e6e6fa';
                this.nextCtx.beginPath();
                this.nextCtx.moveTo(centerX - size * 0.2, centerY - size * 0.1);
                this.nextCtx.quadraticCurveTo(centerX, centerY - size * 0.3, centerX + size * 0.2, centerY - size * 0.1);
                this.nextCtx.quadraticCurveTo(centerX, centerY - size * 0.2, centerX - size * 0.2, centerY - size * 0.1);
                this.nextCtx.fill();
                // Eyes
                this.nextCtx.fillStyle = '#00bfff';
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX - size * 0.05, centerY - size * 0.05, size * 0.02, 0, 2 * Math.PI);
                this.nextCtx.fill();
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX + size * 0.05, centerY - size * 0.05, size * 0.02, 0, 2 * Math.PI);
                this.nextCtx.fill();
                break;
                
            case 'ariel':
                // Ariel - exact match to main game
                this.nextCtx.fillStyle = '#fdbcb4';
                // Face
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX, centerY - size * 0.05, size * 0.2, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Hair
                this.nextCtx.fillStyle = '#ff4500';
                this.nextCtx.beginPath();
                this.nextCtx.moveTo(centerX - size * 0.2, centerY - size * 0.15);
                this.nextCtx.quadraticCurveTo(centerX, centerY - size * 0.35, centerX + size * 0.2, centerY - size * 0.15);
                this.nextCtx.quadraticCurveTo(centerX, centerY - size * 0.25, centerX - size * 0.2, centerY - size * 0.15);
                this.nextCtx.fill();
                // Eyes
                this.nextCtx.fillStyle = '#00bfff';
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX - size * 0.05, centerY - size * 0.08, size * 0.02, 0, 2 * Math.PI);
                this.nextCtx.fill();
                this.nextCtx.beginPath();
                this.nextCtx.arc(centerX + size * 0.05, centerY - size * 0.08, size * 0.02, 0, 2 * Math.PI);
                this.nextCtx.fill();
                // Mermaid tail
                this.nextCtx.fillStyle = '#00ced1';
                this.nextCtx.beginPath();
                this.nextCtx.moveTo(centerX - size * 0.2, centerY + size * 0.15);
                this.nextCtx.quadraticCurveTo(centerX, centerY + size * 0.25, centerX + size * 0.2, centerY + size * 0.15);
                this.nextCtx.quadraticCurveTo(centerX, centerY + size * 0.35, centerX - size * 0.2, centerY + size * 0.15);
                this.nextCtx.fill();
                break;
        }
        
        this.nextCtx.restore();
    }
    
    darkenColor(color, amount) {
        const hex = color.replace('#', '');
        const num = parseInt(hex, 16);
        const r = Math.max(0, (num >> 16) - Math.round(255 * amount));
        const g = Math.max(0, ((num >> 8) & 0x00FF) - Math.round(255 * amount));
        const b = Math.max(0, (num & 0x0000FF) - Math.round(255 * amount));
        return `rgb(${r}, ${g}, ${b})`;
    }
    
    createSparkleEffect() {
        const effectsContainer = document.getElementById('magic-effects');
        for (let i = 0; i < 10; i++) {
            const sparkle = document.createElement('div');
            sparkle.className = 'sparkle';
            sparkle.style.left = Math.random() * window.innerWidth + 'px';
            sparkle.style.top = Math.random() * window.innerHeight + 'px';
            effectsContainer.appendChild(sparkle);
            
            setTimeout(() => sparkle.remove(), 1000);
        }
    }
    
    createLineClearEffect(rows) {
        const gameBoard = document.querySelector('.game-board');
        rows.forEach(row => {
            const effect = document.createElement('div');
            effect.className = 'line-clear-effect';
            effect.style.top = (row * this.BLOCK_SIZE) + 'px';
            gameBoard.appendChild(effect);
            
            setTimeout(() => effect.remove(), 500);
        });
    }
    
    updateMagicEffects() {
        // Update any ongoing magic effects
        this.magicEffects = this.magicEffects.filter(effect => {
            effect.update();
            return !effect.finished;
        });
    }
    
    updateDisplay() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('lines').textContent = this.lines;
    }
    
    showStartScreen() {
        document.getElementById('game-overlay').style.display = 'flex';
        document.getElementById('start-screen').style.display = 'block';
    }
    
    showPauseScreen() {
        document.getElementById('game-overlay').style.display = 'flex';
        document.getElementById('pause-screen').style.display = 'block';
    }
    
    showGameOverScreen() {
        document.getElementById('game-overlay').style.display = 'flex';
        document.getElementById('game-over-screen').style.display = 'block';
        document.getElementById('final-score').textContent = this.score;
    }
    
    hideAllScreens() {
        document.getElementById('game-overlay').style.display = 'none';
        document.getElementById('start-screen').style.display = 'none';
        document.getElementById('pause-screen').style.display = 'none';
        document.getElementById('game-over-screen').style.display = 'none';
    }
    
    gameOver() {
        this.gameRunning = false;
        this.showGameOverScreen();
        this.createSparkleEffect();
    }
    
    playBackgroundMusic() {
        const music = document.getElementById('background-music');
        music.volume = 0.3;
        music.play().catch(() => {
            // Handle autoplay restrictions
            console.log('音楽の自動再生がブロックされました');
        });
    }
    
    playLineClearSound() {
        const sound = document.getElementById('line-clear-sound');
        sound.volume = 0.5;
        sound.play().catch(() => {
            // Handle autoplay restrictions
            console.log('効果音の再生がブロックされました');
        });
    }
}

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    const game = new DisneyTetris();
});
