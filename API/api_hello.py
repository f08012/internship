# 建立 Flask API
# 建立首頁路由 /
# 回傳 JSON 訊息
from flask import Flask, jsonify
app = Flask(__name__)
@app.route('/')
def home():
    return jsonify(message="Hello, World!")
if __name__ == '__main__':
    app.run(debug=True)