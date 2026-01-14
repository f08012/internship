// room.js: 讀取 sessionStorage 的 playerName 與 roomAction，並連線 WebSocket 執行 create/join
const playerName = sessionStorage.getItem('playerName');
const action = sessionStorage.getItem('roomAction');
const roomToJoin = sessionStorage.getItem('roomToJoin');

if (!playerName) {
  window.location.href = 'index.html';
}

document.getElementById('playerNameDisplay').textContent = playerName;

let ws = null;
let currentRoomId = null;

function connect() {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${proto}//${window.location.host}`);

  ws.onopen = () => {
    console.log('ws open');
    if (action === 'create') {
      ws.send(JSON.stringify({ type: 'createRoom', playerName }));
    } else if (action === 'join') {
      ws.send(JSON.stringify({ type: 'joinRoom', roomId: roomToJoin, playerName }));
    }
  };

  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    handleMessage(msg);
  };

  ws.onclose = () => console.log('ws closed');
}

function handleMessage(msg) {
  switch (msg.type) {
    case 'connected':
      sessionStorage.setItem('playerId', msg.playerId);
      break;
    case 'roomCreated':
      currentRoomId = msg.roomId;
      sessionStorage.setItem('roomId', currentRoomId);
      document.getElementById('roomIdDisplay').textContent = currentRoomId;
      updatePlayers(msg.players);
      break;
    case 'roomJoined':
      currentRoomId = msg.roomId;
      sessionStorage.setItem('roomId', currentRoomId);
      document.getElementById('roomIdDisplay').textContent = currentRoomId;
      updatePlayers(msg.players);
      break;
    case 'playerJoined':
    case 'playerLeft':
    case 'playerBetPlaced':
      updatePlayers(msg.players);
      break;
    case 'roundStarted':
      // 保存初始回合資料
      sessionStorage.setItem('roundInitial', JSON.stringify(msg));
      // 顯示進入遊戲按鈕
      const goGameBtn = document.createElement('button');
      goGameBtn.textContent = '🎲 進入遊戲';
      goGameBtn.className = 'btn btn-primary';
      goGameBtn.style.marginTop = '12px';
      goGameBtn.style.fontSize = '18px';
      goGameBtn.onclick = () => {
        // 關閉當前 WebSocket 再跳轉
        if (ws) ws.close();
        window.location.href = 'game.html';
      };
      document.querySelector('.wrap').appendChild(goGameBtn);
      alert('遊戲已開始！點擊「進入遊戲」按鈕');
      break;
    case 'error':
      alert(msg.message);
      break;
  }
}

function updatePlayers(players) {
  const c = document.getElementById('playersList');
  c.innerHTML = '';
  players.forEach(p => {
    const d = document.createElement('div');
    d.textContent = `${p.playerName}  — 餘額 $${p.balance} ${p.playerId ? (p.playerId === sessionStorage.getItem('playerId') ? '(你)' : '') : ''}`;
    c.appendChild(d);
  });
}

// UI events
document.getElementById('placeBet').addEventListener('click', () => {
  const amt = parseInt(document.getElementById('betAmount').value, 10);
  if (!ws || ws.readyState !== WebSocket.OPEN) return alert('尚未連線');
  ws.send(JSON.stringify({ type: 'placeBet', bet: amt }));
});

document.getElementById('startGame').addEventListener('click', () => {
  if (!ws || ws.readyState !== WebSocket.OPEN) return alert('尚未連線');
  ws.send(JSON.stringify({ type: 'startGame' }));
});

document.getElementById('leave').addEventListener('click', () => {
  sessionStorage.removeItem('roomAction');
  sessionStorage.removeItem('roomToJoin');
  sessionStorage.removeItem('roomId');
  window.location.href = 'lobby.html';
});

// 連線
connect();
