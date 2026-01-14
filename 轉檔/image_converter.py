"""
圖片格式轉換程式
支援 PNG, JPG, BMP 格式之間的轉換
"""

from PIL import Image
import os
import sys
import argparse


def convert_image(input_path, output_format):
    """
    轉換圖片格式
    
    參數:
        input_path: 輸入圖片的路徑
        output_format: 輸出格式 (png, jpg, bmp)
    
    返回:
        output_path: 輸出圖片的路徑，如果失敗則返回 None
    """
    try:
        # 檢查輸入檔案是否存在
        if not os.path.exists(input_path):
            print(f"錯誤：找不到檔案 '{input_path}'")
            return None
        
        # 開啟圖片
        img = Image.open(input_path)
        
        # 取得原始檔案的目錄和檔名（不含副檔名）
        directory = os.path.dirname(input_path)
        filename_without_ext = os.path.splitext(os.path.basename(input_path))[0]
        
        # 建立輸出檔案路徑
        output_format = output_format.lower()
        output_filename = f"{filename_without_ext}.{output_format}"
        output_path = os.path.join(directory, output_filename)
        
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


def main():
    """主程式：支援互動與非互動（CLI）兩種模式

    非互動範例：
      python image_converter.py --input /path/to/file.png --format jpg
    """
    parser = argparse.ArgumentParser(description="圖片格式轉換程式，支援 PNG/JPG/BMP")
    parser.add_argument('--input', '-i', help='輸入圖片檔案路徑')
    parser.add_argument('--format', '-f', help='輸出格式: png, jpg, bmp')
    args = parser.parse_args()

    # 若提供 CLI 參數，使用非互動模式
    if args.input and args.format:
        input_path = args.input.strip('"')
        output_format = args.format.lower()
        if output_format in ['jpeg']:
            output_format = 'jpg'

        if not os.path.exists(input_path):
            print(f"錯誤：找不到檔案 '{input_path}'")
            sys.exit(1)

        print(f"正在將 '{input_path}' 轉換為 {output_format.upper()} 格式...")
        out = convert_image(input_path, output_format)
        if out:
            print(f"✓ 轉換成功：{out}")
            sys.exit(0)
        else:
            print("✗ 轉換失敗")
            sys.exit(2)

    # 否則進入原互動式介面
    print("=" * 50)
    print("圖片格式轉換程式")
    print("支援格式：PNG, JPG, BMP")
    print("可透過 --input 與 --format 選項非互動執行")
    print("=" * 50)
    print()

    # 取得輸入檔案路徑
    input_path = input("請輸入圖片檔案路徑：").strip()

    # 移除路徑前後可能的引號
    if input_path.startswith('"') and input_path.endswith('"'):
        input_path = input_path[1:-1]

    # 檢查檔案是否存在
    if not os.path.exists(input_path):
        print(f"錯誤：找不到檔案 '{input_path}'")
        input("\n按 Enter 鍵結束...")
        return

    # 顯示目前的檔案格式
    current_ext = os.path.splitext(input_path)[1].lower()
    print(f"目前格式：{current_ext}")
    print()

    # 取得目標格式
    print("請選擇輸出格式：")
    print("1. PNG")
    print("2. JPG")
    print("3. BMP")
    print()

    choice = input("請輸入選項 (1-3) 或直接輸入格式名稱 (png/jpg/bmp)：").strip().lower()

    # 將選項轉換為格式
    format_map = {
        '1': 'png',
        '2': 'jpg',
        '3': 'bmp',
        'png': 'png',
        'jpg': 'jpg',
        'jpeg': 'jpg',
        'bmp': 'bmp'
    }

    output_format = format_map.get(choice)

    if output_format is None:
        print("錯誤：無效的格式選擇")
        input("\n按 Enter 鍵結束...")
        return

    # 執行轉換
    print(f"\n正在將圖片轉換為 {output_format.upper()} 格式...")
    output_path = convert_image(input_path, output_format)

    if output_path:
        print(f"✓ 轉換成功！")
        print(f"輸出檔案：{output_path}")
    else:
        print("✗ 轉換失敗")

    print()
    input("按 Enter 鍵結束...")


if __name__ == "__main__":
    main()
