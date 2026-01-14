const express = require('express');
const WebSocket = require('ws');
const http = require('http');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// 靜態文件服務
app.use(express.static(path.join(__dirname)));

// 存儲遊戲房間和玩家
const rooms = new Map();
const players = new Map();

class GameRoom {
    constructor(roomId, hostId) {
        this.roomId = roomId;
        this.hostId = hostId;
        this.players = new Map();
        this.gameState = 'waiting'; // waiting, playing, finished
        this.deck = [];
        this.currentPlayerIndex = 0;
        this.dealerHand = [];
        this.roundBets = new Map();
        this.playerActions = new Map();
        this.turnOrder = [];
        this.currentPlayerId = null;
        this.dealerIsPlayer = false;
        this.dealerPlayerId = null;
    }

    addPlayer(playerId, playerName, balance) {
        if (this.players.size >= 6) {
            return false; // 最多6個玩家
        }
        this.players.set(playerId, {
            playerId,
            playerName,
            balance,
            hand: [],
            bet: 0,
            status: 'waiting', // waiting, playing, stand, bust
            points: 0
        });
        return true;
    }

    removePlayer(playerId) {
        this.players.delete(playerId);
        if (this.players.size === 0) {
            return true; // 房間應該關閉
        }
        if (this.hostId === playerId && this.players.size > 0) {
            this.hostId = Array.from(this.players.keys())[0];
        }
        return false;
    }

    isReadyToStart() {
        if (this.players.size < 1) return false;
        return Array.from(this.players.values()).every(p => p.status === 'ready' || p.status === 'betting');
    }

    resetRound() {
        this.deck = [];
        this.dealerHand = [];
        this.roundBets.clear();
        this.playerActions.clear();
        this.currentPlayerIndex = 0;
        this.turnOrder = [];
        this.currentPlayerId = null;
        this.dealerIsPlayer = false;
        this.dealerPlayerId = null;
        
        // 重置玩家狀態
        for (let player of this.players.values()) {
            player.hand = [];
            player.bet = 0;
            player.status = 'waiting';
            player.points = 0;
        }
    }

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

    dealCard() {
        if (this.deck.length < 10) {
            this.createDeck();
        }
        return this.deck.pop();
    }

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

        while (points > 21 && aces > 0) {
            points -= 10;
            aces--;
        }

        return points;
    }

    isBusted(hand) {
        return this.calculatePoints(hand) > 21;
    }

    isBlackjack(hand) {
        return hand.length === 2 && this.calculatePoints(hand) === 21;
    }
}

// WebSocket 連接處理
wss.on('connection', (ws) => {
    const playerId = uuidv4();
    let currentRoom = null;
    let playerName = '';

    ws.on('message', (data) => {
        try {
            const message = JSON.parse(data);
            handleMessage(ws, playerId, message, (room) => currentRoom = room, (room) => currentRoom, (name) => playerName = name);
        } catch (error) {
            console.error('Message error:', error);
        }
    });

    ws.on('close', () => {
        if (currentRoom) {
            // 如果遊戲正在進行中，不刪除玩家，允許重連
            if (currentRoom.gameState === 'playing' || currentRoom.gameState === 'dealerTurn' || currentRoom.gameState === 'finished') {
                console.log(`Player ${playerId} disconnected during game, allowing reconnect`);
                // 標記為離線但保留在房間中
                const player = currentRoom.players.get(playerId);
                if (player) {
                    player.disconnected = true;
                }
            } else {
                // 遊戲未開始時正常移除玩家
                const shouldRemoveRoom = currentRoom.removePlayer(playerId);
                if (shouldRemoveRoom) {
                    rooms.delete(currentRoom.roomId);
                } else {
                    broadcastToRoom(currentRoom.roomId, {
                        type: 'playerLeft',
                        playerId: playerId,
                        players: Array.from(currentRoom.players.values())
                    });
                }
                players.delete(playerId);
            }
        } else {
            players.delete(playerId);
        }
    });

    // 發送玩家ID
    ws.send(JSON.stringify({ type: 'connected', playerId }));
});

