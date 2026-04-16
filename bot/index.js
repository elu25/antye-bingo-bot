const { Telegraf, Markup } = require('telegraf');
require('dotenv').config();
const axios = require('axios');

const bot = new Telegraf(process.env.BOT_TOKEN);

// ============ FIREBASE HOSTING URL ============
const WEBAPP_URL = 'https://win-bingo-e8567.web.app';

// ============ DEPOSIT VERIFIER API ============
const DEPOSIT_VERIFIER_URL = 'http://localhost:3004';
const ADMIN_KEY = 'ANTYE_ADMIN_2024';

// Store user data
const userData = new Map();
const activeGames = new Map();
let jackpot = 5000;

// Admin IDs
const ADMINS = [8686445026];

function isAdmin(userId) {
    return ADMINS.includes(userId);
}

function getUser(userId) {
    if (!userData.has(userId)) {
        userData.set(userId, {
            credits: 100,
            playWallet: 20,
            gamesPlayed: 0,
            gamesWon: 0,
            totalWon: 0,
            referredBy: null,
            referrals: [],
            lastDaily: null,
            lastWinDate: null
        });
    }
    return userData.get(userId);
}

function getVIPLevel(credits) {
    if (credits >= 10000) return { name: '👑 DIAMOND', multiplier: 2.5 };
    if (credits >= 5000) return { name: '💎 PLATINUM', multiplier: 2.0 };
    if (credits >= 1000) return { name: '🥇 GOLD', multiplier: 1.5 };
    if (credits >= 500) return { name: '🥈 SILVER', multiplier: 1.2 };
    return { name: '🥉 BRONZE', multiplier: 1.0 };
}

function getTotalGamesPlayed() {
    let total = 0;
    for (const [id, data] of userData) {
        total += data.gamesPlayed;
    }
    return total;
}

function getWinnersToday() {
    let winners = 0;
    const today = new Date().toISOString().split('T')[0];
    for (const [id, data] of userData) {
        if (data.lastWinDate === today) {
            winners++;
        }
    }
    return winners;
}

// ============ MAIN MENU ============

bot.start(async (ctx) => {
    const userId = ctx.from.id;
    const user = getUser(userId);
    
    await ctx.replyWithMarkdown(
        `🎰 *ANTYE BINGO* 🎰\n\n` +
        `Welcome to *Antye Bingo!*\n\n` +
        `👤 User: ${ctx.from.first_name}\n` +
        `💰 Main Wallet: ${user.credits} credits\n` +
        `🎮 Play Wallet: ${user.playWallet} credits\n\n` +
        `📊 *Statistics*\n` +
        `👥 Active Players: ${userData.size}\n` +
        `🎯 Games Played: ${getTotalGamesPlayed()}\n` +
        `🏆 Winners Today: ${getWinnersToday()}\n\n` +
        `*Choose an option:*`,
        Markup.inlineKeyboard([
            [Markup.button.webApp('🎮 PLAY BINGO', `${WEBAPP_URL}?data=${encodeURIComponent(JSON.stringify({ balance: user.playWallet, mainBalance: user.credits }))}`)],
            [Markup.button.callback('💰 Check Balance', 'check_balance')],
            [Markup.button.callback('🔄 Transfer', 'transfer_menu')],
            [Markup.button.callback('🏦 Deposit', 'deposit_menu')],
            [Markup.button.callback('💵 Withdraw', 'withdraw_menu')],
            [Markup.button.callback('🎁 Daily Bonus', 'daily_bonus')],
            [Markup.button.callback('👥 Invite', 'invite_menu')],
            [Markup.button.callback('👑 VIP Status', 'vip_status')],
            [Markup.button.callback('🏆 Leaderboard', 'leaderboard')],
            [Markup.button.callback('📊 Stats', 'stats_menu')],
            [Markup.button.callback('📖 Help', 'help_menu')]
        ])
    );
});

// ============ PLAY COMMAND ============

