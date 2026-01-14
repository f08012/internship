from .base import OCRBase

class MockOCR(OCRBase):
    """
    Mock OCR for manga pages.

    It simulates OCR results by returning
    multiple speech bubbles with bounding boxes.
    """

    def extract_text(self, image_path: str):
        print("🔥 使用的是這個 MockOCR")
        return [
            {"id": 1, "text": "こんにちは。", "bbox": [50, 100, 300, 200]},
            {"id": 2, "text": "元気ですか？", "bbox": [400, 150, 650, 250]},
            {"id": 3, "text": "これは三つ目の吹き出しのテキストです。", "bbox": [200, 300, 500, 400]},
        ]
    
