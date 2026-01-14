# 使用官方 Python 執行環境作為基礎映像
FROM python:3.11-slim

# 設定工作目錄
WORKDIR /app

# 複製 requirements.txt 並安裝依賴
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 複製應用程式所有文件
COPY . .

# 暴露 Flask 預設端口
EXPOSE 5000

# 設定環境變數
ENV FLASK_APP=app.py
ENV FLASK_ENV=production

# 啟動應用程式
CMD ["python", "-m", "flask", "run", "--host=0.0.0.0", "--port=5000"]
