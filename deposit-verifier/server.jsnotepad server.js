const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3004;

app.use(cors());
app.use(express.json());

console.log('💰 ANTYE BINGO - Deposit Verifier');
console.log('================================');

// Store pending deposits (in production, use database)
const pendingDeposits = new Map();

// Verification endpoint
app.post('/verify-deposit', async (req, res) => {
    const { receiptNumber, phoneNumber, userId, username } = req.body;
    
    console.log(`\n📝 Deposit Verification Request:`);
    console.log(`   User: ${username} (${userId})`);
    console.log(`   Receipt: ${receiptNumber}`);
    console.log(`   Phone: ${phoneNumber}`);
    console.log(`   Time: ${new Date().toLocaleString()}`);
    
    // Store pending deposit for admin review
    pendingDeposits.set(receiptNumber, {
        userId,
        username,
        phoneNumber,
        receiptNumber,
        amount: 100, // Default amount, admin can adjust
        status: 'pending',
        timestamp: Date.now()
    });
    
    // Notify admin (you) via console
    console.log(`\n⚠️ ADMIN ACTION REQUIRED:`);
    console.log(`   User ${username} deposited 100 ETB`);
    console.log(`   Receipt: ${receiptNumber}`);
    console.log(`   Phone: ${phoneNumber}`);
    console.log(`   Run: /approve ${receiptNumber} to add credits`);
    
    res.json({
        success: true,
        message: 'Deposit recorded. Admin will verify and add credits.',
        pendingId: receiptNumber
    });
});

// Admin endpoint to approve deposit
app.post('/approve-deposit', async (req, res) => {
    const { receiptNumber, amount, adminKey } = req.body;
    
    // Simple admin key (change this to something secure)
    if (adminKey !== 'ANTYE_ADMIN_2024') {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const deposit = pendingDeposits.get(receiptNumber);
    if (!deposit) {
        return res.status(404).json({ error: 'Deposit not found' });
    }
    
    deposit.status = 'approved';
    deposit.approvedAmount = amount || deposit.amount;
    
    res.json({
        success: true,
        deposit: deposit
    });
});

// Get pending deposits (admin)
app.get('/pending-deposits', async (req, res) => {
    const pending = [];
    for (const [key, value] of pendingDeposits) {
        if (value.status === 'pending') {
            pending.push(value);
        }
    }
    res.json({ pending });
});

// Health check
app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        service: 'ANTYE BINGO Deposit Verifier',
        pendingCount: pendingDeposits.size
    });
});

app.listen(PORT, () => {
    console.log(`\n✅ Deposit Verifier running on port ${PORT}`);
    console.log(`📍 Endpoint: http://localhost:${PORT}/verify-deposit`);
    console.log(`📍 Admin: http://localhost:${PORT}/pending-deposits`);
    console.log('\n💡 Waiting for deposit confirmations...\n');
});