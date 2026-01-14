# CLI 密碼產生器
# 使用者輸入密碼長度
# 隨機產生英數混合密碼
# 顯示結果
import random
import string
def main():
    length = int(input("請輸入密碼長度: "))

    characters = string.ascii_letters + string.digits
    password = ''.join(random.choice(characters) for _ in range(length))

    print(f"產生的密碼是: {password}")
if __name__ == "__main__":
    main()