bot.command('play', async (ctx) => {
    const userId = ctx.from.id;
    const user = getUser(userId);
    
    await ctx.replyWithMarkdown(
        `🎮 *ANTYE BINGO* 🎮\n\n` +
        `💰 Main Wallet: ${user.credits} credits\n` +
        `🎮 Play Wallet: ${user.playWallet} credits\n` +
        `👑 VIP: ${getVIPLevel(user.credits).multiplier}x\n\n` +
        `Click the button below to play:`,
        Markup.inlineKeyboard([
            [Markup.button.webApp('🎮 PLAY BINGO', `${WEBAPP_URL}?data=${encodeURIComponent(JSON.stringify({ balance: user.playWallet, mainBalance: user.credits }))}`)]
        ])
    );
});

// ============ TRANSFER COMMAND ============

bot.command('transfer', async (ctx) => {
    const args = ctx.message.text.split(' ');
    const amount = parseInt(args[1]);
    const user = getUser(ctx.from.id);
    
    if (!amount || amount < 10) {
        await ctx.reply(`❌ Usage: /transfer <amount>\nMinimum: 10 credits\nExample: /transfer 100`);
        return;
    }
    
    if (user.credits < amount) {
        await ctx.reply(`❌ Insufficient Main Wallet balance! You have ${user.credits} credits.`);
        return;
    }
    
    user.credits -= amount;
    user.playWallet = (user.playWallet || 0) + amount;
    
    await ctx.replyWithMarkdown(
        `✅ *TRANSFER COMPLETED* ✅\n\n` +
        `🔄 Transferred: ${amount} credits\n` +
        `💳 Main Wallet: ${user.credits}\n` +
        `🎮 Play Wallet: ${user.playWallet}\n\n` +
        `🎮 Use /play to start playing!`
    );
});

// ============ BALANCE COMMAND ============

bot.command('balance', async (ctx) => {
    const user = getUser(ctx.from.id);
    
    await ctx.replyWithMarkdown(
        `💰 *YOUR BALANCE* 💰\n\n` +
        `💳 Main Wallet: ${user.credits} credits\n` +
        `🎮 Play Wallet: ${user.playWallet} credits\n\n` +
        `💡 Use /transfer to move credits to Play Wallet`
    );
});

// ============ DAILY BONUS ============

bot.command('daily', async (ctx) => {
    const user = getUser(ctx.from.id);
    const today = new Date().toISOString().split('T')[0];
    
    if (user.lastDaily === today) {
        await ctx.reply(`🎁 You already claimed today's bonus! Come back tomorrow.`);
        return;
    }
    
    user.lastDaily = today;
    user.credits += 50;
    
    await ctx.replyWithMarkdown(
        `🎁 *DAILY BONUS!* 🎁\n\n` +
        `✅ +50 credits added to Main Wallet!\n` +
        `💰 New Main Wallet: ${user.credits} credits\n\n` +
        `💡 Use /transfer to move credits to Play Wallet`
    );
});

// ============ DEPOSIT ============

bot.command('deposit', async (ctx) => {
    await ctx.replyWithMarkdown(
        `🏦 *CBE BANK DEPOSIT* 🏦\n\n` +
        `💰 *Bank:* Commercial Bank of Ethiopia (CBE)\n` +
        `📋 *Account Name:* Elias Sisay\n` +
        `🔢 *Account Number:* \`1000555539316\`\n\n` +
        `📝 *Instructions:*\n` +
        `1️⃣ Send amount to above account\n` +
        `2️⃣ Type: /confirm <receipt_number> <phone_number>\n\n` +
        `💡 *Example:* /confirm FT2513001V2G 0912345678\n\n` +
        `⚡ Minimum: 50 ETB\n` +
        `✅ Credits added after admin verification`
    );
});

// ============ AUTOMATIC DEPOSIT VERIFICATION ============

