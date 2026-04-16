// card-generator.js - Generate 600 unique bingo cards
const fs = require('fs');

// 75-Ball Bingo Ranges
const COLUMNS = {
    B: { min: 1, max: 15 },
    I: { min: 16, max: 30 },
    N: { min: 31, max: 45 },
    G: { min: 46, max: 60 },
    O: { min: 61, max: 75 }
};

// Generate a card using seed (card ID)
function generateCard(cardId) {
    // Use cardId as seed for reproducibility
    let seed = cardId;
    
    function seededRandom() {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
    }
    
    function getRandomNumbers(min, max, count) {
        const numbers = [];
        const total = max - min + 1;
        const used = new Array(total).fill(false);
        
        for (let i = 0; i < count; i++) {
            let index;
            do {
                index = Math.floor(seededRandom() * total);
            } while (used[index]);
            used[index] = true;
            numbers.push(min + index);
        }
        return numbers.sort((a, b) => a - b);
    }
    
    const card = {
        id: cardId,
        B: getRandomNumbers(COLUMNS.B.min, COLUMNS.B.max, 5),
        I: getRandomNumbers(COLUMNS.I.min, COLUMNS.I.max, 5),
        N: getRandomNumbers(COLUMNS.N.min, COLUMNS.N.max, 4), // Only 4, center is FREE
        G: getRandomNumbers(COLUMNS.G.min, COLUMNS.G.max, 5),
        O: getRandomNumbers(COLUMNS.O.min, COLUMNS.O.max, 5)
    };
    
    return card;
}

// Generate all 600 cards
function generateAllCards() {
    const cards = [];
    const cardStrings = new Set();
    let duplicates = 0;
    
    for (let i = 1; i <= 600; i++) {
        const card = generateCard(i);
        const cardString = JSON.stringify(card);
        
        if (cardStrings.has(cardString)) {
            duplicates++;
            console.log(`⚠️ Duplicate found for card ${i}`);
        } else {
            cardStrings.add(cardString);
            cards.push(card);
        }
    }
    
    console.log(`✅ Generated ${cards.length} unique cards`);
    console.log(`⚠️ Duplicates: ${duplicates}`);
    
    return cards;
}

// Save cards to JSON file
const allCards = generateAllCards();
fs.writeFileSync('bingo-cards.json', JSON.stringify(allCards, null, 2));
console.log('📁 Saved to bingo-cards.json');

module.exports = { generateCard, generateAllCards, COLUMNS };