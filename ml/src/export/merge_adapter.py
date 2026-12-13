import argparse
import json
import subprocess
import sys
from pathlib import Path

from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("adapter", type=Path)
    parser.add_argument("--llama-cpp", type=Path, help="Built llama.cpp checkout")
    args = parser.parse_args()
    cfg = json.loads((args.adapter / "training.json").read_text())
    model = AutoModelForCausalLM.from_pretrained(cfg["model"], revision=cfg["revision"], dtype="auto")
    merged = PeftModel.from_pretrained(model, args.adapter).merge_and_unload()
    dest = args.adapter / "merged"
    merged.save_pretrained(dest, safe_serialization=True)
    AutoTokenizer.from_pretrained(args.adapter).save_pretrained(dest)
    if args.llama_cpp:
        raw = args.adapter / "f16.gguf"
        output = args.adapter / "travel.gguf"
        subprocess.run([sys.executable, args.llama_cpp / "convert_hf_to_gguf.py", dest,
                        "--outfile", raw, "--outtype", "f16"], check=True)
        subprocess.run([args.llama_cpp / "build/bin/llama-quantize", raw, output, "Q4_K_M"], check=True)
        (args.adapter / "Modelfile").write_text("FROM ./travel.gguf\nPARAMETER temperature 0.2\n")
