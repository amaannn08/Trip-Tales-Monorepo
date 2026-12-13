"""Score local Ollama responses against a held-out scenario file."""
import argparse
import json
from pathlib import Path
from urllib.request import Request, urlopen


def valid_tool(expected, answer):
    try:
        gold, actual = json.loads(expected), json.loads(answer)
        return gold["tool"] == actual["tool"] and gold["args"] == actual["args"]
    except (KeyError, TypeError, ValueError):
        return False


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", default="qwen3:4b")
    parser.add_argument("--cases", type=Path, default=Path("data/test.jsonl"))
    args = parser.parse_args()
    for line in args.cases.read_text().splitlines():
        case = json.loads(line)
        payload = {"model": args.model, "messages": case["messages"][:-1], "stream": False,
                   "options": {"temperature": 0}, "think": False}
        with urlopen(Request("http://127.0.0.1:11434/api/chat", data=json.dumps(payload).encode(),
                             headers={"Content-Type": "application/json"}), timeout=120) as response:
            answer = json.load(response)["message"]["content"]
        result = {"group": case["group"], "answer": answer}
        if case["task"] == "tool":
            result["exact_tool_match"] = valid_tool(case["messages"][-1]["content"], answer)
        print(json.dumps(result, ensure_ascii=False))
