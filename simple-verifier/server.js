const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3003;

app.use(cors());
app.use(express.json());

console.log('🚀 WIN BINGO - Automatic Deposit Verifier');
console.log('=========================================');

// Verification endpoint
app.post('/verify-cbebirr', async (req, res) => {
    const { receiptNumber, phoneNumber } = req.body;
    
    console.log(`\n📝 Verification Request:`);
    console.log(`   Receipt: ${receiptNumber}`);
    console.log(`   Phone: ${phoneNumber}`);
    console.log(`   Time: ${new Date().toLocaleString()}`);
    
    // For demo/development - always returns success
    // In production, replace with actual CBE API call
    res.json({
        status: 'success',
        verified: true,
        amount: 100,
        receiptNumber: receiptNumber,
        phoneNumber: phoneNumber,
        message: 'Payment verified successfully'
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'ok', 
        timestamp: new Date().toISOString(),
        service: 'WIN BINGO Verifier'
    });
});

app.listen(PORT, () => {
    console.log(`\n✅ Verifier API running on port ${PORT}`);
    console.log(`📍 Endpoint: http://localhost:${PORT}/verify-cbebirr`);
    console.log(`📍 Health: http://localhost:${PORT}/health`);
    console.log('\n💡 Waiting for deposit confirmations...\n');
});