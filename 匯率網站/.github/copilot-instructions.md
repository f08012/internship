# AI 編碼助手指南

## 專案概述

這是一個基於 Flask 的即時匯率轉換 Web 應用，採用前後端分離架構，使用 ExchangeRate-API 提供 21 種貨幣的即時匯率數據。

## 架構與數據流

### 核心架構
- **後端**: Flask (單文件應用 [app.py](app.py))
- **前端**: Vanilla JavaScript (無框架依賴)
- **API**: ExchangeRate-API (免費，無 API key 需求)
- **容器化**: Docker + Docker Compose

### 請求流程
1. 用戶輸入金額/選擇貨幣 → 前端觸發即時轉換 ([static/js/script.js](static/js/script.js))
2. JavaScript 發送 POST `/api/convert` 到 Flask ([app.py](app.py#L23))
3. Flask 調用 `https://open.er-api.com/v6/latest/{from_currency}` 獲取匯率
4. 計算結果並返回 JSON (包含 exchange_rate, result, timestamp)
5. 前端更新 UI 顯示結果 ([static/js/script.js](static/js/script.js#L69))

## 開發模式與部署

### 本地開發
```bash
pip install -r requirements.txt
python app.py  # 啟動在 http://localhost:5000，debug=True
```

### Docker 部署
```bash
docker-compose up --build  # production mode，自動重啟
```

**注意**: Docker 模式使用 `FLASK_ENV=production`，不啟用 debug。

## 重要慣例與模式

### 1. API 錯誤處理 (app.py)
所有錯誤必須返回 `{'success': False, 'error': '中文錯誤訊息'}`，HTTP 狀態碼遵循：
- 400: 客戶端輸入錯誤 (無效金額、不支援貨幣)
- 500: 伺服器或 API 調用失敗

```python
# 範例：金額驗證
if amount <= 0:
    return jsonify({'success': False, 'error': '金額必須大於 0'}), 400
```

### 2. 前端狀態管理 (script.js)
使用 `isConverting` 標誌防止重複提交。所有 API 調用遵循此模式：
```javascript
async function performConversion() {
    if (isConverting) return;
    hideError(); hideResult(); showLoading();
    isConverting = true;
    try { /* fetch API */ } 
    finally { hideLoading(); isConverting = false; }
}
```

### 3. 貨幣列表同步
`SUPPORTED_CURRENCIES` 在三處保持一致：
- [app.py](app.py#L10) (後端驗證)
- [templates/index.html](templates/index.html#L29) (下拉選單)
- README.md (文檔)

**修改貨幣列表時必須同步更新這三個文件**。

### 4. 繁體中文優先
所有用戶界面文字、錯誤訊息、註釋使用繁體中文。變量名使用英文。

### 5. API 調用超時
所有外部 API 調用必須設定 5 秒超時：
```python
response = requests.get(url, timeout=5)
```

## 關鍵檔案說明

- [app.py](app.py): Flask 主應用，包含 `/` 和 `/api/convert` 兩個路由
- [static/js/script.js](static/js/script.js): 前端邏輯，即時轉換與 DOM 操作
- [templates/index.html](templates/index.html): 主頁面，預設選擇 TWD
- [Dockerfile](Dockerfile): 使用 Python 3.11-slim，production 模式
- [requirements.txt](requirements.txt): Flask 2.3.3, Requests 2.31.0, Werkzeug 2.3.7

## 測試與驗證

### 手動測試
```bash
curl -X POST http://localhost:5000/api/convert \
  -H "Content-Type: application/json" \
  -d '{"amount": 100, "from_currency": "USD", "to_currency": "TWD"}'
```

### 常見錯誤場景
- 金額 ≤ 0 → 400 錯誤
- 不支援貨幣 → 400 錯誤
- API 超時 → 500 錯誤，顯示「網路連接失敗」
- 相同貨幣轉換 → 直接返回原金額，exchange_rate=1.0

## 外部依賴

**ExchangeRate-API** (`https://open.er-api.com/v6/latest/{base}`)
- 無需 API key
- 返回格式: `{"rates": {"TWD": 31.5, ...}}`
- 速率限制: 未明確說明，但設有 timeout=5 秒
- 備註: README.md 提及 Frankfurter API 但實際使用 ExchangeRate-API
