// database.js - Complete Database for Real Bingo
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database('./winbingo.db');

// Create all tables
db.serialize(() => {
    // Users table
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        telegram_id TEXT UNIQUE,
        username TEXT,
        balance REAL DEFAULT 0,
        total_deposited REAL DEFAULT 0,
        total_withdrawn REAL DEFAULT 0,
        total_won REAL DEFAULT 0,
        games_played INTEGER DEFAULT 0,
        games_won INTEGER DEFAULT 0,
        is_admin INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Deposit addresses table
    db.run(`CREATE TABLE IF NOT EXISTS deposit_addresses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        currency TEXT,
        address TEXT,
        amount REAL,
        status TEXT DEFAULT 'pending',
        tx_hash TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Transactions table
    db.run(`CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        type TEXT,
        amount REAL,
        currency TEXT,
        status TEXT,
        reference TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Multiplayer games table
    db.run(`CREATE TABLE IF NOT EXISTS multiplayer_games (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        game_code TEXT UNIQUE,
        host_id INTEGER,
        bet_amount REAL,
        max_players INTEGER,
        current_players INTEGER DEFAULT 1,
        status TEXT DEFAULT 'waiting',
        winner_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Game players table
    db.run(`CREATE TABLE IF NOT EXISTS game_players (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        game_id INTEGER,
        user_id INTEGER,
        card TEXT,
        marked TEXT,
        has_bingo INTEGER DEFAULT 0,
        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Tournaments table
    db.run(`CREATE TABLE IF NOT EXISTS tournaments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        entry_fee REAL,
        prize_pool REAL,
        max_players INTEGER,
        current_players INTEGER DEFAULT 0,
        status TEXT DEFAULT 'upcoming',
        start_time DATETIME,
        end_time DATETIME
    )`);

    console.log('✅ Database initialized');
});

module.exports = db;