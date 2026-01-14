# translate/nllb.py
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
import torch


class NLLBTranslator:
    def __init__(
        self,
        src_lang: str = "jpn_Jpan",
        tgt_lang: str = "zho_Hant",
        model_name: str = "facebook/nllb-200-distilled-600M",
        device: str | None = None,
    ):
        self.src_lang = src_lang
        self.tgt_lang = tgt_lang
        self.model_name = model_name

        if device is None:
            device = "cuda" if torch.cuda.is_available() else "cpu"
        self.device = device

        print("正在載入 NLLB-200 模型...")

        self.tokenizer = AutoTokenizer.from_pretrained(model_name)
        self.model = AutoModelForSeq2SeqLM.from_pretrained(model_name).to(self.device)

        print("模型載入完成！")

    def translate(self, text: str) -> str:
        self.tokenizer.src_lang = self.src_lang

        inputs = self.tokenizer(
            text,
            return_tensors="pt",
            padding=True,
            truncation=True,
        ).to(self.device)

        forced_bos_token_id = self.tokenizer.convert_tokens_to_ids(self.tgt_lang)

        output_tokens = self.model.generate(
            **inputs,
            forced_bos_token_id=forced_bos_token_id,
            max_length=256,
        )

        translated_text = self.tokenizer.batch_decode(
            output_tokens,
            skip_special_tokens=True
        )[0]

        return translated_text