bot.command('confirm', async (ctx) => {
    const args = ctx.message.text.split(' ');
    const receiptNumber = args[1];
    const phoneNumber = args[2];
    const userId = ctx.from.id;
    const username = ctx.from.first_name;
    
    if (!receiptNumber || !phoneNumber) {
        await ctx.replyWithMarkdown(
            `❌ *Usage:* /confirm <receipt_number> <phone_number>\n\n` +
            `📱 *Example:* /confirm FT2513001V2G 0912345678\n\n` +
            `📝 *Instructions:*\n` +
            `1️⃣ Send money to CBE account: 1000555539316\n` +
            `2️⃣ Get your receipt number from CBE Birr app\n` +
            `3️⃣ Type /confirm with your receipt number and phone`
        );
        return;
    }
    
    await ctx.reply(`🔍 Recording your deposit... Please wait.`);
    
    try {
        const response = await axios.post(`${DEPOSIT_VERIFIER_URL}/verify-deposit`, {
            receiptNumber: receiptNumber,
            phoneNumber: phoneNumber,
            userId: userId,
            username: username
        }, {
            headers: { 'Content-Type': 'application/json' },
            timeout: 10000
        });
        
        if (response.data.success) {
            await ctx.replyWithMarkdown(
                `✅ *DEPOSIT RECORDED!* ✅\n\n` +
                `💰 Amount: 100 ETB (pending verification)\n` +
                `📋 Receipt: ${receiptNumber}\n` +
                `📱 Phone: ${phoneNumber}\n\n` +
                `⏳ Admin will verify and add credits shortly.\n` +
                `📞 Contact @Admin for status.`
            );
        } else {
            await ctx.reply(`❌ Failed to record deposit. Please try again.`);
        }
    } catch (error) {
        console.error('Verification error:', error.message);
        await ctx.reply(`❌ Service error. Please contact @Admin for manual verification.`);
    }
});

// ============ ADMIN COMMANDS ============

// Admin: Approve deposit and add credits
bot.command('approve', async (ctx) => {
    if (!isAdmin(ctx.from.id)) {
        await ctx.reply('❌ Unauthorized. Admin only.');
        return;
    }
    
    const args = ctx.message.text.split(' ');
    const receiptNumber = args[1];
    const amount = parseInt(args[2]) || 100;
    
    if (!receiptNumber) {
        await ctx.reply(`❌ Usage: /approve <receipt_number> <amount>\nExample: /approve FT2513001V2G 100`);
        return;
    }
    
    try {
        const response = await axios.post(`${DEPOSIT_VERIFIER_URL}/approve-deposit`, {
            receiptNumber: receiptNumber,
            amount: amount,
            adminKey: ADMIN_KEY
        }, {
            headers: { 'Content-Type': 'application/json' },
            timeout: 10000
        });
        
        if (response.data.success) {
            const deposit = response.data.deposit;
            const user = getUser(deposit.userId);
            user.credits += deposit.approvedAmount;
            
            await ctx.replyWithMarkdown(
                `✅ *DEPOSIT APPROVED!* ✅\n\n` +
                `👤 User: ${deposit.username}\n` +
                `💰 Amount: ${deposit.approvedAmount} ETB\n` +
                `📋 Receipt: ${receiptNumber}\n\n` +
                `💳 Credits added to user's Main Wallet!`
            );
            
            // Notify user
            await bot.telegram.sendMessage(deposit.userId,
                `✅ *DEPOSIT CONFIRMED!* ✅\n\n` +
                `💰 ${deposit.approvedAmount} credits added to your Main Wallet!\n` +
                `💳 New balance: ${user.credits} credits\n\n` +
                `🎮 Use /play to start playing!`
            );
        } else {
            await ctx.reply(`❌ Deposit not found.`);
        }
    } catch (error) {
        console.error('Approval error:', error.message);
        await ctx.reply(`❌ Failed to approve deposit.`);
    }
});

