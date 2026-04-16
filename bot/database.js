// database.js - Complete Database Module for Win Bingo
const { Pool } = require('pg');

// PostgreSQL connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:password@localhost:5432/win_bingo',
});

// For SQLite (alternative - uncomment if using SQLite)
// const sqlite3 = require('sqlite3').verbose();
// const db = new sqlite3.Database('./win_bingo.db');

// User functions
async function getOrCreateUser(telegramId, username, firstName, referrerId = null) {
    const client = await pool.connect();
    try {
        let result = await client.query(
            'SELECT * FROM users WHERE telegram_id = $1',
            [telegramId]
        );
        
        if (result.rows.length === 0) {
            // Check if this user was referred
            let referredBy = null;
            if (referrerId) {
                const referrer = await client.query(
                    'SELECT id FROM users WHERE telegram_id = $1',
                    [referrerId]
                );
                if (referrer.rows.length > 0) {
                    referredBy = referrer.rows[0].id;
                }
            }
            
            result = await client.query(
                `INSERT INTO users (telegram_id, username, first_name, credits, referred_by) 
                 VALUES ($1, $2, $3, $4, $5) RETURNING *`,
                [telegramId, username || 'unknown', firstName || 'Player', 100, referredBy]
            );
            
            // Give referral bonus if applicable
            if (referredBy) {
                await client.query(
                    `UPDATE users SET credits = credits + 50 WHERE id = $1`,
                    [referredBy]
                );
                await createTransaction(referredBy, 50, 'referral', `Referral bonus for user ${telegramId}`);
            }
        }
        
        // Update last_active
        await client.query(
            `UPDATE users SET last_active = CURRENT_TIMESTAMP WHERE telegram_id = $1`,
            [telegramId]
        );
        
        return result.rows[0];
    } finally {
        client.release();
    }
}

async function getUser(telegramId) {
    const client = await pool.connect();
    try {
        const result = await client.query(
            'SELECT * FROM users WHERE telegram_id = $1',
            [telegramId]
        );
        return result.rows[0];
    } finally {
        client.release();
    }
}

async function updateCredits(telegramId, amount, reason = 'game') {
    const client = await pool.connect();
    try {
        const result = await client.query(
            `UPDATE users 
             SET credits = credits + $1, last_active = CURRENT_TIMESTAMP 
             WHERE telegram_id = $2 
             RETURNING credits`,
            [amount, telegramId]
        );
        
        // Record transaction
        if (amount !== 0) {
            const type = amount > 0 ? 
                (reason === 'win' ? 'win' : reason === 'bonus' ? 'bonus' : 'deposit') : 
                'bet';
            await createTransaction(telegramId, amount, type, reason);
        }
        
        return result.rows[0]?.credits;
    } finally {
        client.release();
    }
}

async function createTransaction(telegramId, amount, type, reference) {
    const client = await pool.connect();
    try {
        await client.query(
            `INSERT INTO transactions (user_id, amount, type, reference)
             SELECT id, $1, $2, $3 FROM users WHERE telegram_id = $4`,
            [amount, type, `${reference}_${Date.now()}`, telegramId]
        );
    } finally {
        client.release();
    }
}

async function recordGame(telegramId, betAmount, winAmount, isWin, pattern = null) {
    const client = await pool.connect();
    try {
        // Update user stats
        await client.query(
            `UPDATE users 
             SET games_played = games_played + 1,
                 games_won = games_won + $1,
                 total_won = total_won + $2
             WHERE telegram_id = $3`,
            [isWin ? 1 : 0, winAmount, telegramId]
        );
        
        // Record game session
        await client.query(
            `INSERT INTO game_sessions (user_id, bet_amount, win_amount, pattern, is_win)
             SELECT id, $1, $2, $3, $4 FROM users WHERE telegram_id = $5`,
            [betAmount, winAmount, pattern, isWin, telegramId]
        );
        
        return true;
    } finally {
        client.release();
    }
}

async function getLeaderboard(limit = 10) {
    const client = await pool.connect();
    try {
        const result = await client.query(
            `SELECT telegram_id, username, first_name, credits, games_won,
                    ROUND((games_won::DECIMAL / NULLIF(games_played, 0)) * 100, 1) as win_rate
             FROM users
             WHERE games_played > 0
             ORDER BY credits DESC
             LIMIT $1`,
            [limit]
        );
        return result.rows;
    } catch (error) {
        console.error('Leaderboard error:', error);
        return [];
    } finally {
        client.release();
    }
}

async function getDailyBonus(telegramId) {
    const client = await pool.connect();
    try {
        const user = await client.query(
            'SELECT daily_bonus_date FROM users WHERE telegram_id = $1',
            [telegramId]
        );
        
        const today = new Date().toISOString().split('T')[0];
        const lastBonus = user.rows[0]?.daily_bonus_date;
        
        if (lastBonus !== today) {
            // Give daily bonus (50 credits)
            await client.query(
                `UPDATE users 
                 SET credits = credits + 50, daily_bonus_date = $1 
                 WHERE telegram_id = $2`,
                [today, telegramId]
            );
            await createTransaction(telegramId, 50, 'bonus', 'daily_bonus');
            return { claimed: true, amount: 50 };
        }
        
        return { claimed: false, amount: 0 };
    } finally {
        client.release();
    }
}

async function isAdmin(telegramId) {
    const client = await pool.connect();
    try {
        const result = await client.query(
            'SELECT is_admin FROM users WHERE telegram_id = $1',
            [telegramId]
        );
        return result.rows[0]?.is_admin || false;
    } finally {
        client.release();
    }
}

module.exports = {
    pool,
    getOrCreateUser,
    getUser,
    updateCredits,
    recordGame,
    getLeaderboard,
    getDailyBonus,
    isAdmin,
    createTransaction
};