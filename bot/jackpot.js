// jackpot.js - Progressive Jackpot System
// Add to index.js

let jackpot = 1000;
let lastJackpotWinner = null;

// Jackpot command
bot.command('jackpot', async (ctx) => {
    await ctx.replyWithMarkdown(
        `💰 *PROGRESSIVE JACKPOT* 💰\n\n` +
        `🎯 Current Jackpot: *${jackpot} CREDITS* 🎯\n\n` +
        `🏆 Last Winner: ${lastJackpotWinner || 'None'}\n\n` +
        `💡 Each bingo win adds 10% to jackpot!\n` +
        `🌟 Get BLACKOUT (full card) to win JACKPOT!`
    );
});

// Add to jackpot when someone wins
function addToJackpot(amount) {
    jackpot += Math.floor(amount * 0.1);
}

// Win jackpot on blackout
function winJackpot(userId) {
    const winAmount = jackpot;
    jackpot = 1000; // Reset jackpot
    lastJackpotWinner = userId;
    return winAmount;
}