// Admin: View pending deposits
bot.command('pending', async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    
    try {
        const response = await axios.get(`${DEPOSIT_VERIFIER_URL}/pending-deposits`);
        const pending = response.data.pending;
        
        if (pending.length === 0) {
            await ctx.reply(`📭 No pending deposits.`);
            return;
        }
        
        let message = `📋 *PENDING DEPOSITS* 📋\n\n`;
        for (const deposit of pending) {
            message += `👤 ${deposit.username}\n`;
            message += `📋 Receipt: ${deposit.receiptNumber}\n`;
            message += `📱 Phone: ${deposit.phoneNumber}\n`;
            message += `💰 Amount: 100 ETB\n`;
            message += `📝 /approve ${deposit.receiptNumber} 100\n\n`;
        }
        
        await ctx.replyWithMarkdown(message);
    } catch (error) {
        await ctx.reply(`❌ Failed to fetch pending deposits.`);
    }
});

// ============ WITHDRAW ============

bot.command('withdraw', async (ctx) => {
    const args = ctx.message.text.split(' ');
    const amount = parseInt(args[1]);
    const phone = args[2];
    const user = getUser(ctx.from.id);
    
    if (!amount || !phone) {
        await ctx.reply(`❌ Usage: /withdraw <amount> <phone>\nExample: /withdraw 100 0912345678`);
        return;
    }
    
    if (amount < 100) {
        await ctx.reply(`❌ Minimum withdrawal is 100 credits.`);
        return;
    }
    
    if (user.credits < amount) {
        await ctx.reply(`❌ Insufficient balance! You have ${user.credits} credits.`);
        return;
    }
    
    user.credits -= amount;
    
    await ctx.replyWithMarkdown(
        `✅ *WITHDRAWAL REQUEST SENT* ✅\n\n` +
        `💰 Amount: ${amount} ETB\n` +
        `📱 Phone: ${phone}\n` +
        `💳 New Main Wallet: ${user.credits}\n\n` +
        `⏳ You will receive money within 24-48 hours.`
    );
    
    for (const adminId of ADMINS) {
        await bot.telegram.sendMessage(adminId,
            `💵 *WITHDRAWAL*\n👤 ${ctx.from.first_name}\n💰 ${amount} ETB\n📱 ${phone}`
        );
    }
});

// ============ REFERRAL ============

bot.command('referral', async (ctx) => {
    const userId = ctx.from.id;
    const botUsername = ctx.botInfo.username;
    const referralLink = `https://t.me/${botUsername}?start=ref_${userId}`;
    const user = getUser(userId);
    
    await ctx.replyWithMarkdown(
        `👥 *REFERRAL PROGRAM* 👥\n\n` +
        `Share this link with your friends:\n` +
        `\`${referralLink}\`\n\n` +
        `💰 *Rewards:*\n` +
        `• You get 50 credits per referral\n` +
        `• Your friend gets 50 credits\n` +
        `• 10% of friend's first deposit\n\n` +
        `👥 Your referrals: ${user.referrals.length}\n` +
        `💎 Total earned: ${user.referrals.length * 50} credits`
    );
});

// ============ VIP STATUS ============

bot.command('vip', async (ctx) => {
    const user = getUser(ctx.from.id);
    const vip = getVIPLevel(user.credits);
    
    let nextLevel = '';
    if (user.credits < 500) nextLevel = `🥈 SILVER: Need ${500 - user.credits} more`;
    else if (user.credits < 1000) nextLevel = `🥇 GOLD: Need ${1000 - user.credits} more`;
    else if (user.credits < 5000) nextLevel = `💎 PLATINUM: Need ${5000 - user.credits} more`;
    else if (user.credits < 10000) nextLevel = `👑 DIAMOND: Need ${10000 - user.credits} more`;
    else nextLevel = `🏆 LEGEND: MAX LEVEL!`;
    
    await ctx.replyWithMarkdown(
        `👑 *VIP STATUS* 👑\n\n` +
        `Level: *${vip.name}*\n` +
        `Multiplier: *${vip.multiplier}x*\n` +
        `💰 Main Wallet: ${user.credits} credits\n\n` +
        `📈 *Next:* ${nextLevel}\n\n` +
        `✨ *Benefits:* Higher wins, priority withdrawals`
    );
});

// ============ LEADERBOARD ============

