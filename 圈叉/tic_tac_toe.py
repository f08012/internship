#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
圈圈叉叉遊戲 (Tic-Tac-Toe)
一個簡單的命令行版圈圈叉叉遊戲。
"""

import random

def print_board(board):
    """印出遊戲板"""
    print("\n")
    for i in range(0, 9, 3):
        print(f" {board[i]} | {board[i+1]} | {board[i+2]} ")
        if i < 6:
            print("---+---+---")
    print("\n")

def check_winner(board):
    """檢查是否有贏家"""
    # 檢查行
    for i in range(0, 9, 3):
        if board[i] == board[i+1] == board[i+2] != ' ':
            return board[i]
    
    # 檢查列
    for i in range(3):
        if board[i] == board[i+3] == board[i+6] != ' ':
            return board[i]
    
    # 檢查對角線
    if board[0] == board[4] == board[8] != ' ':
        return board[0]
    if board[2] == board[4] == board[6] != ' ':
        return board[2]
    
    return None

def is_board_full(board):
    """檢查遊戲板是否滿了"""
    return ' ' not in board

def main():
    """主遊戲循環"""
    board = [' '] * 9
    current_player = 'X'
    
    print("歡迎來到圈圈叉叉遊戲！")
    
    # 選擇對戰模式
    mode = input("選擇對戰模式：1. 玩家對玩家  2. 玩家對電腦 (輸入 1 或 2): ")
    while mode not in ['1', '2']:
        mode = input("請輸入 1 或 2: ")
    if mode == '1':
        mode = 'human'
    else:
        mode = 'computer'
    
    print("玩家 X 先開始，輸入 1-9 的數字來選擇位置：")
    print("1 | 2 | 3")
    print("---+---+---")
    print("4 | 5 | 6")
    print("---+---+---")
    print("7 | 8 | 9")
    
    while True:
        print_board(board)
        
        # 獲取玩家輸入
        if mode == 'computer' and current_player == 'O':
            # 電腦下棋
            available_moves = [i for i in range(9) if board[i] == ' ']
            move = random.choice(available_moves)
            print(f"電腦 (O) 選擇了位置 {move+1}")
        else:
            # 玩家輸入
            try:
                move = int(input(f"玩家 {current_player}，請輸入位置 (1-9): ")) - 1
                if move < 0 or move > 8 or board[move] != ' ':
                    print("無效的位置，請重新輸入。")
                    continue
            except ValueError:
                print("請輸入有效的數字 (1-9)。")
                continue
        
        # 放置符號
        board[move] = current_player
        
        # 檢查贏家
        winner = check_winner(board)
        if winner:
            print_board(board)
            print(f"恭喜！玩家 {winner} 贏了！")
            break
        
        # 檢查平手
        if is_board_full(board):
            print_board(board)
            print("平手！")
            break
        
        # 切換玩家
        current_player = 'O' if current_player == 'X' else 'X'

if __name__ == "__main__":
    main()