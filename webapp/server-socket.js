// server-socket.js - Multiplayer Bingo Server with WebSockets
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: { origin: "*" }
});

const PORT = 3002;

// Game state
let activeGames = [];
let currentGame = null;
let players = new Map();
let drawnNumbers = [];
let gameInterval = null;

// Sound effects base64 (simple beep sounds)
const SOUNDS = {
    draw: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.mp3',
    bingo: 'https://www.soundjay.com/misc/sounds/applause-10.mp3',
    win: 'https://www.soundjay.com/misc/sounds/trumpet-fanfare-1.mp3'
};

app.use(express.static(__dirname));
app.use(express.json());

// Start a new multiplayer game
function startNewGame() {
    currentGame = {
        id: Date.now(),
        startTime: new Date(),
        drawnNumbers: [],
        players: [],
        betAmount: 10,
        prizePool: 0,
        status: 'waiting'
    };
    
    io.emit('game_started', { gameId: currentGame.id });
    console.log('New game started!');
}

// Draw a random number
function drawNumber() {
    if (!currentGame || currentGame.status !== 'playing') return;
    
    const available = [];
    for (let i = 1; i <= 75; i++) {
        if (!currentGame.drawnNumbers.includes(i)) {
            available.push(i);
        }
    }
    
    if (available.length === 0) {
        io.emit('game_ended', { message: 'Game over! No more numbers!' });
        currentGame.status = 'ended';
        return;
    }
    
    const number = available[Math.floor(Math.random() * available.length)];
    currentGame.drawnNumbers.push(number);
    
    // Broadcast to all players
    io.emit('number_drawn', { 
        number: number,
        drawnCount: currentGame.drawnNumbers.length,
        drawnList: currentGame.drawnNumbers.slice(-10),
        sound: SOUNDS.draw
    });
    
    return number;
}

// Start auto-draw interval
function startAutoDraw(intervalSeconds = 5) {
    if (gameInterval) clearInterval(gameInterval);
    
    gameInterval = setInterval(() => {
        if (currentGame && currentGame.status === 'playing') {
            drawNumber();
        }
    }, intervalSeconds * 1000);
}

// Join game
io.on('connection', (socket) => {
    console.log('Player connected:', socket.id);
    
    socket.on('join_game', (data) => {
        players.set(socket.id, {
            id: socket.id,
            username: data.username,
            credits: data.credits,
            card: generateCard(),
            marked: initMarked(),
            hasBingo: false
        });
        
        socket.emit('game_state', {
            currentGame: currentGame,
            playerCard: players.get(socket.id).card,
            sound: SOUNDS.draw
        });
        
        if (currentGame && currentGame.status === 'playing') {
            socket.emit('game_joined', { success: true });
        }
    });
    
    socket.on('claim_bingo', (data) => {
        const player = players.get(socket.id);
        if (!player || player.hasBingo) return;
        
        if (checkBingo(player.marked)) {
            player.hasBingo = true;
            const winAmount = currentGame.betAmount * 2;
            
            io.emit('bingo_claimed', {
                player: player.username,
                winAmount: winAmount,
                sound: SOUNDS.bingo
            });
            
            socket.emit('win_confirmed', { amount: winAmount });
        }
    });
    
    socket.on('disconnect', () => {
        players.delete(socket.id);
        console.log('Player disconnected');
    });
});

function generateCard() {
    const ranges = [[1,15],[16,30],[31,45],[46,60],[61,75]];
    const card = Array(5).fill().map(() => Array(5).fill(0));
    for(let c=0;c<5;c++) {
        let nums = [];
        while(nums.length<5) {
            let n = Math.floor(Math.random()*(ranges[c][1]-ranges[c][0]+1))+ranges[c][0];
            if(!nums.includes(n)) nums.push(n);
        }
        for(let r=0;r<5;r++) card[r][c] = nums[r];
    }
    card[2][2] = 'FREE';
    return card;
}

function initMarked() {
    const m = Array(5).fill().map(()=>Array(5).fill(false));
    m[2][2] = true;
    return m;
}

function checkBingo(marked) {
    for(let r=0;r<5;r++) {
        let win=true;
        for(let c=0;c<5;c++) if(!marked[r][c]) {win=false;break;}
        if(win) return true;
    }
    for(let c=0;c<5;c++) {
        let win=true;
        for(let r=0;r<5;r++) if(!marked[r][c]) {win=false;break;}
        if(win) return true;
    }
    let d1=true,d2=true;
    for(let i=0;i<5;i++) {
        if(!marked[i][i]) d1=false;
        if(!marked[i][4-i]) d2=false;
    }
    return d1||d2;
}

// Start server
startNewGame();
startAutoDraw(5);

server.listen(PORT, () => {
    console.log(`🎮 Multiplayer Bingo Server running at http://localhost:${PORT}`);
    console.log(`🔊 Sound effects enabled`);
    console.log(`👥 Multiplayer mode active`);
});