const express = require('express');
const path = require('path');
const app = express();
const PORT = 3001;

app.use(express.static(__dirname));
app.use(express.json());

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.post('/webhook', (req, res) => {
    console.log('Webhook received:', req.body);
    res.json({ status: 'ok' });
});

app.listen(PORT, () => {
    console.log(`🎮 Win Bingo WebApp running at http://localhost:${PORT}`);
    console.log(`📱 Open in browser: http://localhost:${PORT}`);
});