bot.command('leaderboard', async (ctx) => {
    const players = [];
    for (const [id, data] of userData) {
        players.push({ id: id, credits: data.credits, wins: data.gamesWon });
    }
    players.sort((a, b) => b.credits - a.credits);
    const top5 = players.slice(0, 5);
    
    let message = `🏆 *LEADERBOARD* 🏆\n\n`;
    for (let i = 0; i < top5.length; i++) {
        const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '📍';
        message += `${medal} Player ${top5[i].id} - ${top5[i].credits} credits (${top5[i].wins} wins)\n`;
    }
    
    await ctx.replyWithMarkdown(message);
});

// ============ STATS ============

bot.command('stats', async (ctx) => {
    const user = getUser(ctx.from.id);
    
    await ctx.replyWithMarkdown(
        `📊 *YOUR STATISTICS* 📊\n\n` +
        `💰 Main Wallet: ${user.credits} credits\n` +
        `🎮 Play Wallet: ${user.playWallet} credits\n` +
        `🎮 Games played: ${user.gamesPlayed}\n` +
        `🏆 Games won: ${user.gamesWon}\n` +
        `💎 Total winnings: ${user.totalWon} credits\n` +
        `📈 Win rate: ${user.gamesPlayed > 0 ? ((user.gamesWon / user.gamesPlayed) * 100).toFixed(1) : 0}%\n` +
        `👥 Referrals: ${user.referrals.length}`
    );
});

// ============ HELP ============

bot.command('help', async (ctx) => {
    await ctx.replyWithMarkdown(
        `📖 *ANTYE BINGO HELP* 📖\n\n` +
        `🎮 *How to Play:*\n` +
        `1️⃣ Transfer credits to Play Wallet: /transfer 50\n` +
        `2️⃣ Open game: /play\n` +
        `3️⃣ Select your lucky number\n` +
        `4️⃣ Game draws numbers every 5 seconds\n` +
        `5️⃣ Get 5 in a row to win BINGO!\n\n` +
        `💰 *Commands:*\n` +
        `/play - Open bingo game\n` +
        `/balance - Check balance\n` +
        `/transfer <amount> - Move credits to Play Wallet\n` +
        `/deposit - Add funds via CBE\n` +
        `/confirm <receipt> <phone> - Record deposit\n` +
        `/withdraw - Withdraw winnings\n` +
        `/daily - Claim daily bonus\n` +
        `/referral - Get referral link\n` +
        `/vip - Check VIP status\n` +
        `/leaderboard - Top players\n` +
        `/stats - Your statistics`
    );
});

// ============ BUTTON HANDLERS ============

bot.action('check_balance', async (ctx) => {
    const user = getUser(ctx.from.id);
    await ctx.editMessageText(
        `💰 *YOUR BALANCE* 💰\n\n` +
        `💳 Main Wallet: ${user.credits} credits\n` +
        `🎮 Play Wallet: ${user.playWallet} credits\n\n` +
        `💡 Use /transfer to move credits to Play Wallet`,
        Markup.inlineKeyboard([[Markup.button.callback('◀️ Back to Menu', 'back_to_menu')]])
    );
});

bot.action('transfer_menu', async (ctx) => {
    await ctx.editMessageText(
        `🔄 *TRANSFER TO PLAY WALLET* 🔄\n\n` +
        `Move credits from Main Wallet to Play Wallet to play games.\n\n` +
        `📝 *Usage:* /transfer <amount>\n` +
        `💡 *Example:* /transfer 100\n\n` +
        `💰 Minimum transfer: 10 credits\n` +
        `✅ No fees for transfers`,
        Markup.inlineKeyboard([[Markup.button.callback('◀️ Back to Menu', 'back_to_menu')]])
    );
});