function handleMessage(ws, playerId, message, setRoom, getRoom, setName) {
    switch (message.type) {
        case 'createRoom':
            {
                const roomId = uuidv4().slice(0, 8);
                const room = new GameRoom(roomId, playerId);
                room.addPlayer(playerId, message.playerName, 1000);
                rooms.set(roomId, room);
                players.set(playerId, { ws, roomId });
                setName(message.playerName);
                setRoom(room);
                
                ws.send(JSON.stringify({
                    type: 'roomCreated',
                    roomId,
                    players: Array.from(room.players.values())
                }));
            }
            break;

        case 'joinRoom':
            {
                const room = rooms.get(message.roomId);
                if (!room) {
                    ws.send(JSON.stringify({ type: 'error', message: '房間不存在' }));
                    return;
                }
                
                // 檢查玩家是否已在房間中（重連情況）
                const existingPlayer = room.players.get(playerId);
                if (existingPlayer) {
                    // 重連：更新 WebSocket 並移除離線標記
                    console.log(`Player ${playerId} reconnected to room ${message.roomId}`);
                    existingPlayer.disconnected = false;
                    players.set(playerId, { ws, roomId: message.roomId });
                    setName(existingPlayer.playerName);
                    setRoom(room);
                } else {
                    // 新加入
                    const success = room.addPlayer(playerId, message.playerName, 1000);
                    if (!success) {
                        ws.send(JSON.stringify({ type: 'error', message: '房間已滿' }));
                        return;
                    }
                    players.set(playerId, { ws, roomId: message.roomId });
                    setName(message.playerName);
                    setRoom(room);
                }

                ws.send(JSON.stringify({
                    type: 'roomJoined',
                    roomId: message.roomId,
                    players: Array.from(room.players.values())
                }));

                broadcastToRoom(message.roomId, {
                    type: 'playerJoined',
                    players: Array.from(room.players.values())
                });
            }
            break;

        case 'placeBet':
            {
                const room = getRoom();
                if (!room) return;

                const player = room.players.get(playerId);
                if (player && message.bet > 0 && message.bet <= player.balance) {
                    // 如果之後會指定玩家做莊家，阻擋莊家下注
                    if (room.dealerIsPlayer && room.dealerPlayerId === playerId) {
                        ws.send(JSON.stringify({ type: 'error', message: '莊家不可下注' }));
                        return;
                    }
                    player.bet = message.bet;
                    player.status = 'ready';
                    room.roundBets.set(playerId, message.bet);

                    broadcastToRoom(room.roomId, {
                        type: 'playerBetPlaced',
                        playerId,
                        bet: message.bet,
                        players: Array.from(room.players.values())
                    });

                    // 所有人下注後由房主按「開始遊戲」觸發，不再自動開始
                }
            }
            break;

        case 'startGame':
            {
                const room = getRoom();
                if (!room) return;
                if (playerId !== room.hostId) {
                    ws.send(JSON.stringify({ type: 'error', message: '只有房主可以開始遊戲' }));
                    return;
                }
                const participants = Array.from(room.players.values()).filter(p => p.bet > 0 && (!room.dealerIsPlayer || p.playerId !== room.dealerPlayerId));
                if (participants.length === 0) {
                    ws.send(JSON.stringify({ type: 'error', message: '至少需要一位玩家下注' }));
                    return;
                }
                const allReady = participants.every(p => p.status === 'ready');
                if (!allReady) {
                    ws.send(JSON.stringify({ type: 'error', message: '尚有玩家未完成下注' }));
                    return;
                }
                startRound(room);
            }
            break;

        case 'hit':
            {
                const room = getRoom();
                if (!room || room.gameState !== 'playing') return;

                const player = room.players.get(playerId);
                if (player) {
                    if (room.currentPlayerId !== playerId) {
                        ws.send(JSON.stringify({ type: 'error', message: '尚未輪到你' }));
                        return;
                    }
                    const card = room.dealCard();
                    player.hand.push(card);
                    player.points = room.calculatePoints(player.hand);

                    if (room.isBusted(player.hand)) {
                        player.status = 'bust';
                        broadcastToRoom(room.roomId, {
                            type: 'playerAction',
                            playerId,
                            action: 'bust',
                            hand: player.hand,
                            points: player.points,
                            players: Array.from(room.players.values())
                        });
                        advanceTurn(room);
                    } else {
                        broadcastToRoom(room.roomId, {
                            type: 'playerAction',
                            playerId,
                            action: 'hit',
                            hand: player.hand,
                            points: player.points,
                            players: Array.from(room.players.values())
                        });
                    }
                }
            }
            break;

        case 'stand':
            {
                const room = getRoom();
                if (!room || room.gameState !== 'playing') return;

                const player = room.players.get(playerId);
                if (player) {
                    if (room.currentPlayerId !== playerId) {
                        ws.send(JSON.stringify({ type: 'error', message: '尚未輪到你' }));
                        return;
                    }
                    player.status = 'stand';
                    broadcastToRoom(room.roomId, {
                        type: 'playerAction',
                        playerId,
                        action: 'stand',
                        players: Array.from(room.players.values())
                    });
                    advanceTurn(room);
                }
            }
            break;

        case 'double':
            {
                const room = getRoom();
                if (!room || room.gameState !== 'playing') return;

                const player = room.players.get(playerId);
                if (player && player.hand.length === 2 && player.balance >= player.bet) {
                    if (room.currentPlayerId !== playerId) {
                        ws.send(JSON.stringify({ type: 'error', message: '尚未輪到你' }));
                        return;
                    }
                    player.balance -= player.bet;
                    player.bet *= 2;
                    const card = room.dealCard();
                    player.hand.push(card);
                    player.points = room.calculatePoints(player.hand);
                    player.status = 'stand'; // 雙倍後自動停牌

                    if (room.isBusted(player.hand)) {
                        player.status = 'bust';
                    }

                    broadcastToRoom(room.roomId, {
                        type: 'playerAction',
                        playerId,
                        action: 'double',
                        hand: player.hand,
                        points: player.points,
                        players: Array.from(room.players.values())
                    });
                    advanceTurn(room);
                }
            }
            break;

        case 'fold':
            {
                const room = getRoom();
                if (!room || room.gameState !== 'playing') return;
                const player = room.players.get(playerId);
                if (player) {
                    if (room.currentPlayerId !== playerId) {
                        ws.send(JSON.stringify({ type: 'error', message: '尚未輪到你' }));
                        return;
                    }
                    player.status = 'fold';
                    broadcastToRoom(room.roomId, {
                        type: 'playerAction',
                        playerId,
                        action: 'fold',
                        players: Array.from(room.players.values())
                    });
                    advanceTurn(room);
                }
            }
            break;
    }
}

