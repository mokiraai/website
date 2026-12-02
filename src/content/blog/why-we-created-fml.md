---
title: "Why we created FML"
summary: "The Mac on your desk was built to run models, and most of the time it sits idle. FML is our engine for putting it to work."
order: 1
kind: "perspective"
owner: "Matt Trifiro"
authorship: "human_and_ai"
human_edited: true
human_edited_by: "Matt Trifiro"
published_at: "2026-11-29T09:04:38.966-06:00"
updated_at: "2026-12-01T11:23:28.305-06:00"
draft: true
---

Most teams building with AI rent it from a lab. Every call is billed by the token and sent to the lab's servers, so teams ration experiments: they try the safest idea, skip the second review, and stop an agent before it finishes exploring. Meanwhile the Mac on the desk, a machine that can run a capable open model, spends most of the day drawing browser tabs.

We started with that Mac.

FML, the Fast Model Loader, is a native inference engine written in Rust. It runs language models on Apple silicon Macs through MLX, Apple's machine-learning framework, and answers with the same API OpenAI uses. On long answers it generates 1.5 to 1.95 times as many tokens per second as MLX-LM, Apple's own engine, running the same model files on the same Mac. It runs on macOS 14 or later:

```
$ [NEED: install command]
$ fml serve --model qwen3-4b-4bit
```

## The hardware was ready first

On a Mac, models run through MLX, Apple's open-source framework for machine learning on its own chips. Apple silicon gives the CPU and the GPU one shared pool of memory, and for inference that matters more than anything else on the spec sheet. Generating each token means reading the model's weights out of memory, so what you can run depends on how much memory holds the model and how fast the chip reads it. A 70B model quantized to 4 bits (each weight stored in 4 bits instead of 16) needs roughly 40 GB. It won't fit on a 24 GB graphics card, and it fits on a 128 GB Mac with room to spare.

Training is a different job, one that needs far more arithmetic, plus memory for gradients and optimizer state on top of the weights, and NVIDIA's data-center GPUs win that work easily. Apple's design is weak for training and strong for inference, and inference is the work people do every day.

## Up to 1.95 times as fast as MLX-LM

Mac inference fell behind in the software. MLX-LM, llama.cpp, and Ollama all run open models on Apple silicon, and plenty of people use them every day. We measured FML against MLX-LM on one Mac on 30 November 2026, with both engines loading the same model files: SmolLM2 135M, Qwen3 0.6B, Llama 3.2 1B and Qwen3 4B. On long answers, one request at a time, FML generated 1.5 to 1.95 times as many tokens per second. With four requests running at once, it got through 1.4 to 1.8 times as much total work. It isn't faster everywhere: on short answers it can take longer than MLX-LM to return the first token. [NEED: the MLX-LM version tested, and a link to the benchmark script so readers can rerun it.]

The gap comes from [NEED: what FML does differently, in one or two plain sentences, such as how it loads weights into unified memory or schedules work on the GPU]. [NEED: one detail from building it that only the team could supply, such as the first time a cold load came in under a second, or a model that wouldn't fit until it did.]

## Why all of it is open source

An engine that promises your prompts stay on your machine should let you check. The FML source is public under [NEED: license], so anyone can read what it does with a prompt and rerun our benchmark on their own Mac. If you disagree with a choice we made, fork it. [NEED: repo link]

The engine is also the bottom of a stack. Everything Mokira builds on top of FML inherits its speed and its bugs, and we'd rather have more people looking for the bugs.

## What runs on top

FML is the first piece of Mokira, a company building private AI that runs on the machines you already own. Agents and apps sit above the engine, and they're only as fast as the model underneath them. Next on the roadmap is running models across every machine you own, and after that come agents that belong to you. We'll talk about the rest when it ships.

Your Mac was holding back. Install FML, run a model, and tell us what it does now, in [NEED: GitHub issues link] or at support@mokira.ai.
