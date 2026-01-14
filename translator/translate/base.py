from abc import ABC, abstractmethod


class TranslatorBase(ABC):
    """
    翻譯的抽象基類。
    
    子類應實現 translate 方法來進行文字翻譯。
    """

    @abstractmethod
    def translate(self, texts: list[str]) -> list[str]:
        """
        翻譯文字列表。
        
        Args:
            texts: 待翻譯的文字列表
            
        Returns:
            翻譯後的文字列表，順序應與輸入對應
        """
        pass
