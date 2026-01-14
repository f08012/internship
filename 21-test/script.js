class BlackjackGame {
    constructor() {
        this.deck = [];
        this.playerHand = [];
        this.dealerHand = [];
        this.balance = 1000;
        this.currentBet = 50;
        this.gameState = 'idle'; // idle, playing, dealerTurn, finished
        this.doubled = false;
        
        this.initializeElements();
        this.attachEventListeners();
        this.updateBalance();
    }

    initializeElements() {
        this.startBtn = document.getElementById('startBtn');
        this.hitBtn = document.getElementById('hitBtn');
        this.standBtn = document.getElementById('standBtn');
        this.doubleBtn = document.getElementById('doubleBtn');
        this.betInput = document.getElementById('bet');
        this.balanceDisplay = document.getElementById('balance');
        this.messageElement = document.getElementById('message');
        this.resultMessageElement = document.getElementById('resultMessage');
        this.dealerCardsDisplay = document.getElementById('dealerCards');
        this.playerCardsDisplay = document.getElementById('playerCards');
        this.dealerPointsDisplay = document.getElementById('dealerPoints');
        this.playerPointsDisplay = document.getElementById('playerPoints');
    }

    attachEventListeners() {
        this.startBtn.addEventListener('click', () => this.startGame());
        this.hitBtn.addEventListener('click', () => this.hit('player'));
        this.standBtn.addEventListener('click', () => this.stand());
        this.doubleBtn.addEventListener('click', () => this.double());
    }

    // 生成牌組
    createDeck() {
        const suits = ['♠', '♥', '♦', '♣'];
        const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
        this.deck = [];

        for (let suit of suits) {
            for (let value of values) {
                this.deck.push({ value, suit });
            }
        }

        // 洗牌
        for (let i = this.deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
        }
    }

    // 發牌
    dealCard() {
        if (this.deck.length < 10) {
            this.createDeck();
        }
        return this.deck.pop();
    }

    // 計算牌點
    calculatePoints(hand) {
        let points = 0;
        let aces = 0;

        for (let card of hand) {
            if (card.value === 'A') {
                aces++;
                points += 11;
            } else if (['J', 'Q', 'K'].includes(card.value)) {
                points += 10;
            } else {
                points += parseInt(card.value);
            }
        }

        // 調整A的點數
        while (points > 21 && aces > 0) {
            points -= 10;
            aces--;
        }

        return points;
    }

    // 檢查是否爆牌
    isBusted(hand) {
        return this.calculatePoints(hand) > 21;
    }

    // 檢查黑傑克 (21點)
    isBlackjack(hand) {
        return hand.length === 2 && this.calculatePoints(hand) === 21;
    }

    // 顯示牌
    displayCards(hand, containerId, hideFirst = false) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';

        hand.forEach((card, index) => {
            if (hideFirst && index === 0) {
                const cardDiv = document.createElement('div');
                cardDiv.className = 'card';
                cardDiv.textContent = '?';
                cardDiv.style.background = '#333';
                cardDiv.style.color = '#fff';
                container.appendChild(cardDiv);
            } else {
                const cardDiv = document.createElement('div');
                cardDiv.className = 'card';
                if (card.suit === '♥' || card.suit === '♦') {
                    cardDiv.classList.add('red');
                } else {
                    cardDiv.classList.add('black');
                }
                cardDiv.textContent = card.value + card.suit;
                container.appendChild(cardDiv);
            }
        });
    }

    // 開始遊戲
    startGame() {
        // 驗證下注金額
        const bet = parseInt(this.betInput.value);
        if (isNaN(bet) || bet < 10) {
            this.showMessage('下注金額至少10元', false);
            return;
        }
        if (bet > this.balance) {
            this.showMessage('下注金額超過餘額', false);
            return;
        }

        this.currentBet = bet;
        this.doubled = false;
        this.gameState = 'playing';
        this.messageElement.textContent = '';
        this.resultMessageElement.textContent = '';

        // 初始化
        this.playerHand = [];
        this.dealerHand = [];
        this.createDeck();

        // 發初始牌
        this.playerHand.push(this.dealCard());
        this.dealerHand.push(this.dealCard());
        this.playerHand.push(this.dealCard());
        this.dealerHand.push(this.dealCard());

        // 顯示牌
        this.displayCards(this.playerHand, 'playerCards');
        this.displayCards(this.dealerHand, 'dealerCards', true);

        // 更新點數
        this.updatePoints();

        // 檢查黑傑克
        if (this.isBlackjack(this.playerHand) && this.isBlackjack(this.dealerHand)) {
            this.displayCards(this.dealerHand, 'dealerCards');
            this.showResult('平局！雙方都是21點', 'draw');
            this.balance += this.currentBet;
            this.endGame();
            return;
        }

        if (this.isBlackjack(this.playerHand)) {
            this.displayCards(this.dealerHand, 'dealerCards');
            this.showResult('黑傑克！您贏了！', 'win');
            this.balance += Math.floor(this.currentBet * 1.5);
            this.endGame();
            return;
        }

        if (this.isBlackjack(this.dealerHand)) {
            this.displayCards(this.dealerHand, 'dealerCards');
            this.showResult('莊家黑傑克！您輸了', 'lose');
            this.balance -= this.currentBet;
            this.endGame();
            return;
        }

        // 更新按鈕狀態
        this.updateButtons();
    }

    // 要牌
    hit(player) {
        if (player === 'player') {
            this.playerHand.push(this.dealCard());
            this.displayCards(this.playerHand, 'playerCards');
            this.updatePoints();

            if (this.isBusted(this.playerHand)) {
                this.showResult('爆牌！您輸了', 'lose');
                this.balance -= this.currentBet;
                this.endGame();
                return;
            }

            // 如果雙倍下注後要牌，停止
            if (this.doubled) {
                this.dealerTurn();
                return;
            }
        } else {
            this.dealerHand.push(this.dealCard());
            this.displayCards(this.dealerHand, 'dealerCards');
            this.updatePoints();
        }
    }

    // 停牌
    stand() {
        this.dealerTurn();
    }

    // 雙倍下注
    double() {
        if (this.balance < this.currentBet) {
            this.showMessage('餘額不足以進行雙倍下注', false);
            return;
        }

        this.balance -= this.currentBet;
        this.currentBet *= 2;
        this.doubled = true;
        this.updateBalance();
        this.hit('player');
    }

    // 莊家回合
    dealerTurn() {
        this.gameState = 'dealerTurn';
        this.hitBtn.disabled = true;
        this.standBtn.disabled = true;
        this.doubleBtn.disabled = true;

        // 翻開莊家的第一張牌
        this.displayCards(this.dealerHand, 'dealerCards');

        // 延遲莊家操作
        setTimeout(() => {
            while (this.calculatePoints(this.dealerHand) < 17) {
                this.hit('dealer');
            }

            // 判斷結果
            this.determineWinner();
        }, 1000);
    }

    // 判斷勝負
    determineWinner() {
        const playerPoints = this.calculatePoints(this.playerHand);
        const dealerPoints = this.calculatePoints(this.dealerHand);

        if (this.isBusted(this.dealerHand)) {
            this.showResult('莊家爆牌！您贏了！', 'win');
            this.balance += this.currentBet * 2;
        } else if (playerPoints > dealerPoints) {
            this.showResult('您點數更高！您贏了！', 'win');
            this.balance += this.currentBet * 2;
        } else if (playerPoints < dealerPoints) {
            this.showResult('莊家點數更高！您輸了', 'lose');
        } else {
            this.showResult('平局！', 'draw');
            this.balance += this.currentBet;
        }

        this.endGame();
    }

    // 更新點數顯示
    updatePoints() {
        this.playerPointsDisplay.textContent = this.calculatePoints(this.playerHand);
        this.dealerPointsDisplay.textContent = this.calculatePoints(this.dealerHand);
    }

    // 更新按鈕狀態
    updateButtons() {
        this.startBtn.disabled = true;
        this.hitBtn.disabled = false;
        this.standBtn.disabled = false;

        // 檢查雙倍下注的條件
        if (this.playerHand.length === 2 && this.balance >= this.currentBet && !this.doubled) {
            this.doubleBtn.disabled = false;
        } else {
            this.doubleBtn.disabled = true;
        }
    }

    // 結束遊戲
    endGame() {
        this.gameState = 'finished';
        this.startBtn.disabled = false;
        this.hitBtn.disabled = true;
        this.standBtn.disabled = true;
        this.doubleBtn.disabled = true;
        this.updateBalance();

        if (this.balance === 0) {
            this.showMessage('遊戲結束！您已輸完所有籌碼', false);
        }
    }

    // 更新餘額顯示
    updateBalance() {
        this.balanceDisplay.textContent = this.balance;
        
        // 檢查下注金額是否超過餘額
        const maxBet = Math.min(1000, this.balance);
        this.betInput.max = maxBet;
        
        if (parseInt(this.betInput.value) > maxBet) {
            this.betInput.value = maxBet;
        }
    }

    // 顯示訊息
    showMessage(message, isError = true) {
        this.messageElement.textContent = message;
    }

    // 顯示結果
    showResult(message, type) {
        this.resultMessageElement.textContent = message;
        this.resultMessageElement.className = type;
    }
}

// 初始化遊戲
window.addEventListener('DOMContentLoaded', () => {
    new BlackjackGame();
});
