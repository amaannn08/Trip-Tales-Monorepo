# Optional fine-tuning

Run from this directory with uv and Python 3.12 on Linux. The bundled synthetic examples exercise the format only. They are too small for a useful travel model or a meaningful benchmark.

```sh
uv sync --extra cpu
.venv/bin/python -m src.data.prepare_dataset
.venv/bin/python -m pytest -q
.venv/bin/python -m src.training.train_qlora --smoke
```

The smoke run trains a tiny random model to check the adapter pipeline. For actual QLoRA, use a CUDA host, review model licenses and pin the base revision in the YAML. Prepare consented, manually reviewed examples matching datasets/examples.jsonl with independent scenario groups. Do not ingest private conversations. Check for personal data and train/test leakage manually.

```sh
uv sync --extra gpu
.venv/bin/python -m src.data.prepare_dataset --input /path/to/reviewed.jsonl --source reviewed-v1
.venv/bin/python -m src.training.train_qlora --config configs/qwen3-4b-qlora.yaml
.venv/bin/python -m src.export.merge_adapter /path/to/adapter --llama-cpp /path/to/llama.cpp
```

Use --resume with a checkpoint directory for interrupted training. The 8B configuration requires a matching 8B base for comparison. Keep a copy of the dataset manifest and configuration alongside each checkpoint. Import the exported GGUF into Ollama using a Modelfile with FROM pointing at the file. Run `.venv/bin/python -m src.evaluation.evaluate_chat --model qwen3:4b` and repeat for the imported model on the same test set. Review tool arguments, factual grounding and unsupported price claims before changing OLLAMA_MODEL. Roll back by restoring the previous model name. Training does not update the running app automatically.
