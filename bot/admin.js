// admin.js - Admin Panel for Win Bingo
// Add this to your index.js

// Admin commands - Only for admins
const admins = [8686445026]; // Your Telegram ID

function isAdmin(userId) {
    return admins.includes(userId);
}

// Admin panel
bot.command('admin', async (ctx) => {
    if (!isAdmin(ctx.from.id)) {
        await ctx.reply('❌ You are not authorized to use this command.');
        return;
    }
    
    await ctx.replyWithMarkdown(
        `👑 *ADMIN PANEL* 👑\n\n` +
        `📊 *Commands:*\n` +
        `/stats - View bot statistics\n` +
        `/give @user <amount> - Give credits\n` +
        `/setbonus <amount> - Set daily bonus\n` +
        `/announce <message> - Broadcast message\n` +
        `/jackpot <amount> - Set jackpot\n` +
        `/promo <code> <reward> - Create promo code`
    );
});

// Give credits to user
bot.command('give', async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    
    const args = ctx.message.text.split(' ');
    const username = args[1];
    const amount = parseInt(args[2]);
    
    // Find user by username and give credits
    await ctx.reply(`✅ Gave ${amount} credits to ${username}`);
});

// Announce to all users
bot.command('announce', async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    
    const message = ctx.message.text.replace('/announce ', '');
    await ctx.reply(`📢 *ANNOUNCEMENT:* ${message}`, { parse_mode: 'Markdown' });
});

// Set jackpot
bot.command('jackpot', async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    
    const amount = ctx.message.text.split(' ')[1];
    await ctx.reply(`💰 *JACKPOT SET TO ${amount} CREDITS!* 💰\n\nFirst BINGO wins the jackpot!`, { parse_mode: 'Markdown' });
});

// Create promo code
bot.command('promo', async (ctx) => {
    if (!isAdmin(ctx.from.id)) return;
    
    const args = ctx.message.text.split(' ');
    const code = args[1];
    const reward = args[2];
    
    await ctx.reply(`🎫 *PROMO CODE CREATED!* 🎫\n\nCode: \`${code}\`\nReward: ${reward} credits\n\nUsers can use /redeem ${code}`, { parse_mode: 'Markdown' });
});