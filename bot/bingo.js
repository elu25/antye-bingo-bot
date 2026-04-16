class BingoGame {
    constructor(betAmount) {
        this.betAmount = betAmount;
        this.card = this.generateCard();
        this.marked = this.initMarked();
        this.drawnNumbers = [];
        this.gameOver = false;
        this.won = false;
        this.winAmount = 0;
    }

    generateCard() {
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

    initMarked() {
        const m = Array(5).fill().map(() => Array(5).fill(false));
        m[2][2] = true;
        return m;
    }

    drawNumber() {
        const available = [];
        for(let i=1;i<=75;i++) if(!this.drawnNumbers.includes(i)) available.push(i);
        if(available.length===0) return null;
        const num = available[Math.floor(Math.random()*available.length)];
        this.drawnNumbers.push(num);
        this.markNumber(num);
        return num;
    }

    markNumber(num) {
        for(let r=0;r<5;r++) {
            for(let c=0;c<5;c++) {
                if(this.card[r][c] === num && !this.marked[r][c]) {
                    this.marked[r][c] = true;
                }
            }
        }
    }

    checkBingo() {
        for(let r=0;r<5;r++) {
            let win=true;
            for(let c=0;c<5;c++) if(!this.marked[r][c]) {win=false;break;}
            if(win) return true;
        }
        for(let c=0;c<5;c++) {
            let win=true;
            for(let r=0;r<5;r++) if(!this.marked[r][c]) {win=false;break;}
            if(win) return true;
        }
        let d1=true,d2=true;
        for(let i=0;i<5;i++) {
            if(!this.marked[i][i]) d1=false;
            if(!this.marked[i][4-i]) d2=false;
        }
        return d1||d2;
    }

    claimBingo() {
        if(this.checkBingo()) {
            this.gameOver = true;
            this.won = true;
            this.winAmount = this.betAmount * 2;
            return true;
        }
        return false;
    }

    formatCard() {
        let display = '🎯 *YOUR BINGO CARD* 🎯\n\n';
        display += '` B   I   N   G   O `\n';
        display += '─────────────────\n';
        for(let r=0;r<5;r++) {
            let row = '';
            for(let c=0;c<5;c++) {
                let val = this.card[r][c];
                if(val === 'FREE') val = '⭐';
                let str = val.toString().padStart(2);
                if(this.marked[r][c]) str = `✓${str}✓`;
                else str = ` ${str} `;
                row += str + ' ';
            }
            display += '`' + row + '`\n';
        }
        return display;
    }
}

module.exports = BingoGame;