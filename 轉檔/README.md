# Image Converter (網頁版 + Docker 支援)

這個專案提供一個簡單的圖片格式轉換工具，支援 PNG、JPG、BMP、GIF、WebP 等格式互轉。

## 功能特色
- 🌐 **漂亮的網頁介面** - 拖曳上傳，即時轉換
- 🐳 **Docker 完整支援** - 一鍵啟動，跨平台執行
- 💻 **命令列介面** - 支援批次處理與自動化
- 🎨 **多格式支援** - PNG、JPG、BMP、GIF、WebP、TIFF

## 快速開始 - 網頁版 (推薦)

### 使用 Docker (最簡單)

建置映像：
```powershell
docker build -t image-converter:latest .
```

啟動網頁伺服器：
```powershell
docker run --rm -p 5000:5000 image-converter:latest
```

開啟瀏覽器訪問：http://localhost:5000

### 本機執行網頁版

安裝相依套件：
```powershell
pip install -r requirements.txt
```

啟動伺服器：
```powershell
python app.py
```

開啟瀏覽器訪問：http://localhost:5000

## 命令列模式

### 本機執行

互動模式：
```powershell
python image_converter.py
```

非互動模式：
```powershell
python image_converter.py --input "C:\path\to\image.png" --format jpg
```

### Docker 執行命令列

```powershell
docker run --rm -v C:\path\to\images:/data image-converter:latest python image_converter.py --input /data/your_image.png --format jpg
```

## 使用說明

### 網頁版操作
1. 開啟瀏覽器訪問 http://localhost:5000
2. 拖曳圖片到上傳區域或點擊選擇檔案
3. 選擇想要轉換的目標格式
4. 點擊「開始轉換」按鈕
5. 轉換完成後瀏覽器會自動下載檔案

### 命令列操作
- `--input` 或 `-i`：指定輸入圖片路徑
- `--format` 或 `-f`：指定輸出格式 (png/jpg/bmp/gif/webp)

## 開發與部署

### 背景執行 Docker 容器
```powershell
docker run -d --name image-converter -p 5000:5000 image-converter:latest
```

### 停止容器
```powershell
docker stop image-converter
```

### 查看容器日誌
```powershell
docker logs image-converter
```

## 系統需求
- Python 3.8+
- Docker (可選，但推薦)
- 相依套件：Pillow, Flask, Werkzeug

## 注意事項
- 圖片檔案大小限制：16MB
- 轉換過程中的臨時檔案會自動清理
- 您的圖片不會被儲存在伺服器上

## 授權
MIT License
