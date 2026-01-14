# CLI 檔案分析工具
# 使用者輸入檔案路徑
# 讀取檔案內容
# 計算行數
# 計算字元數
# 顯示結果
def main():
    file_path = input("請輸入檔案路徑: ")

    try:
        with open(file_path, 'r', encoding='utf-8') as file:
            content = file.readlines()

        line_count = len(content)
        char_count = sum(len(line) for line in content)

        print(f"行數: {line_count}")
        print(f"字元數: {char_count}")
    except FileNotFoundError:
        print("檔案未找到，請確認路徑是否正確。")
    except Exception as e:
        print(f"發生錯誤: {e}")
if __name__ == "__main__":
    main()