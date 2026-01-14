class MultiplayerBlackjackGame {
    constructor() {
        this.playerId = null;
        this.ws = null;
        this.roomId = null;
        this.playerName = '';
        this.players = new Map();
        this.currentBalance = 1000;
        this.currentBet = 0;
        this.playerHand = [];
        this.dealerHand = [];
        this.gameState = 'lobby'; // lobby, room, playing, finished
        this.currentPlayerId = null;
        
        this.initializeElements();
        this.connectWebSocket();
        this.attachEventListeners();
    }

    initializeElements() {
        // 大廳?��?
        this.playerNameInput = document.getElementById('playerName');
        this.createRoomBtn = document.getElementById('createRoomBtn');
        this.joinRoomBtn = document.getElementById('joinRoomBtn');
        this.confirmJoinBtn = document.getElementById('confirmJoinBtn');
        this.cancelJoinBtn = document.getElementById('cancelJoinBtn');
        this.roomIdInput = document.getElementById('roomId');
        this.joinRoomForm = document.getElementById('joinRoomForm');

        // ?��??��?
        this.roomScreen = document.getElementById('roomScreen');
        this.roomIdDisplay = document.getElementById('roomIdDisplay');
        this.playersList = document.getElementById('playersList');
        this.leaveRoomBtn = document.getElementById('leaveRoomBtn');
        this.betAmountInput = document.getElementById('betAmount');
        this.placeBetBtn = document.getElementById('placeBetBtn');
        this.balanceDisplay = document.getElementById('balance');
        this.messageDisplay = document.getElementById('message');

        // ?�戲?��?
        this.gameScreen = document.getElementById('gameScreen');
        this.gameRoomIdDisplay = document.getElementById('gameRoomIdDisplay');
        this.connectionStatus = document.getElementById('connectionStatus');
        this.dealerCardsDisplay = document.getElementById('dealerCards');
        this.dealerNameDisplay = document.getElementById('dealerName');
        this.playerCardsDisplay = document.getElementById('playerCards');
        this.dealerPointsDisplay = document.getElementById('dealerPoints');
        this.playerPointsDisplay = document.getElementById('playerPoints');
        this.currentBetDisplay = document.getElementById('currentBet');
        this.playerBalanceDisplay = document.getElementById('playerBalance');
        this.playerSection = document.getElementById('playerSection');
        this.yourTurnBadge = document.getElementById('yourTurn');
        this.hitBtn = document.getElementById('hitBtn');
        this.standBtn = document.getElementById('standBtn');
        this.doubleBtn = document.getElementById('doubleBtn');
        this.foldBtn = document.getElementById('foldBtn');
        this.gameMessage = document.getElementById('gameMessage');
        this.roundResults = document.getElementById('roundResults');
        this.othersPlayersDisplay = document.getElementById('othersPlayers');
        this.turnIndicator = document.getElementById('turnIndicator');
        this.backBtn = document.getElementById('backBtn');
        this.startGameBtn = document.getElementById('startGameBtn');

        // ?�戲大廳
        this.lobbyScreen = document.getElementById('lobbyScreen');
    }

    attachEventListeners() {
        this.createRoomBtn.addEventListener('click', () => this.handleCreateRoom());
        this.joinRoomBtn.addEventListener('click', () => this.toggleJoinRoomForm());
        this.confirmJoinBtn.addEventListener('click', () => this.handleJoinRoom());
        this.cancelJoinBtn.addEventListener('click', () => this.toggleJoinRoomForm());
        this.leaveRoomBtn.addEventListener('click', () => this.handleLeaveRoom());
        this.placeBetBtn.addEventListener('click', () => this.handlePlaceBet());
        this.hitBtn.addEventListener('click', () => this.sendMessage({ type: 'hit' }));
        this.standBtn.addEventListener('click', () => this.sendMessage({ type: 'stand' }));
        this.doubleBtn.addEventListener('click', () => this.sendMessage({ type: 'double' }));
        if (this.backBtn) this.backBtn.addEventListener('click', () => this.handleBack());
        if (this.startGameBtn) this.startGameBtn.addEventListener('click', () => this.sendMessage({ type: 'startGame' }));
        this.foldBtn.addEventListener('click', () => this.sendMessage({ type: 'fold' }));
    }

    connectWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}`;
        
        this.ws = new WebSocket(wsUrl);
        
        this.ws.onmessage = (event) => {
            const message = JSON.parse(event.data);
            this.handleMessage(message);
        };

        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            this.updateConnectionStatus(false);
        };

        this.ws.onclose = () => {
            this.updateConnectionStatus(false);
        };

        this.ws.onopen = () => {
            this.updateConnectionStatus(true);
        };
    }

    handleMessage(message) {
        switch (message.type) {
            case 'connected':
                this.playerId = message.playerId;
                break;

            case 'roomCreated':
                this.roomId = message.roomId;
                this.showRoomScreen();
                this.updatePlayersList(message.players);
                break;

            case 'roomJoined':
                this.roomId = message.roomId;
                this.showRoomScreen();
                this.updatePlayersList(message.players);
                break;

            case 'playerJoined':
                this.updatePlayersList(message.players);
                break;

            case 'playerLeft':
                this.updatePlayersList(message.players);
                break;

            case 'playerBetPlaced':
                this.updatePlayersList(message.players);
                break;

            case 'roundStarted':
                this.showGameScreen();
                this.playerHand = [];
                this.dealerHand = [];
                this.gameMessage.textContent = '?�戲?��?�?;
                this.roundResults.innerHTML = '';
                this.dealerCardsDisplay.innerHTML = '';
                this.playerCardsDisplay.innerHTML = '';
                this.currentPlayerId = message.currentPlayerId || null;
                if (message.dealerName) {
                    this.dealerNameDisplay.textContent = `(${message.dealerName})`;
                } else {
                    this.dealerNameDisplay.textContent = '';
                }
                this.gameState = 'playing';
                
                // 等�?一下�?顯示??
                setTimeout(() => {
                    this.updateGameState(message);
                }, 500);
                break;

            case 'playerAction':
                this.updateGameState(message);
                if (message.action === 'bust') {
                    const p = (message.players || []).find(x => x.playerId === message.playerId);
                    const name = p ? p.playerName : '?�家';
                    this.gameMessage.textContent = `${name} ?��?！`;
                }
                break;

            case 'turnChanged':
                this.currentPlayerId = message.currentPlayerId || null;
                if (message.players) {
                    this.updatePlayersGameState(message.players);
                }
                this.updateTurnIndicator();
                break;

            case 'roundEnd':
                this.displayDealerHand(message.dealerHand);
                this.displayResults(message.results);
                this.disableGameButtons();
                this.gameState = 'finished';
                if (message.players) {
                    this.updatePlayersGameState(message.players);
                }
                break;

            case 'error':
                this.messageDisplay.textContent = '??' + message.message;
                setTimeout(() => {
                    this.messageDisplay.textContent = '';
                }, 3000);
                break;
        }
    }

    sendMessage(message) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(message));
        }
    }

    handleCreateRoom() {
        const playerName = this.playerNameInput.value.trim();
        if (!playerName) {
            alert('請輸?�玩家�?�?);
            return;
        }
        this.playerName = playerName;
        this.sendMessage({
            type: 'createRoom',
            playerName: playerName
        });
    }

    toggleJoinRoomForm() {
        this.joinRoomForm.classList.toggle('hidden');
    }

    handleJoinRoom() {
        const playerName = this.playerNameInput.value.trim();
        const roomId = this.roomIdInput.value.trim();
        if (!playerName) {
            alert('請輸?�玩家�?�?);
            return;
        }
        if (!roomId) {
            alert('請輸?�房?�ID');
            return;
        }
        this.playerName = playerName;
        this.sendMessage({
            type: 'joinRoom',
            roomId: roomId,
            playerName: playerName
        });
        this.joinRoomForm.classList.add('hidden');
    }

    handleLeaveRoom() {
        this.roomId = null;
        this.players.clear();
        this.showLobbyScreen();
    }

    handlePlaceBet() {
        const bet = parseInt(this.betAmountInput.value);
        if (isNaN(bet) || bet < 10) {
            alert('下注?��??��?10??);
            return;
        }
        if (bet > this.currentBalance) {
            alert('下注?��?超�?餘�?');
            return;
        }
        this.currentBet = bet;
        this.currentBalance -= bet;
        this.sendMessage({
            type: 'placeBet',
            bet: bet
        });
        this.placeBetBtn.disabled = true;
        this.betAmountInput.disabled = true;
    }

    updatePlayersList(players) {
        this.players.clear();
        this.playersList.innerHTML = '';

        for (let player of players) {
            this.players.set(player.playerId, player);
            const playerDiv = document.createElement('div');
            playerDiv.className = 'player-item';
            if (player.playerId === this.currentPlayerId) {
                playerDiv.classList.add('current-turn');
            }
            
            let statusText = '準�?�?;
            if (player.status === 'ready') statusText = '已�?�?;
            if (player.status === 'playing') statusText = '?�戲�?;
            if (player.status === 'bust') statusText = '?��?';
            if (player.status === 'stand') statusText = '?��?';

            playerDiv.innerHTML = `
                <div class="name">${player.playerName}${player.playerId === this.playerId ? ' (�?' : ''}</div>
                <div class="balance">餘�?: $${player.balance}</div>
                <div class="status">${statusText}</div>
            `;
            this.playersList.appendChild(playerDiv);
        }

        // ?�新?�己?��?�?
        const myPlayer = players.find(p => p.playerId === this.playerId);
        if (myPlayer) {
            this.balanceDisplay.textContent = myPlayer.balance;
            this.playerBalanceDisplay.textContent = myPlayer.balance;
            this.currentBalance = myPlayer.balance;
        }
        // ?�制?��??��??�用條件：至少�?人�?注�??�?��?注者都??ready
        if (this.startGameBtn) {
            const bettors = players.filter(p => p.bet > 0);
            const allReady = bettors.length > 0 && bettors.every(p => p.status === 'ready' || p.status === 'playing');
            this.startGameBtn.disabled = !allReady;
        }
        this.updateTurnIndicator();
    }

    updateGameState(message) {
        if (message.dealerCard) {
            this.dealerHand = [message.dealerCard];
            this.displayDealerCardBack();
        }

        if (message.players) {
            this.updatePlayersGameState(message.players);
        }
    }

    updatePlayersGameState(players) {
        for (let player of players) {
            if (player.playerId === this.playerId) {
                if (player.hand && player.hand.length > 0) {
                    this.playerHand = player.hand;
                    this.displayCards(this.playerHand, 'playerCards');
                    this.playerPointsDisplay.textContent = player.points;
                    this.currentBetDisplay.textContent = player.bet;
                }
                // ?�身?�?�樣�?
                if (this.playerSection) {
                    this.playerSection.classList.toggle('busted', player.status === 'bust');
                    this.playerSection.classList.toggle('folded', player.status === 'fold');
                }
            }
        }

        // 顯示?��??�家
        this.displayOtherPlayers(players);
        
        // ?�新?�戲?��??�??
        const myPlayer = players.find(p => p.playerId === this.playerId);
        const isMyTurn = this.currentPlayerId === this.playerId && myPlayer && myPlayer.status === 'playing';
        this.hitBtn.disabled = !isMyTurn;
        this.standBtn.disabled = !isMyTurn;
        this.foldBtn.disabled = !isMyTurn;
        this.doubleBtn.disabled = !(isMyTurn && myPlayer.hand && myPlayer.hand.length === 2 && this.currentBalance >= this.currentBet);
    }

    displayOtherPlayers(players) {
        this.othersPlayersDisplay.innerHTML = '';
        
        for (let player of players) {
            if (player.playerId !== this.playerId && player.bet > 0) {
                const playerDiv = document.createElement('div');
                playerDiv.className = 'other-player';
                if (player.playerId === this.currentPlayerId) {
                    playerDiv.classList.add('current-turn');
                }
                if (player.status === 'bust') playerDiv.classList.add('busted');
                if (player.status === 'fold') playerDiv.classList.add('folded');
                
                let statusText = '';
                if (player.status === 'playing') statusText = '?�戲�?..';
                if (player.status === 'stand') statusText = '已�???;
                if (player.status === 'bust') statusText = '?��?!';

                playerDiv.innerHTML = `
                    <div class="name">${player.playerName}</div>
                    <div class="cards" id="cards-${player.playerId}"></div>
                    <p class="points">點數: <span>${this.gameState === 'playing' ? '?' : (player.points || 0)}</span></p>
                    <p class="status-text">下注: $${player.bet}</p>
                    <p class="status-text">${statusText}</p>
                `;
                this.othersPlayersDisplay.appendChild(playerDiv);

                // 顯示?��??�家?��?
                if (player.hand && player.hand.length > 0) {
                    const cardsContainer = playerDiv.querySelector(`#cards-${player.playerId}`);
                    for (let i = 0; i < player.hand.length; i++) {
                        const card = player.hand[i];
                        const cardDiv = document.createElement('div');
                        cardDiv.className = 'card';
                        // ?�戲?��?中�?，其他玩家�?第�?張�??��?（�?家�??�此?�塊�?
                        if (this.gameState === 'playing' && i === 0) {
                            cardDiv.textContent = '?';
                            cardDiv.style.background = '#333';
                            cardDiv.style.color = '#fff';
                        } else {
                            if (card.suit === '?? || card.suit === '??) {
                                cardDiv.classList.add('red');
                            } else {
                                cardDiv.classList.add('black');
                            }
                            cardDiv.textContent = card.value + card.suit;
                        }
                        cardsContainer.appendChild(cardDiv);
                    }
                }
            }
        }
    }

    displayCards(hand, containerId) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';

        for (let card of hand) {
            const cardDiv = document.createElement('div');
            cardDiv.className = 'card';
            if (card.suit === '?? || card.suit === '??) {
                cardDiv.classList.add('red');
            } else {
                cardDiv.classList.add('black');
            }
            cardDiv.textContent = card.value + card.suit;
            container.appendChild(cardDiv);
        }
    }

    displayDealerCardBack() {
        const container = document.getElementById('dealerCards');
        container.innerHTML = '';
        
        const cardDiv = document.createElement('div');
        cardDiv.className = 'card';
        cardDiv.textContent = '?';
        cardDiv.style.background = '#333';
        cardDiv.style.color = '#fff';
        container.appendChild(cardDiv);
    }

    displayDealerHand(hand) {
        this.dealerHand = hand;
        this.displayCards(hand, 'dealerCards');
        
        // 計�??�家點數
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
        while (points > 21 && aces > 0) {
            points -= 10;
            aces--;
        }
        this.dealerPointsDisplay.textContent = points;
    }

    displayResults(results) {
        this.roundResults.innerHTML = '<h3>結�?</h3>';
        
        for (let result of results) {
            const resultDiv = document.createElement('div');
            resultDiv.className = `result-item ${result.outcome}`;
            
            let outcomeText = '';
            switch (result.outcome) {
                case 'win':
                    outcomeText = '???��? - 贏�? $' + result.winAmount;
                    break;
                case 'lose':
                    outcomeText = '??失�? - 輸�? $' + result.bet;
                    break;
                case 'push':
                    outcomeText = '?? 平�? - ?��??�??$' + result.bet;
                    break;
                case 'bust':
                    outcomeText = '?�� ?��? - 輸�? $' + result.bet;
                    break;
            }

            resultDiv.innerHTML = `
                <strong>${result.playerName}</strong><br>
                點數: ${result.points} vs ?�家: ${result.dealerPoints}<br>
                ${outcomeText}
            `;
            this.roundResults.appendChild(resultDiv);
        }

        // 添�??�新?��??��?
        const restartBtn = document.createElement('button');
        restartBtn.className = 'btn btn-primary';
        restartBtn.textContent = '下�?局';
        restartBtn.style.marginTop = '15px';
        restartBtn.onclick = () => this.restartGame();
        this.roundResults.appendChild(restartBtn);
    }

    restartGame() {
        this.playerHand = [];
        this.dealerHand = [];
        this.hitBtn.disabled = true;
        this.standBtn.disabled = true;
        this.doubleBtn.disabled = true;
        this.placeBetBtn.disabled = false;
        this.betAmountInput.disabled = false;
        this.gameMessage.textContent = '';
        this.roundResults.innerHTML = '';
        this.dealerCardsDisplay.innerHTML = '';
        this.playerCardsDisplay.innerHTML = '';
        this.dealerPointsDisplay.textContent = '0';
        this.playerPointsDisplay.textContent = '0';
        this.currentBet = 0;
        this.currentBetDisplay.textContent = '0';
        this.showRoomScreen();
    }

    disableGameButtons() {
        this.hitBtn.disabled = true;
        this.standBtn.disabled = true;
        this.doubleBtn.disabled = true;
        this.foldBtn.disabled = true;
    }

    updateTurnIndicator() {
        if (!this.turnIndicator) return;
        if (!this.currentPlayerId) {
            this.turnIndicator.textContent = '';
            return;
        }
        const p = Array.from(this.players.values()).find(x => x.playerId === this.currentPlayerId);
        const isMe = this.currentPlayerId === this.playerId;
        this.turnIndicator.textContent = p ? `?��??��?�?{p.playerName}` : '';
        if (this.yourTurnBadge) this.yourTurnBadge.style.display = isMe ? 'inline-block' : 'none';
        // 補�?一?��?示�???
        this.gameMessage.textContent = isMe ? '輪到你�?請選?��?�? : (p ? `輪到 ${p.playerName}` : '');
    }

    showLobbyScreen() {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        this.lobbyScreen.classList.add('active');
        this.playerNameInput.value = '';
        this.roomIdInput.value = '';
        if (this.backBtn) this.backBtn.style.display = 'none';
    }

    showRoomScreen() {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        this.roomScreen.classList.add('active');
        this.roomIdDisplay.textContent = this.roomId;
        this.messageDisplay.textContent = '';
        this.placeBetBtn.disabled = false;
        this.betAmountInput.disabled = false;
        if (this.backBtn) this.backBtn.style.display = 'inline-block';
        // ?��?殘�??��??��???
        window.scrollTo({ top: 0, behavior: 'auto' });
    }

    showGameScreen() {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        this.gameScreen.classList.add('active');
        this.gameRoomIdDisplay.textContent = this.roomId;
        if (this.backBtn) this.backBtn.style.display = 'inline-block';
        window.scrollTo({ top: 0, behavior: 'auto' });
    }

    updateConnectionStatus(isConnected) {
        this.connectionStatus.textContent = isConnected ? '已�??' : '已斷�?;
        this.connectionStatus.className = isConnected ? 'status-connected' : 'status-disconnected';
    }

    handleBack() {
        // ?�斷?��?顯示?�面
        if (this.gameScreen.classList.contains('active')) {
            this.showRoomScreen();
        } else if (this.roomScreen.classList.contains('active')) {
            this.handleLeaveRoom();
        }
    }
}

// 初始化遊戲
window.addEventListener('DOMContentLoaded', () => {
    new MultiplayerBlackjackGame();
});
