document.getElementById('enterBtn').addEventListener('click', () => {
  const name = document.getElementById('playerName').value.trim();
  if (!name) return alert('請輸入玩家名稱');
  sessionStorage.setItem('playerName', name);
  // 前往大廳
  window.location.href = 'lobby.html';
});

// 允許按 Enter
document.getElementById('playerName').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('enterBtn').click();
});
