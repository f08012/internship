"""
圖片格式轉換網頁應用程式
使用 Flask 提供簡單易用的網頁介面
"""

from flask import Flask, render_template, request, send_file, flash, redirect, url_for
from werkzeug.utils import secure_filename
from PIL import Image
import os
import tempfile
import shutil

app = Flask(__name__)
app.secret_key = 'image-converter-secret-key-2025'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 限制 16MB

# 允許的圖片格式
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'bmp', 'gif', 'webp', 'tiff'}
OUTPUT_FORMATS = ['png', 'jpg', 'bmp', 'gif', 'webp']

# 臨時資料夾
TEMP_FOLDER = tempfile.mkdtemp()


def allowed_file(filename):
    """檢查檔案副檔名是否允許"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def convert_image(input_path, output_format):
    """
    轉換圖片格式
    
    參數:
        input_path: 輸入圖片的路徑
        output_format: 輸出格式 (png, jpg, bmp, etc.)
    
    返回:
        output_path: 輸出圖片的路徑，如果失敗則返回 None
    """
    try:
        # 開啟圖片
        img = Image.open(input_path)
        
        # 取得原始檔案名稱（不含副檔名）
        filename_without_ext = os.path.splitext(os.path.basename(input_path))[0]
        
        # 建立輸出檔案路徑
        output_format = output_format.lower()
        output_filename = f"{filename_without_ext}_converted.{output_format}"
        output_path = os.path.join(TEMP_FOLDER, output_filename)
        
        # 如果是 JPG 格式且圖片有透明通道，需要轉換為 RGB
        if output_format in ['jpg', 'jpeg']:
            if img.mode in ('RGBA', 'LA', 'P'):
                # 建立白色背景
                background = Image.new('RGB', img.size, (255, 255, 255))
                if img.mode == 'P':
                    img = img.convert('RGBA')
                background.paste(img, mask=img.split()[-1] if img.mode == 'RGBA' else None)
                img = background
            elif img.mode != 'RGB':
                img = img.convert('RGB')
        
        # 儲存轉換後的圖片
        if output_format in ['jpg', 'jpeg']:
            img.save(output_path, 'JPEG', quality=95)
        else:
            img.save(output_path, output_format.upper())
        
        return output_path
        
    except Exception as e:
        print(f"轉換過程發生錯誤：{str(e)}")
        return None


@app.route('/')
def index():
    """首頁"""
    return render_template('index.html', formats=OUTPUT_FORMATS)


@app.route('/convert', methods=['POST'])
def convert():
    """處理圖片轉換"""
    # 檢查是否有上傳檔案
    if 'file' not in request.files:
        flash('沒有選擇檔案', 'error')
        return redirect(url_for('index'))
    
    file = request.files['file']
    output_format = request.form.get('format', 'png')
    
    # 檢查檔案名稱
    if file.filename == '':
        flash('沒有選擇檔案', 'error')
        return redirect(url_for('index'))
    
    # 檢查檔案格式
    if not allowed_file(file.filename):
        flash(f'不支援的檔案格式。請上傳：{", ".join(ALLOWED_EXTENSIONS)}', 'error')
        return redirect(url_for('index'))
    
    # 檢查輸出格式
    if output_format not in OUTPUT_FORMATS:
        flash('無效的輸出格式', 'error')
        return redirect(url_for('index'))
    
    try:
        # 儲存上傳的檔案
        filename = secure_filename(file.filename)
        input_path = os.path.join(TEMP_FOLDER, filename)
        file.save(input_path)
        
        # 轉換圖片
        output_path = convert_image(input_path, output_format)
        
        if output_path and os.path.exists(output_path):
            # 傳送轉換後的檔案
            return send_file(
                output_path,
                as_attachment=True,
                download_name=os.path.basename(output_path)
            )
        else:
            flash('圖片轉換失敗', 'error')
            return redirect(url_for('index'))
    
    except Exception as e:
        flash(f'處理過程發生錯誤：{str(e)}', 'error')
        return redirect(url_for('index'))
    
    finally:
        # 清理臨時檔案
        try:
            if os.path.exists(input_path):
                os.remove(input_path)
        except:
            pass


@app.route('/health')
def health():
    """健康檢查端點"""
    return {'status': 'ok', 'service': 'image-converter'}, 200


if __name__ == '__main__':
    # 確保 templates 資料夾存在
    os.makedirs('templates', exist_ok=True)
    
    # 啟動應用程式
    app.run(host='0.0.0.0', port=5000, debug=False)
