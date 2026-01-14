from flask import Flask, render_template, request, jsonify
import requests
from datetime import datetime

app = Flask(__name__)

# 匯率 API：ExchangeRate-API（免費，無需 API key，支援 TWD）
EXCHANGE_RATE_API = "https://open.er-api.com/v6/latest"

# 支持的貨幣列表（常見貨幣）
SUPPORTED_CURRENCIES = [
    "USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "CNY",
    "SEK", "NZD", "MXN", "SGD", "HKD", "NOK", "KRW", "TRY",
    "RUB", "INR", "BRL", "ZAR", "TWD"
]

@app.route('/')
def index():
    """顯示換匯頁面"""
    return render_template('index.html', currencies=SUPPORTED_CURRENCIES)

@app.route('/api/convert', methods=['POST'])
def convert_currency():
    """API 端點：計算匯率轉換"""
    try:
        data = request.get_json()
        amount = float(data.get('amount', 0))
        from_currency = data.get('from_currency', 'USD').upper()
        to_currency = data.get('to_currency', 'TWD').upper()
        
        # 驗證金額
        if amount <= 0:
            return jsonify({
                'success': False,
                'error': '金額必須大於 0'
            }), 400
        
        # 驗證貨幣代碼
        if from_currency not in SUPPORTED_CURRENCIES or to_currency not in SUPPORTED_CURRENCIES:
            return jsonify({
                'success': False,
                'error': '不支援的貨幣'
            }), 400
        
        # 同一貨幣直接返回
        if from_currency == to_currency:
            return jsonify({
                'success': True,
                'amount': amount,
                'from_currency': from_currency,
                'to_currency': to_currency,
                'exchange_rate': 1.0,
                'result': amount,
                'timestamp': datetime.now().isoformat()
            })
        
        # 調用匯率 API（ExchangeRate-API 格式）
        response = requests.get(
            f"{EXCHANGE_RATE_API}/{from_currency}",
            timeout=5
        )
        
        if response.status_code != 200:
            return jsonify({
                'success': False,
                'error': '無法獲取匯率數據'
            }), 500
        
        api_data = response.json()
        
        # ExchangeRate-API 的匯率在 rates 字段中
        if 'rates' not in api_data or to_currency not in api_data['rates']:
            return jsonify({
                'success': False,
                'error': '匯率查詢失敗'
            }), 500
        
        exchange_rate = api_data['rates'][to_currency]
        if exchange_rate is None:
            return jsonify({
                'success': False,
                'error': '匯率查詢失敗'
            }), 500
        
        result = amount * exchange_rate
        
        return jsonify({
            'success': True,
            'amount': amount,
            'from_currency': from_currency,
            'to_currency': to_currency,
            'exchange_rate': exchange_rate,
            'result': round(result, 2),
            'timestamp': datetime.now().isoformat()
        })
    
    except ValueError:
        return jsonify({
            'success': False,
            'error': '金額必須是有效的數字'
        }), 400
    except requests.RequestException:
        return jsonify({
            'success': False,
            'error': '網路連接失敗'
        }), 500
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'服務器錯誤：{str(e)}'
        }), 500

@app.route('/api/rates', methods=['GET'])
def get_all_rates():
    """API 端點：獲取所有支持的貨幣"""
    return jsonify({
        'success': True,
        'currencies': SUPPORTED_CURRENCIES
    })

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
