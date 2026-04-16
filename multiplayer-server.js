// multiplayer-server.js - Multiplayer Bingo Server
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: { origin: "*" }
});

const PORT = 3003;

// Store active game rooms
const gameRooms = new Map();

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
    console.log('Player connected:', socket.id);

    // Create new game room
    socket.on('create_room', (data) => {
        const gameCode = generateGameCode();
        const room = {
            code: gameCode,
            host: socket.id,
            hostName: data.username,
            betAmount: data.betAmount,
            maxPlayers: data.maxPlayers || 4,
            players: [{ id: socket.id, name: data.username, card: generateCard(), marked: [], hasBingo: false, credits: data.credits }],
            drawnNumbers: [],
            status: 'waiting',
            currentNumber: null
        };
        
        gameRooms.set(gameCode, room);
        socket.join(gameCode);
        socket.emit('room_created', { code: gameCode, room: room });
        io.to(gameCode).emit('players_update', { players: room.players.map(p => ({ name: p.name, hasBingo: p.hasBingo })) });
        
        console.log(`Room created: ${gameCode} by ${data.username}`);
    });

    // Join existing room
    socket.on('join_room', (data) => {
        const room = gameRooms.get(data.code);
        
        if (!room) {
            socket.emit('error', 'Room not found');
            return;
        }
        
        if (room.status !== 'waiting') {
            socket.emit('error', 'Game already started');
            return;
        }
        
        if (room.players.length >= room.maxPlayers) {
            socket.emit('error', 'Room is full');
            return;
        }
        
        // Check if player already in room
        if (room.players.some(p => p.name === data.username)) {
            socket.emit('error', 'You are already in this room');
            return;
        }
        
        room.players.push({ 
            id: socket.id, 
            name: data.username, 
            card: generateCard(), 
            marked: [], 
            hasBingo: false,
            credits: data.credits
        });
        
        socket.join(data.code);
        socket.emit('room_joined', { room: room });
        io.to(data.code).emit('players_update', { players: room.players.map(p => ({ name: p.name, hasBingo: p.hasBingo })) });
        io.to(data.code).emit('chat_message', { user: 'System', message: `${data.username} joined the game!`, time: new Date().toLocaleTimeString() });
        
        console.log(`${data.username} joined room: ${data.code}`);
    });

    // Start game
    socket.on('start_game', (data) => {
        const room = gameRooms.get(data.code);
        
        if (!room) return;
        if (room.host !== socket.id) {
            socket.emit('error', 'Only the host can start the game');
            return;
        }
        
        room.status = 'playing';
        room.startTime = Date.now();
        
        io.to(data.code).emit('game_started', { 
            message: 'Game started! Good luck everyone!',
            players: room.players.map(p => ({ name: p.name, card: p.card }))
        });
        
        // Start drawing numbers
        startDrawing(room, data.code);
    });

    // Draw number function
    function startDrawing(room, code) {
        const interval = setInterval(() => {
            if (room.status !== 'playing') {
                clearInterval(interval);
                return;
            }
            
            // Check if game ended
            let allHaveBingo = room.players.every(p => p.hasBingo === true);
            if (allHaveBingo || room.drawnNumbers.length >= 75) {
                clearInterval(interval);
                room.status = 'ended';
                io.to(code).emit('game_ended', { message: 'Game over!' });
                return;
            }
            
            // Draw random number
            const available = [];
            for(let i=1;i<=75;i++) {
                if(!room.drawnNumbers.includes(i)) available.push(i);
            }
            
            if(available.length === 0) {
                clearInterval(interval);
                io.to(code).emit('game_ended', { message: 'All numbers drawn!' });
                return;
            }
            
            const number = available[Math.floor(Math.random()*available.length)];
            room.drawnNumbers.push(number);
            room.currentNumber = number;
            
            // Mark numbers for all players
            for (const player of room.players) {
                if (!player.hasBingo) {
                    const marked = markNumberOnCard(player.card, number);
                    if (marked) {
                        if (!player.marked) player.marked = [];
                        player.marked.push(number);
                    }
                    
                    // Check for BINGO
                    if (checkBingoOnCard(player.card, player.marked)) {
                        player.hasBingo = true;
                        const winAmount = room.betAmount * 2;
                        
                        io.to(code).emit('bingo_winner', {
                            winner: player.name,
                            winAmount: winAmount,
                            number: number
                        });
                        
                        // Notify admin to add credits
                        console.log(`WINNER: ${player.name} won ${winAmount} credits in room ${code}`);
                    }
                }
            }
            
            // Broadcast number to all players
            io.to(code).emit('number_drawn', {
                number: number,
                drawnCount: room.drawnNumbers.length,
                drawnList: room.drawnNumbers.slice(-10),
                players: room.players.map(p => ({ 
                    name: p.name, 
                    hasBingo: p.hasBingo,
                    markedCount: p.marked ? p.marked.length : 0
                }))
            });
            
        }, 5000); // Draw every 5 seconds
    }

    function markNumberOnCard(card, number) {
        for(let r=0;r<5;r++) {
            for(let c=0;c<5;c++) {
                if(card[r][c] === number) {
                    return true;
                }
            }
        }
        return false;
    }

    function checkBingoOnCard(card, markedNumbers) {
        // Simple check - if player has 5 marked numbers in a row (simplified)
        return markedNumbers && markedNumbers.length >= 5;
    }

    // Chat message
    socket.on('chat_message', (data) => {
        const room = gameRooms.get(data.code);
        if (room) {
            io.to(data.code).emit('chat_message', {
                user: data.username,
                message: data.message,
                time: new Date().toLocaleTimeString()
            });
        }
    });

    // Leave room
    socket.on('leave_room', (data) => {
        const room = gameRooms.get(data.code);
        if (room) {
            const playerIndex = room.players.findIndex(p => p.id === socket.id);
            if (playerIndex !== -1) {
                const playerName = room.players[playerIndex].name;
                room.players.splice(playerIndex, 1);
                io.to(data.code).emit('players_update', { players: room.players.map(p => ({ name: p.name, hasBingo: p.hasBingo })) });
                io.to(data.code).emit('chat_message', { user: 'System', message: `${playerName} left the game`, time: new Date().toLocaleTimeString() });
                
                if (room.players.length === 0) {
                    gameRooms.delete(data.code);
                }
            }
        }
        socket.leave(data.code);
    });

    socket.on('disconnect', () => {
        console.log('Player disconnected:', socket.id);
        // Remove player from any room
        for (const [code, room] of gameRooms) {
            const playerIndex = room.players.findIndex(p => p.id === socket.id);
            if (playerIndex !== -1) {
                room.players.splice(playerIndex, 1);
                io.to(code).emit('players_update', { players: room.players.map(p => ({ name: p.name, hasBingo: p.hasBingo })) });
                if (room.players.length === 0) {
                    gameRooms.delete(code);
                }
                break;
            }
        }
    });
});

// API endpoints
app.get('/api/rooms', (req, res) => {
    const rooms = [];
    for (const [code, room] of gameRooms) {
        rooms.push({
            code: code,
            players: room.players.length,
            maxPlayers: room.maxPlayers,
            status: room.status,
            betAmount: room.betAmount
        });
    }
    res.json(rooms);
});

app.get('/api/room/:code', (req, res) => {
    const room = gameRooms.get(req.params.code);
    if (room) {
        res.json({
            code: room.code,
            players: room.players.map(p => ({ name: p.name, hasBingo: p.hasBingo })),
            status: room.status,
            betAmount: room.betAmount
        });
    } else {
        res.status(404).json({ error: 'Room not found' });
    }
});

server.listen(PORT, () => {
    console.log(`🎮 Multiplayer Bingo Server running on port ${PORT}`);
    console.log(`👥 Players can create and join rooms`);
    console.log(`🎲 Numbers drawn every 5 seconds`);
});