function startRound(room) {
    room.gameState = 'playing';
    room.createDeck();

    // 指派莊家：4人或以上由玩家擔任（預設取房主）
    if (room.players.size >= 4) {
        room.dealerIsPlayer = true;
        if (!room.dealerPlayerId || !room.players.has(room.dealerPlayerId)) {
            room.dealerPlayerId = room.hostId;
        }
    }

    // 設定參與回合的玩家（排除莊家並且已下注）
    const participants = Array.from(room.players.values())
        .filter(p => p.bet > 0 && (!room.dealerIsPlayer || p.playerId !== room.dealerPlayerId));

    // 發初始牌給參與者
    for (let player of participants) {
        player.hand = [room.dealCard(), room.dealCard()];
        player.status = 'waiting';
        player.points = room.calculatePoints(player.hand);
    }

    // 初始化莊家牌（仍用獨立區塊顯示）
    room.dealerHand = [room.dealCard(), room.dealCard()];

    // 建立回合順序並設定第一位
    room.turnOrder = participants.map(p => p.playerId);
    room.currentPlayerIndex = 0;
    room.currentPlayerId = room.turnOrder[0] || null;
    const first = room.currentPlayerId ? room.players.get(room.currentPlayerId) : null;
    if (first) first.status = 'playing';

    broadcastToRoom(room.roomId, {
        type: 'roundStarted',
        players: Array.from(room.players.values()),
        dealerCard: room.dealerHand[0],
        currentPlayerId: room.currentPlayerId,
        dealerName: room.dealerIsPlayer && room.players.get(room.dealerPlayerId) ? room.players.get(room.dealerPlayerId).playerName : '系統'
    });

    // 立刻同步一次回合狀態，避免客戶端按鈕未啟用
    broadcastToRoom(room.roomId, {
        type: 'turnChanged',
        currentPlayerId: room.currentPlayerId,
        players: Array.from(room.players.values())
    });
}

