# CLI 工具
# 讓使用者輸入一段文字
# 計算字元數
# 計算單字數
# 顯示結果
def main():
    text = input("請輸入一段文字: ")

    char_count = len(text)
    word_count = len(text.split())

    print(f"字元數: {char_count}")
    print(f"單字數: {word_count}")
if __name__ == "__main__":
    main()