bot.action('deposit_menu', async (ctx) => {
    await ctx.editMessageText(
        `🏦 *CBE BANK DEPOSIT* 🏦\n\n` +
        `💰 *Bank:* Commercial Bank of Ethiopia (CBE)\n` +
        `📋 *Account Name:* Elias Sisay\n` +
        `🔢 *Account Number:* \`1000555539316\`\n\n` +
        `📝 *Instructions:*\n` +
        `1️⃣ Send amount to above account\n` +
        `2️⃣ Type: /confirm <receipt_number> <phone_number>\n\n` +
        `💡 *Example:* /confirm FT2513001V2G 0912345678\n\n` +
        `⚡ Minimum: 50 ETB\n` +
        `✅ Credits added after admin verification`,
        Markup.inlineKeyboard([[Markup.button.callback('◀️ Back to Menu', 'back_to_menu')]])
    );
});

bot.action('withdraw_menu', async (ctx) => {
    const user = getUser(ctx.from.id);
    await ctx.editMessageText(
        `💵 *WITHDRAWAL* 💵\n\n` +
        `💰 Main Wallet: ${user.credits} credits\n` +
        `💵 Minimum withdrawal: 100 credits\n\n` +
        `📝 *Usage:* /withdraw <amount> <phone>\n` +
        `📱 *Example:* /withdraw 200 0912345678\n\n` +
        `⏳ Processing: 24-48 hours to CBE Birr`,
        Markup.inlineKeyboard([[Markup.button.callback('◀️ Back to Menu', 'back_to_menu')]])
    );
});

bot.action('daily_bonus', async (ctx) => {
    const user = getUser(ctx.from.id);
    const today = new Date().toISOString().split('T')[0];
    
    if (user.lastDaily === today) {
        await ctx.editMessageText(
            `🎁 You already claimed today's bonus! Come back tomorrow.`,
            Markup.inlineKeyboard([[Markup.button.callback('◀️ Back to Menu', 'back_to_menu')]])
        );
        return;
    }
    
    user.lastDaily = today;
    user.credits += 50;
    
    await ctx.editMessageText(
        `🎁 *DAILY BONUS!* 🎁\n\n` +
        `✅ +50 credits added to Main Wallet!\n` +
        `💰 New Main Wallet: ${user.credits} credits\n\n` +
        `💡 Use /transfer to move credits to Play Wallet`,
        Markup.inlineKeyboard([[Markup.button.callback('◀️ Back to Menu', 'back_to_menu')]])
    );
});

bot.action('invite_menu', async (ctx) => {
    const userId = ctx.from.id;
    const botUsername = ctx.botInfo.username;
    const referralLink = `https://t.me/${botUsername}?start=ref_${userId}`;
    const user = getUser(userId);
    
    await ctx.editMessageText(
        `👥 *INVITE FRIENDS* 👥\n\n` +
        `Share this link with your friends:\n` +
        `\`${referralLink}\`\n\n` +
        `💰 *Rewards:*\n` +
        `• You get 50 credits per referral\n` +
        `• Your friend gets 50 credits\n` +
        `• 10% of friend's first deposit\n\n` +
        `👥 Your referrals: ${user.referrals.length}\n` +
        `💎 Total earned: ${user.referrals.length * 50} credits`,
        Markup.inlineKeyboard([[Markup.button.callback('◀️ Back to Menu', 'back_to_menu')]])
    );
});

bot.action('vip_status', async (ctx) => {
    const user = getUser(ctx.from.id);
    const vip = getVIPLevel(user.credits);
    
    let nextLevel = '';
    if (user.credits < 500) nextLevel = `🥈 SILVER: Need ${500 - user.credits} more`;
    else if (user.credits < 1000) nextLevel = `🥇 GOLD: Need ${1000 - user.credits} more`;
    else if (user.credits < 5000) nextLevel = `💎 PLATINUM: Need ${5000 - user.credits} more`;
    else if (user.credits < 10000) nextLevel = `👑 DIAMOND: Need ${10000 - user.credits} more`;
    else nextLevel = `🏆 LEGEND: MAX LEVEL!`;
    
    await ctx.editMessageText(
        `👑 *VIP STATUS* 👑\n\n` +
        `Level: *${vip.name}*\n` +
        `Multiplier: *${vip.multiplier}x*\n` +
        `💰 Main Wallet: ${user.credits} credits\n\n` +
        `📈 *Next:* ${nextLevel}\n\n` +
        `✨ *Benefits:* Higher wins, priority withdrawals`,
        Markup.inlineKeyboard([[Markup.button.callback('◀️ Back to Menu', 'back_to_menu')]])
    );
});

