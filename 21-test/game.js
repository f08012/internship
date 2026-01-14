// game.js: 讀取 sessionStorage.roundInitial 作為初始畫面，並連線接收後續事件
const playerName = sessionStorage.getItem('playerName');
const roomId = sessionStorage.getItem('roomId');
const savedPlayerId = sessionStorage.getItem('playerId');

if (!playerName || !roomId) {
  alert('缺少玩家或房間資訊');
  window.location.href = 'index.html';
}

document.getElementById('playerNameDisplay').textContent = playerName;
document.getElementById('roomIdDisplay').textContent = roomId;

let ws = null;
let myPlayerId = savedPlayerId;
let currentPlayerId = null; // 當前回合玩家

function connect() {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  // 如果有 savedPlayerId，嘗試用它來重連
  ws = new WebSocket(`${proto}//${window.location.host}`);

  ws.onopen = () => {
    console.log('game.js: ws connected');
  };

  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    handleMessage(msg);
  };

  ws.onclose = () => console.log('ws closed');
}

function handleMessage(msg) {
  const log = document.getElementById('gameLog');
  switch (msg.type) {
    case 'connected':
      myPlayerId = msg.playerId;
      sessionStorage.setItem('playerId', myPlayerId);
      // 立即重新加入房間
      ws.send(JSON.stringify({ type: 'joinRoom', roomId, playerName }));
      break;
    case 'roomJoined':
      console.log('已重新加入房間');
      if (msg.players) {
        updatePlayers(msg.players);
        // 如果有 roundInitial 資料，先用它初始化
        const initial = sessionStorage.getItem('roundInitial');
        if (initial) {
          try {
            const obj = JSON.parse(initial);
            renderRoundStart(obj);
            sessionStorage.removeItem('roundInitial');
          } catch (e) {}
        }
      }
      break;
    case 'roundStarted':
      currentPlayerId = msg.currentPlayerId;
      renderRoundStart(msg);
      updateButtonStates(msg.players || []);
      logEvent('🎲 遊戲開始！');
      break;
    case 'playerAction':
      logEvent(`玩家動作: ${msg.action}`);
      if (msg.players) {
        updatePlayers(msg.players);
        updateButtonStates(msg.players);
      }
      break;
    case 'turnChanged':
      currentPlayerId = msg.currentPlayerId;
      if (msg.players) {
        updatePlayers(msg.players);
        updateButtonStates(msg.players);
      }
      const currentPlayer = msg.players ? msg.players.find(p => p.playerId === currentPlayerId) : null;
      if (currentPlayer) {
        logEvent(`✨ 現在輪到: ${currentPlayer.playerName}`);
      }
      break;
    case 'roundEnd':
      logEvent('🏁 回合結束');
      if (msg.players) updatePlayers(msg.players);
      if (msg.dealerHand) displayDealer(msg.dealerHand);
      disableAllButtons();
      // 顯示結果
      if (msg.results) displayResults(msg.results);
      break;
    case 'playerJoined':
    case 'playerLeft':
      if (msg.players) updatePlayers(msg.players);
      break;
    case 'error':
      alert('錯誤: ' + msg.message);
      // 如果房間不存在，返回大廳
      if (msg.message.includes('房間不存在')) {
        setTimeout(() => window.location.href = 'lobby.html', 1500);
      }
      break;
  }
}

function renderRoundStart(msg) {
  // msg.dealerCard 為第一張
  const dealerCards = document.getElementById('dealerCards');
  dealerCards.innerHTML = '';
  if (msg.dealerCard) {
    const d = document.createElement('div');
    d.className = 'card';
    d.style.background = '#3a3a3a';
    d.style.color = '#888';
    d.textContent = '🂠';
    dealerCards.appendChild(d);
  }
  currentPlayerId = msg.currentPlayerId;
  updatePlayers(msg.players || []);
}

function updatePlayers(players) {
  const me = players.find(p => p.playerName === playerName || p.playerId === sessionStorage.getItem('playerId'));
  if (me) {
    const pc = document.getElementById('playerCards'); pc.innerHTML = '';
    if (me.hand) {
      me.hand.forEach(c => {
        const d = document.createElement('div'); d.className = 'card'; d.textContent = c.value + c.suit; pc.appendChild(d);
      });
    }
    document.getElementById('playerPoints').textContent = me.points || 0;
    document.getElementById('currentBet').textContent = me.bet || 0;
    document.getElementById('playerBalance').textContent = me.balance || 0;
  }
}

function displayDealer(hand) {
  const dc = document.getElementById('dealerCards'); dc.innerHTML = '';
  hand.forEach(c => { const d = document.createElement('div'); d.className = 'card'; d.textContent = c.value + c.suit; dc.appendChild(d); });
  // 計算點數略過詳細處理
}

function updateButtonStates(players) {
  const me = players.find(p => p.playerId === myPlayerId || p.playerName === playerName);
  const isMyTurn = currentPlayerId === myPlayerId;
  
  const hitBtn = document.getElementById('hit');
  const standBtn = document.getElementById('stand');
  const doubleBtn = document.getElementById('double');
  const foldBtn = document.getElementById('fold');
  
  if (isMyTurn && me && me.status === 'playing') {
    hitBtn.disabled = false;
    standBtn.disabled = false;
    foldBtn.disabled = false;
    // 雙倍只能在手牌為 2 張且餘額足夠時
    doubleBtn.disabled = !(me.hand && me.hand.length === 2 && me.balance >= me.bet);
    logEvent('⚡ 現在輪到你，請選擇動作！');
  } else {
    disableAllButtons();
  }
}

function disableAllButtons() {
  document.getElementById('hit').disabled = true;
  document.getElementById('stand').disabled = true;
  document.getElementById('double').disabled = true;
  document.getElementById('fold').disabled = true;
}

function displayResults(results) {
  const log = document.getElementById('gameLog');
  const resultDiv = document.createElement('div');
  resultDiv.style.background = '#2d2d2d';
  resultDiv.style.padding = '12px';
  resultDiv.style.marginTop = '12px';
  resultDiv.style.borderRadius = '4px';
  resultDiv.innerHTML = '<h3>🏆 回合結果</h3>';
  
  results.forEach(r => {
    const p = document.createElement('p');
    let emoji = '';
    if (r.outcome === 'win') emoji = '✅';
    else if (r.outcome === 'lose' || r.outcome === 'bust') emoji = '❌';
    else emoji = '🤝';
    p.textContent = `${emoji} ${r.playerName}: ${r.outcome} (點數: ${r.points})`;
    resultDiv.appendChild(p);
  });
  
  log.prepend(resultDiv);
}

function logEvent(text) { const l = document.getElementById('gameLog'); const p = document.createElement('div'); p.textContent = text; l.prepend(p); }

// 控制按鈕
['hit','stand','double','fold'].forEach(id => {
  document.getElementById(id).addEventListener('click', () => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return alert('尚未連線');
    const typeMap = { hit: 'hit', stand: 'stand', double: 'double', fold: 'fold' };
    ws.send(JSON.stringify({ type: typeMap[id] }));
  });
});

// 初始化時禁用所有按鈕
disableAllButtons();

// 建立連線
connect();
