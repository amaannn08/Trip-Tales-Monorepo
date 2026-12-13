"""Prepare reviewed, explicitly licensed examples only."""
import argparse
import hashlib
import json
import random
import re
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, Field


class Message(BaseModel):
    role: Literal["user", "assistant", "system", "tool"]
    content: str = Field(min_length=1)


class Example(BaseModel):
    group: str
    task: str
    language: str
    messages: list[Message] = Field(min_length=2)


def split(lines):
    groups, seen = {}, set()
    for line in lines:
        record = Example.model_validate_json(line)
        if record.messages[-1].role != "assistant":
            raise ValueError("Missing assistant target")
        for msg in record.messages:
            msg.content = re.sub(r"\S+@\S+|(?<!\d)\+?\d[\d -]{8,}\d", "[redacted]", msg.content)
        key = json.dumps(record.model_dump()["messages"], sort_keys=True)
        if key not in seen:
            seen.add(key)
            groups.setdefault(record.group, []).append(record.model_dump())
    keys = sorted(groups)
    if len(keys) < 3:
        raise ValueError("Provide at least three independent scenario groups")
    random.Random(42).shuffle(keys)
    n = max(1, round(len(keys) / 10))
    return {name: [row for key in part for row in groups[key]]
            for name, part in zip(("train", "validation", "test"),
                                  (keys[2*n:], keys[:n], keys[n:2*n]))}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, default=Path("datasets/examples.jsonl"))
    parser.add_argument("--source", default="Trip Tales synthetic examples")
    args = parser.parse_args()
    data = args.input.read_bytes()
    dest = Path("data")
    dest.mkdir(exist_ok=True)
    parts = split(data.decode().splitlines())
    for name, rows in parts.items():
        (dest / f"{name}.jsonl").write_text("".join(json.dumps(r, ensure_ascii=False)+"\n" for r in rows))
    (dest / "manifest.json").write_text(json.dumps({
        "source": args.source, "sha256": hashlib.sha256(data).hexdigest(),
        "counts": {k: len(v) for k, v in parts.items()}}, indent=2))