bot.action('leaderboard', async (ctx) => {
    const players = [];
    for (const [id, data] of userData) {
        players.push({ id: id, credits: data.credits, wins: data.gamesWon });
    }
    players.sort((a, b) => b.credits - a.credits);
    const top5 = players.slice(0, 5);
    
    let message = `🏆 *LEADERBOARD* 🏆\n\n`;
    for (let i = 0; i < top5.length; i++) {
        const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '📍';
        message += `${medal} Player ${top5[i].id} - ${top5[i].credits} credits (${top5[i].wins} wins)\n`;
    }
    
    await ctx.editMessageText(message, { parse_mode: 'Markdown' },
        Markup.inlineKeyboard([[Markup.button.callback('◀️ Back to Menu', 'back_to_menu')]])
    );
});

bot.action('stats_menu', async (ctx) => {
    const user = getUser(ctx.from.id);
    
    await ctx.editMessageText(
        `📊 *YOUR STATISTICS* 📊\n\n` +
        `💰 Main Wallet: ${user.credits} credits\n` +
        `🎮 Play Wallet: ${user.playWallet} credits\n` +
        `🎮 Games played: ${user.gamesPlayed}\n` +
        `🏆 Games won: ${user.gamesWon}\n` +
        `💎 Total winnings: ${user.totalWon} credits\n` +
        `📈 Win rate: ${user.gamesPlayed > 0 ? ((user.gamesWon / user.gamesPlayed) * 100).toFixed(1) : 0}%\n` +
        `👥 Referrals: ${user.referrals.length}`,
        Markup.inlineKeyboard([[Markup.button.callback('◀️ Back to Menu', 'back_to_menu')]])
    );
});

bot.action('help_menu', async (ctx) => {
    await ctx.editMessageText(
        `📖 *ANTYE BINGO HELP* 📖\n\n` +
        `🎮 *How to Play:*\n` +
        `1️⃣ Transfer credits to Play Wallet: /transfer 50\n` +
        `2️⃣ Open game: /play\n` +
        `3️⃣ Select your lucky number\n` +
        `4️⃣ Game draws numbers every 5 seconds\n` +
        `5️⃣ Get 5 in a row to win BINGO!\n\n` +
        `💰 *Commands:*\n` +
        `/play - Open bingo game\n` +
        `/balance - Check balance\n` +
        `/transfer <amount> - Move credits to Play Wallet\n` +
        `/deposit - Add funds via CBE\n` +
        `/confirm <receipt> <phone> - Record deposit\n` +
        `/withdraw - Withdraw winnings\n` +
        `/daily - Claim daily bonus\n` +
        `/referral - Get referral link\n` +
        `/vip - Check VIP status\n` +
        `/leaderboard - Top players\n` +
        `/stats - Your statistics`,
        Markup.inlineKeyboard([[Markup.button.callback('◀️ Back to Menu', 'back_to_menu')]])
    );
});

bot.action('back_to_menu', async (ctx) => {
    const user = getUser(ctx.from.id);
    
    await ctx.editMessageText(
        `🎰 *ANTYE BINGO* 🎰\n\n` +
        `Welcome to *Antye Bingo!*\n\n` +
        `👤 User: ${ctx.from.first_name}\n` +
        `💰 Main Wallet: ${user.credits} credits\n` +
        `🎮 Play Wallet: ${user.playWallet} credits\n\n` +
        `📊 *Statistics*\n` +
        `👥 Active Players: ${userData.size}\n` +
        `🎯 Games Played: ${getTotalGamesPlayed()}\n` +
        `🏆 Winners Today: ${getWinnersToday()}\n\n` +
        `*Choose an option:*`,
        Markup.inlineKeyboard([
            [Markup.button.webApp('🎮 PLAY BINGO', `${WEBAPP_URL}?data=${encodeURIComponent(JSON.stringify({ balance: user.playWallet, mainBalance: user.credits }))}`)],
            [Markup.button.callback('💰 Check Balance', 'check_balance')],
            [Markup.button.callback('🔄 Transfer', 'transfer_menu')],
            [Markup.button.callback('🏦 Deposit', 'deposit_menu')],
            [Markup.button.callback('💵 Withdraw', 'withdraw_menu')],
            [Markup.button.callback('🎁 Daily Bonus', 'daily_bonus')],
            [Markup.button.callback('👥 Invite', 'invite_menu')],
            [Markup.button.callback('👑 VIP Status', 'vip_status')],
            [Markup.button.callback('🏆 Leaderboard', 'leaderboard')],
            [Markup.button.callback('📊 Stats', 'stats_menu')],
            [Markup.button.callback('📖 Help', 'help_menu')]
        ])
    );
});

