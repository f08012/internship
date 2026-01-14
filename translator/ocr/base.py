from abc import ABC, abstractmethod
from typing import List, Dict

class OCRBase(ABC):
    @abstractmethod
    def extract_text(self, image_path: str) -> List[Dict]:
        """
        Return a list of text blocks with bounding boxes.
        Example:
        [
          {"id": 1, "text": "...", "bbox": [x1, y1, x2, y2]}
        ]
        """
        pass
