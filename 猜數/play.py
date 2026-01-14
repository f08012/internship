# 寫一個猜數字遊戲
# 電腦隨機 1~100
# 使用者一直猜
# 提示太大或太小
import random
def guess_number_game():
    number_to_guess = random.randint(1, 100)
    while True:
        user_input = input("請猜一個 1 到 100 的數字 (輸入 'exit' 離開): ")
        if user_input.lower() == 'exit':
            print("遊戲結束，再見！")
            break
        try:
            guess = int(user_input)
            if guess < number_to_guess:
                print("太小了！再試一次。")
            elif guess > number_to_guess:
                print("太大了！再試一次。")
            else:
                print("恭喜你，猜對了！")
                break
        except ValueError:
            print("請輸入一個有效的數字。")
guess_number_game()

#