// ============ WEBAPP DATA HANDLER ============

bot.on('web_app_data', async (ctx) => {
    try {
        const data = JSON.parse(ctx.webAppData.data);
        const userId = ctx.from.id;
        const user = getUser(userId);
        
        if (data.action === 'win') {
            user.credits += data.winAmount;
            user.gamesWon++;
            user.totalWon += data.winAmount;
            user.gamesPlayed++;
            user.lastWinDate = new Date().toISOString().split('T')[0];
            
            await ctx.reply(
                `🏆🎉 *CONGRATULATIONS!* 🎉🏆\n\n` +
                `💰 You won ${data.winAmount} credits!\n` +
                `💳 Main Wallet: ${user.credits} credits\n` +
                `🎮 Play Wallet: ${user.playWallet} credits\n\n` +
                `🎮 Use /play to play again!`,
                { parse_mode: 'Markdown' }
            );
        }
    } catch (error) {
        console.error('WebApp error:', error);
    }
});

// ============ ADMIN PANEL ============

bot.command('admin', async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    await ctx.replyWithMarkdown(
        `👑 *ADMIN PANEL* 👑\n\n` +
        `/statsall - Bot statistics\n` +
        `/setjackpot <amount> - Set jackpot\n` +
        `/addcredits <user_id> <amount> - Add credits\n` +
        `/pending - View pending deposits\n` +
        `/approve <receipt> <amount> - Approve deposit`
    );
});

bot.command('addcredits', async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    const args = ctx.message.text.split(' ');
    const userId = parseInt(args[1]);
    const amount = parseInt(args[2]);
    
    if (!userId || !amount) return;
    
    const user = getUser(userId);
    user.credits += amount;
    await ctx.reply(`✅ Added ${amount} credits to user ${userId}`);
    await bot.telegram.sendMessage(userId, `✅ ${amount} credits added! New balance: ${user.credits}`);
});

bot.command('setjackpot', async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    const amount = parseInt(ctx.message.text.split(' ')[1]);
    if (amount) {
        jackpot = amount;
        await ctx.reply(`✅ Jackpot set to ${amount}`);
    }
});

bot.command('statsall', async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    let totalUsers = 0, totalCredits = 0;
    for (const [id, data] of userData) {
        totalUsers++;
        totalCredits += data.credits;
    }
    await ctx.reply(`📊 *STATS*\n👥 Users: ${totalUsers}\n💰 Credits: ${totalCredits}\n🎰 Jackpot: ${jackpot}`, { parse_mode: 'Markdown' });
});

// ============ ERROR HANDLER ============

bot.catch((err, ctx) => {
    console.error('Bot error:', err);
    ctx.reply('❌ Error occurred. Please try again.');
});

// ============ START BOT ============

bot.launch();
console.log('✅ Antye Bingo Bot is running!');
console.log(`🌐 WebApp URL: ${WEBAPP_URL}`);
console.log(`🔗 Deposit Verifier: ${DEPOSIT_VERIFIER_URL}`);
console.log('🎁 Welcome gift: 20 free Play Wallet credits for new users!');
console.log('💰 Automatic deposit verification enabled!');

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));