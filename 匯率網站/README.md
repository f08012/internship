# 💱 匯率轉換工具

一個使用 Flask 開發的即時匯率轉換網站。

## 功能特性

✅ **即時匯率轉換** - 輸入金額即時顯示結果  
✅ **多幣種支持** - 支援 21 種常見貨幣  
✅ **快速交換** - 一鍵交換源和目標貨幣  
✅ **實時數據** - 使用 Frankfurter API 提供最新匯率  
✅ **響應式設計** - 適配各種設備尺寸  
✅ **無需 API Key** - 完全免費使用  

## 項目架構

```
currency-converter/
├── app.py                      # Flask 主應用
├── requirements.txt            # Python 依賴
├── README.md                   # 本檔案
├── static/                     # 靜態資源
│   ├── css/
│   │   └── style.css          # 樣式表（響應式設計）
│   └── js/
│       └── script.js          # 前端邏輯（實時轉換）
└── templates/
    └── index.html             # 主頁面
```

## 支援的貨幣

美元 (USD)、歐元 (EUR)、英鎊 (GBP)、日圓 (JPY)、澳元 (AUD)、加幣 (CAD)、瑞郎 (CHF)、人民幣 (CNY)、瑞典克朗 (SEK)、紐西蘭元 (NZD)、墨西哥披索 (MXN)、新加坡元 (SGD)、港元 (HKD)、挪威克朗 (NOK)、韓元 (KRW)、土耳其里拉 (TRY)、俄羅斯盧布 (RUB)、印度盧比 (INR)、巴西雷亞爾 (BRL)、南非蘭特 (ZAR)、台幣 (TWD)

## 安裝與運行

### 1. 安裝依賴
```bash
pip install -r requirements.txt
```

### 2. 運行應用
```bash
python app.py
```

應用將在 `http://localhost:5000` 啟動

### 3. 打開瀏覽器
訪問 `http://localhost:5000` 即可使用

## 技術棧

### 後端
- **Flask** - Python Web 框架
- **Requests** - HTTP 請求庫（調用匯率 API）

### 前端
- **HTML5** - 語義化標記
- **CSS3** - 響應式樣式設計
- **Vanilla JavaScript** - 前端邏輯（無框架依賴）

### API
- **Frankfurter API** - 免費實時匯率數據源
  - 官網: https://www.frankfurter.app/
  - 無需 API Key
  - 每分鐘 120 個請求限制

## API 端點

### GET `/`
顯示主頁面

### POST `/api/convert`
執行匯率轉換

**請求格式：**
```json
{
  "amount": 100,
  "from_currency": "USD",
  "to_currency": "TWD"
}
```

**回應格式（成功）：**
```json
{
  "success": true,
  "amount": 100,
  "from_currency": "USD",
  "to_currency": "TWD",
  "exchange_rate": 31.5,
  "result": 3150.00,
  "timestamp": "2025-12-24T10:30:45.123456"
}
```

**回應格式（失敗）：**
```json
{
  "success": false,
  "error": "錯誤信息"
}
```

### GET `/api/rates`
獲取所有支持的貨幣列表

## 使用說明

1. 在「金額」欄位輸入要轉換的金額
2. 選擇「來源貨幣」（預設：美元）
3. 選擇「目標貨幣」（預設：台幣）
4. 結果會實時顯示在下方
5. 點擊「⇄」按鈕可以快速交換兩個貨幣

## 性能優化

- 使用 Frankfurter API 的緩存機制（減少服務器負載）
- 前端即時響應（無需按鈕提交）
- 防止重複請求（isConverting 標誌）
- CSS 動畫優化（使用 GPU 加速）

## 錯誤處理

應用包含完整的錯誤處理：
- 金額驗證（必須 > 0）
- 貨幣代碼驗證
- 網路錯誤處理
- API 超時處理（5 秒）
- 用戶友善的錯誤提示

## 未來改進方向

- [ ] 新增歷史匯率圖表
- [ ] 支援更多貨幣
- [ ] 新增收藏功能
- [ ] 本地存儲最近使用的貨幣
- [ ] 新增黑暗模式
- [ ] 支援 PWA（離線功能）
- [ ] 新增多語言支持

## 許可證

MIT License - 自由使用和修改

## 數據來源

匯率數據由 [Frankfurter](https://www.frankfurter.app/) 提供，基於歐洲央行的官方匯率數據。
