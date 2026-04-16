// server.js - Complete Multiplayer Bingo Server
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const db = require('./database');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: { origin: "*" }
});

const PORT = process.env.PORT || 3002;

// Store active games in memory
const activeGames = new Map();
const waitingPlayers = [];

// Generate random game code
function generateGameCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Generate bingo card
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

// Socket.io connections
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Create new multiplayer game
    socket.on('create_game', (data) => {
        const gameCode = generateGameCode();
        const game = {
            code: gameCode,
            host: socket.id,
            betAmount: data.betAmount,
            players: [{ id: socket.id, username: data.username, card: generateCard(), marked: [], hasBingo: false }],
            drawnNumbers: [],
            status: 'waiting',
            startTime: null
        };
        activeGames.set(gameCode, game);
        socket.join(gameCode);
        socket.emit('game_created', { code: gameCode });
        io.to(gameCode).emit('players_update', { players: game.players.length, max: data.maxPlayers || 4 });
    });

    // Join existing game
    socket.on('join_game', (data) => {
        const game = activeGames.get(data.code);
        if (game && game.status === 'waiting') {
            game.players.push({ id: socket.id, username: data.username, card: generateCard(), marked: [], hasBingo: false });
            socket.join(data.code);
            io.to(data.code).emit('players_update', { players: game.players.length });
            socket.emit('game_joined', { card: game.players[game.players.length-1].card });
        } else {
            socket.emit('error', 'Game not found or already started');
        }
    });

    // Start game
    socket.on('start_game', (data) => {
        const game = activeGames.get(data.code);
        if (game && game.host === socket.id) {
            game.status = 'playing';
            game.startTime = Date.now();
            io.to(data.code).emit('game_started', { message: 'Game started! Good luck!' });
            // Start drawing numbers
            startDrawing(game, data.code);
        }
    });

    // Draw number
    function startDrawing(game, code) {
        const interval = setInterval(() => {
            if (game.status !== 'playing') {
                clearInterval(interval);
                return;
            }
            
            const available = [];
            for(let i=1;i<=75;i++) {
                if(!game.drawnNumbers.includes(i)) available.push(i);
            }
            
            if(available.length === 0) {
                io.to(code).emit('game_ended', { message: 'Game over!' });
                clearInterval(interval);
                return;
            }
            
            const number = available[Math.floor(Math.random()*available.length)];
            game.drawnNumbers.push(number);
            
            io.to(code).emit('number_drawn', {
                number: number,
                drawnCount: game.drawnNumbers.length,
                drawnList: game.drawnNumbers.slice(-10)
            });
        }, 5000);
    }

    // Claim bingo
    socket.on('claim_bingo', (data) => {
        const game = activeGames.get(data.code);
        if (game && game.status === 'playing') {
            const player = game.players.find(p => p.id === socket.id);
            if (player && !player.hasBingo) {
                player.hasBingo = true;
                const winAmount = game.betAmount * 2;
                io.to(data.code).emit('bingo_claimed', {
                    winner: player.username,
                    winAmount: winAmount
                });
                // Update database
                db.run('UPDATE users SET balance = balance + ?, total_won = total_won + ? WHERE telegram_id = ?', 
                    [winAmount, winAmount, data.telegramId]);
            }
        }
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

// API Routes
app.use(express.json());
app.use(express.static('public'));

// Create deposit address (simulated - real crypto would need API)
app.post('/api/deposit', (req, res) => {
    const { userId, currency, amount } = req.body;
    const address = `0x${Math.random().toString(36).substring(2, 15)}`;
    db.run('INSERT INTO deposit_addresses (user_id, currency, address, amount) VALUES (?, ?, ?, ?)',
        [userId, currency, address, amount]);
    res.json({ success: true, address });
});

// Check deposit status
app.get('/api/deposit/:address', (req, res) => {
    db.get('SELECT * FROM deposit_addresses WHERE address = ?', [req.params.address], (err, row) => {
        res.json(row || { status: 'pending' });
    });
});

// Withdraw request
app.post('/api/withdraw', (req, res) => {
    const { userId, amount, address } = req.body;
    db.get('SELECT balance FROM users WHERE id = ?', [userId], (err, row) => {
        if (row && row.balance >= amount) {
            db.run('UPDATE users SET balance = balance - ? WHERE id = ?', [amount, userId]);
            db.run('INSERT INTO transactions (user_id, type, amount, status, reference) VALUES (?, ?, ?, ?, ?)',
                [userId, 'withdraw', amount, 'pending', `wd_${Date.now()}`]);
            res.json({ success: true });
        } else {
            res.json({ success: false, error: 'Insufficient balance' });
        }
    });
});

// Get user balance
app.get('/api/balance/:userId', (req, res) => {
    db.get('SELECT balance FROM users WHERE id = ?', [req.params.userId], (err, row) => {
        res.json({ balance: row ? row.balance : 0 });
    });
});

// Get leaderboard
app.get('/api/leaderboard', (req, res) => {
    db.all('SELECT username, balance, total_won FROM users ORDER BY balance DESC LIMIT 10', [], (err, rows) => {
        res.json(rows);
    });
});

server.listen(PORT, () => {
    console.log(`🎮 Multiplayer Bingo Server running on port ${PORT}`);
    console.log(`💳 Deposit system ready`);
    console.log(`👥 Multiplayer mode active`);
});