# 使用官方 Python 映像
FROM python:3.11-slim

# 設定工作目錄
WORKDIR /app

# 複製程式與相依檔案
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY image_converter.py app.py ./
COPY templates/ ./templates/

# 公開 Flask 預設連接埠
EXPOSE 5000

# 預設啟動網頁伺服器
# 若要使用 CLI 模式，可以覆寫 ENTRYPOINT：
#   docker run --rm image-converter python image_converter.py --input /data/file.png --format jpg
CMD ["python", "app.py"]
