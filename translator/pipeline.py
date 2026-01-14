from ocr.mock import MockOCR
from translate.nllb import NLLBTranslator


class MangaPipeline:
    def __init__(self):
        self.ocr = MockOCR()
        self.translator = NLLBTranslator()

    def run(self, image_path: str):
        ocr_results = self.ocr.extract_text(image_path)

        translated_blocks = []

        for idx, block in enumerate(ocr_results):
            # ✅ MockOCR 回傳的是字串
            if isinstance(block, str):
                text = block
                bbox = None
            else:
                text = block["text"]
                bbox = block.get("bbox")

            translated_text = self.translator.translate(text)

            translated_blocks.append({
                "id": idx,
                "text": text,
                "translated": translated_text,
                "bbox": bbox,
            })

        return translated_blocks
