import json
from pathlib import Path
from src.data.prepare_dataset import split
from src.evaluation.evaluate_chat import valid_tool


def test_split():
    rows = Path("datasets/examples.jsonl").read_text().splitlines()
    parts = split(rows + rows)
    assert [len(v) for v in parts.values()] == [8, 1, 1]
    assert len({row["group"] for dataset in parts.values() for row in dataset}) == 10


def test_tool():
    tool = json.dumps({"tool": "getWeather", "args": {"place": "Jibhi"}})
    assert valid_tool(tool, tool)
    assert not valid_tool(tool, tool.replace("Jibhi", "Leh"))
    assert not valid_tool(tool, "no")
