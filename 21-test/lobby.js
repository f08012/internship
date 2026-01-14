const playerName = sessionStorage.getItem('playerName');
if (!playerName) {
  window.location.href = 'index.html';
} else {
  document.getElementById('playerNameDisplay').textContent = playerName;
}

document.getElementById('createBtn').addEventListener('click', () => {
  sessionStorage.setItem('roomAction', 'create');
  // 轉到房間頁面由 room.js 負責實際建立
  window.location.href = 'room.html';
});

document.getElementById('joinBtn').addEventListener('click', () => {
  document.getElementById('joinForm').style.display = 'block';
});

document.getElementById('confirmJoin').addEventListener('click', () => {
  const id = document.getElementById('joinRoomId').value.trim();
  if (!id) return alert('請輸入房間 ID');
  sessionStorage.setItem('roomAction', 'join');
  sessionStorage.setItem('roomToJoin', id);
  window.location.href = 'room.html';
});

document.getElementById('back').addEventListener('click', () => {
  sessionStorage.removeItem('playerName');
  window.location.href = 'index.html';
});
