from pipeline import MangaPipeline

def main():
    pipeline = MangaPipeline()
    results = pipeline.run("sample.jpg")

    for block in results:
        print(f"[{block['id']}] {block['text']} → {block['translated']}")

if __name__ == "__main__":
    main()
    