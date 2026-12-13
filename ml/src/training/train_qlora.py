"""GPU QLoRA training, or train a tiny random Qwen3 LoRA for CPU tests."""
import argparse
import json
from pathlib import Path

import torch
import yaml
from datasets import load_dataset
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
from transformers import (AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig,
                          Qwen3Config, Qwen3ForCausalLM, Trainer, TrainingArguments,
                          DataCollatorForSeq2Seq, set_seed)


def adapter(model, config):
    return get_peft_model(model, LoraConfig(
        task_type="CAUSAL_LM", r=config["rank"], lora_alpha=config["alpha"],
        lora_dropout=config["dropout"],
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"]))


def smoke():
    torch.set_num_threads(2)
    set_seed(42)
    model = adapter(Qwen3ForCausalLM(Qwen3Config(
        vocab_size=128, hidden_size=32, intermediate_size=64, num_hidden_layers=1,
        num_attention_heads=4, num_key_value_heads=2, head_dim=8)),
        {"rank": 4, "alpha": 8, "dropout": 0.0})
    trainable = [p for p in model.parameters() if p.requires_grad]
    before = [p.detach().clone() for p in trainable]
    opt = torch.optim.AdamW(trainable, lr=0.001)
    ids = torch.randint(0, 128, (2, 32))
    loss = model(ids, labels=ids).loss
    loss.backward()
    opt.step()
    assert torch.isfinite(loss) and any(not torch.equal(a, b) for a, b in zip(before, trainable))
    model.save_pretrained("artifacts/smoke")
    print("CPU LoRA update verified", loss.item())


def train(cfg, resume):
    if not torch.cuda.is_available():
        raise RuntimeError("QLoRA needs CUDA. Use --smoke for the CPU training test.")
    set_seed(cfg["seed"])
    bf16 = torch.cuda.is_bf16_supported()
    tok = AutoTokenizer.from_pretrained(cfg["model"], revision=cfg["revision"])
    tok.pad_token = tok.pad_token or tok.eos_token
    base = AutoModelForCausalLM.from_pretrained(
        cfg["model"], revision=cfg["revision"], device_map={"": 0},
        quantization_config=BitsAndBytesConfig(load_in_4bit=True,
            bnb_4bit_quant_type="nf4", bnb_4bit_use_double_quant=True,
            bnb_4bit_compute_dtype=torch.bfloat16 if bf16 else torch.float16))
    base.config.use_cache = False
    model = adapter(prepare_model_for_kbit_training(base), cfg)

    def encode(row):
        prompt = tok.apply_chat_template(row["messages"][:-1], tokenize=True,
                                          add_generation_prompt=True, enable_thinking=False)
        answer = tok.encode(row["messages"][-1]["content"], add_special_tokens=False) + [tok.eos_token_id]
        if len(answer) >= cfg["max_tokens"]:
            raise ValueError("Target exceeds context")
        prompt = prompt[-(cfg["max_tokens"]-len(answer)):]
        return {"input_ids": prompt + answer, "labels": [-100]*len(prompt) + answer}

    ds = load_dataset("json", data_files={s: f"data/{s}.jsonl" for s in ("train", "validation")})
    ds = ds.map(encode, remove_columns=ds["train"].column_names)
    out = Path(cfg["output"])
    args = TrainingArguments(output_dir=str(out), learning_rate=cfg["learning_rate"],
        per_device_train_batch_size=cfg["batch_size"], per_device_eval_batch_size=1,
        gradient_accumulation_steps=cfg["accumulation"], num_train_epochs=cfg["epochs"],
        warmup_ratio=cfg["warmup"], seed=cfg["seed"], gradient_checkpointing=True,
        eval_strategy="epoch", save_strategy="epoch", load_best_model_at_end=True,
        bf16=bf16, fp16=not bf16, report_to="none")
    trainer = Trainer(model=model, args=args, train_dataset=ds["train"], eval_dataset=ds["validation"],
                      data_collator=DataCollatorForSeq2Seq(tok))
    trainer.train(resume_from_checkpoint=resume)
    model.save_pretrained(out)
    tok.save_pretrained(out)
    (out / "training.json").write_text(json.dumps({**cfg, "revision": base.config._commit_hash,
        "dataset": json.loads(Path("data/manifest.json").read_text())}, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", default="configs/qwen3-8b-qlora.yaml")
    parser.add_argument("--resume")
    parser.add_argument("--smoke", action="store_true")
    args = parser.parse_args()
    if args.smoke:
        smoke()
    else:
        train(yaml.safe_load(Path(args.config).read_text()), args.resume)