function advanceTurn(room) {
    // 檢查是否所有玩家都完成
    const activePlayers = Array.from(room.players.values()).filter(p => p.bet > 0 && (!room.dealerIsPlayer || p.playerId !== room.dealerPlayerId));
    const finished = new Set(['bust', 'stand', 'fold']);
    const allDone = activePlayers.every(p => finished.has(p.status));
    if (allDone) {
        return dealerTurn(room);
    }

    // 尋找下一位
    let tries = 0;
    do {
        room.currentPlayerIndex = (room.currentPlayerIndex + 1) % room.turnOrder.length;
        room.currentPlayerId = room.turnOrder[room.currentPlayerIndex];
        tries++;
        const p = room.players.get(room.currentPlayerId);
        if (p && !finished.has(p.status)) {
            p.status = 'playing';
            break;
        }
    } while (tries <= room.turnOrder.length + 1);

    broadcastToRoom(room.roomId, {
        type: 'turnChanged',
        currentPlayerId: room.currentPlayerId,
        players: Array.from(room.players.values())
    });
}

function dealerTurn(room) {
    room.gameState = 'dealerTurn';

    // 莊家要牌邏輯
    setTimeout(() => {
        while (room.calculatePoints(room.dealerHand) < 17) {
            room.dealerHand.push(room.dealCard());
        }

        // 計算結果
        calculateResults(room);
    }, 1500);
}

function calculateResults(room) {
    room.gameState = 'finished';
    const dealerPoints = room.calculatePoints(room.dealerHand);
    const dealerBusted = room.isBusted(room.dealerHand);

    const results = [];

    for (let [playerId, player] of room.players) {
        if (room.dealerIsPlayer && playerId === room.dealerPlayerId) continue; // 莊家不參與自己對局結算
        let result = {};
        result.playerId = playerId;
        result.playerName = player.playerName;
        result.hand = player.hand;
        result.points = player.points;
        result.dealerHand = room.dealerHand;
        result.dealerPoints = dealerPoints;
        result.bet = player.bet;
        result.winAmount = 0;

        if (player.status === 'fold') {
            result.outcome = 'lose';
            player.balance -= player.bet;
        } else if (player.status === 'bust') {
            result.outcome = 'bust';
        } else if (dealerBusted) {
            result.outcome = 'win';
            result.winAmount = player.bet * 2;
            player.balance += result.winAmount;
        } else if (player.points > dealerPoints) {
            result.outcome = 'win';
            result.winAmount = player.bet * 2;
            player.balance += result.winAmount;
        } else if (player.points < dealerPoints) {
            result.outcome = 'lose';
            player.balance -= player.bet;
        } else {
            result.outcome = 'push';
            result.winAmount = player.bet;
            player.balance += result.winAmount;
        }

        results.push(result);
    }

    broadcastToRoom(room.roomId, {
        type: 'roundEnd',
        dealerHand: room.dealerHand,
        dealerPoints: dealerPoints,
        results: results,
        players: Array.from(room.players.values())
    });
}

function broadcastToRoom(roomId, message) {
    for (let [playerId, playerData] of players) {
        if (playerData.roomId === roomId) {
            playerData.ws.send(JSON.stringify(message));
        }
    }
}

// 啟動服務器
const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Blackjack 多人遊戲服務器運行於 http://localhost:${PORT}`);
});
