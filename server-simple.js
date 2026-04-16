// server-simple.js - Complete Working Bingo Server
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: { origin: "*" }
});

const PORT = 3002;

// Initialize database
const db = new sqlite3.Database('./winbingo.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        telegram_id TEXT UNIQUE,
        username TEXT,
        balance REAL DEFAULT 100,
        games_played INTEGER DEFAULT 0,
        games_won INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        type TEXT,
        amount REAL,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
});

// Store active games
const activeGames = new Map();

function generateGameCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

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

app.use(express.json());
app.use(express.static('webapp'));

// API Routes
app.get('/api/balance/:telegramId', (req, res) => {
    db.get('SELECT balance FROM users WHERE telegram_id = ?', [req.params.telegramId], (err, row) => {
        res.json({ balance: row ? row.balance : 100 });
    });
});

app.post('/api/deposit', (req, res) => {
    const { telegramId, amount } = req.body;
    const address = `0x${Math.random().toString(36).substring(2, 15)}`;
    
    db.run('INSERT INTO transactions (user_id, type, amount, status) VALUES ((SELECT id FROM users WHERE telegram_id = ?), ?, ?, ?)',
        [telegramId, 'deposit', amount, 'pending']);
    
    res.json({ success: true, address, message: `Send ${amount} credits to: ${address}` });
});

app.post('/api/withdraw', (req, res) => {
    const { telegramId, amount } = req.body;
    
    db.get('SELECT balance, id FROM users WHERE telegram_id = ?', [telegramId], (err, row) => {
        if (row && row.balance >= amount) {
            db.run('UPDATE users SET balance = balance - ? WHERE id = ?', [amount, row.id]);
            db.run('INSERT INTO transactions (user_id, type, amount, status) VALUES (?, ?, ?, ?)',
                [row.id, 'withdraw', amount, 'pending']);
            res.json({ success: true, message: `Withdrawal request submitted for ${amount} credits` });
        } else {
            res.json({ success: false, error: 'Insufficient balance' });
        }
    });
});

app.get('/api/leaderboard', (req, res) => {
    db.all('SELECT username, balance, games_won FROM users ORDER BY balance DESC LIMIT 10', [], (err, rows) => {
        res.json(rows);
    });
});

// Socket.io for multiplayer
io.on('connection', (socket) => {
    console.log('Player connected:', socket.id);

    socket.on('create_game', (data) => {
        const gameCode = generateGameCode();
        const game = {
            code: gameCode,
            host: socket.id,
            betAmount: data.betAmount,
            players: [{ id: socket.id, username: data.username, card: generateCard(), marked: [], hasBingo: false }],
            drawnNumbers: [],
            status: 'waiting'
        };
        activeGames.set(gameCode, game);
        socket.join(gameCode);
        socket.emit('game_created', { code: gameCode });
        io.to(gameCode).emit('players_update', { players: 1, max: data.maxPlayers || 4 });
    });

    socket.on('join_game', (data) => {
        const game = activeGames.get(data.code);
        if (game && game.status === 'waiting' && game.players.length < 4) {
            game.players.push({ id: socket.id, username: data.username, card: generateCard(), marked: [], hasBingo: false });
            socket.join(data.code);
            io.to(data.code).emit('players_update', { players: game.players.length });
            socket.emit('game_joined', { card: game.players[game.players.length-1].card });
        } else {
            socket.emit('error', 'Game not found or full');
        }
    });

    socket.on('start_game', (data) => {
        const game = activeGames.get(data.code);
        if (game && game.host === socket.id) {
            game.status = 'playing';
            io.to(data.code).emit('game_started', { message: 'Game started! Good luck!' });
            startDrawing(game, data.code);
        }
    });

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
                db.run('UPDATE users SET balance = balance + ?, games_played = games_played + 1, games_won = games_won + 1 WHERE telegram_id = ?', 
                    [winAmount, data.telegramId]);
            }
        }
    });

    socket.on('disconnect', () => {
        console.log('Player disconnected:', socket.id);
    });
});

server.listen(PORT, () => {
    console.log(`🎮 Multiplayer Bingo Server running on http://localhost:${PORT}`);
    console.log(`💳 Deposit/Withdraw API ready`);
    console.log(`👥 Multiplayer rooms available`);
});