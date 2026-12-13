"""Train a candidate encoder from licensed query/positive/negative triples."""
import argparse
import json
from pathlib import Path

from sentence_transformers import SentenceTransformer, InputExample, losses
from torch.utils.data import DataLoader

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("dataset", type=Path)
    parser.add_argument("--model", default="intfloat/multilingual-e5-small")
    parser.add_argument("--output", default="artifacts/e5-candidate")
    args = parser.parse_args()
    rows = [json.loads(line) for line in args.dataset.read_text().splitlines()]
    examples = [InputExample(texts=["query: " + row["query"], "passage: " + row["positive"],
                                    "passage: " + negative])
                for row in rows for negative in row["negatives"]]
    if not examples:
        raise ValueError("Supply hard negatives")
    encoder = SentenceTransformer(args.model)
    encoder.fit(train_objectives=[(DataLoader(examples, batch_size=8, shuffle=True),
                                    losses.MultipleNegativesRankingLoss(encoder))],
                epochs=1, output_path=args.output, warmup_steps=max(1, len(examples)//80))
