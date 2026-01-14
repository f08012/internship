// DOM 元素
const amountInput = document.getElementById('amount');
const fromCurrency = document.getElementById('from-currency');
const toCurrency = document.getElementById('to-currency');
const swapBtn = document.getElementById('swap-btn');
const resultDiv = document.getElementById('result');
const errorDiv = document.getElementById('error');
const loadingDiv = document.getElementById('loading');

// 結果顯示元素
const resultAmount = document.getElementById('result-amount');
const resultFrom = document.getElementById('result-from');
const resultValue = document.getElementById('result-value');
const resultTo = document.getElementById('result-to');
const exchangeRate = document.getElementById('exchange-rate');
const rateFrom = document.getElementById('rate-from');
const rateTo = document.getElementById('rate-to');
const updateTime = document.getElementById('update-time');

// 防止重複提交的標誌
let isConverting = false;

/**
 * 執行匯率轉換
 */
async function performConversion() {
    if (isConverting) return;
    
    const amount = parseFloat(amountInput.value);
    
    // 驗證金額
    if (!amount || amount <= 0) {
        showError('請輸入有效的金額');
        hideResult();
        return;
    }
    
    // 隱藏錯誤和結果，顯示加載狀態
    hideError();
    hideResult();
    showLoading();
    isConverting = true;
    
    try {
        const response = await fetch('/api/convert', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: amount,
                from_currency: fromCurrency.value,
                to_currency: toCurrency.value
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayResult(data);
            hideError();
        } else {
            showError(data.error || '轉換失敗，請重試');
            hideResult();
        }
    } catch (error) {
        console.error('轉換錯誤：', error);
        showError('網路連接失敗，請檢查網路並重試');
        hideResult();
    } finally {
        hideLoading();
        isConverting = false;
    }
}

/**
 * 顯示轉換結果
 */
function displayResult(data) {
    resultAmount.textContent = data.amount.toLocaleString('zh-TW', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    resultFrom.textContent = data.from_currency;
    resultValue.textContent = data.result.toLocaleString('zh-TW', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    resultTo.textContent = data.to_currency;
    exchangeRate.textContent = data.exchange_rate.toLocaleString('zh-TW', {
        minimumFractionDigits: 4,
        maximumFractionDigits: 4
    });
    rateFrom.textContent = data.from_currency;
    rateTo.textContent = data.to_currency;
    
    // 格式化時間
    const time = new Date(data.timestamp);
    updateTime.textContent = `更新時間：${time.toLocaleTimeString('zh-TW')}`;
    
    showResult();
}

/**
 * 顯示錯誤信息
 */
function showError(message) {
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
}

/**
 * 隱藏錯誤信息
 */
function hideError() {
    errorDiv.classList.add('hidden');
}

/**
 * 顯示結果區域
 */
function showResult() {
    resultDiv.classList.remove('hidden');
}

/**
 * 隱藏結果區域
 */
function hideResult() {
    resultDiv.classList.add('hidden');
}

/**
 * 顯示加載狀態
 */
function showLoading() {
    loadingDiv.classList.add('active');
}

/**
 * 隱藏加載狀態
 */
function hideLoading() {
    loadingDiv.classList.remove('active');
}

/**
 * 交換兩個貨幣
 */
function swapCurrencies() {
    const temp = fromCurrency.value;
    fromCurrency.value = toCurrency.value;
    toCurrency.value = temp;
    
    // 交換後執行轉換
    if (amountInput.value) {
        performConversion();
    }
}

// 事件監聽
amountInput.addEventListener('input', performConversion);
fromCurrency.addEventListener('change', performConversion);
toCurrency.addEventListener('change', performConversion);
swapBtn.addEventListener('click', swapCurrencies);

// 初始化：設置初始轉換
window.addEventListener('load', () => {
    if (amountInput.value) {
        performConversion();
    }
});
