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
updated_at: "2026-11-29T09:50:23.568-06:00"
---

Most people who use AI at work rent it from a lab. Every prompt is billed by the token and read on the lab's servers, and the bill changes how people work. Teams ration experiments: they try the safest idea, skip the second review, and stop an agent before it finishes exploring. Meanwhile the Mac on the desk, a machine that can run a 27B open model, spends most of the day drawing browser tabs.

We started with that Mac.

FML, the Fast Model Loader, is the inference engine we built to put it to work. Inference means running a trained model to get answers, which is most of what anyone does with AI on a given day. FML does that one job on Apple silicon, and nothing you type leaves the machine. On a MacBook Pro with an M4 Max and 128 GB of memory, it loads Qwen 3.8 27B in 0.84 seconds from a cold start, returns the first token in 31 milliseconds, and generates 142 tokens per second. It runs on macOS 14 or later:

```
$ [NEED: install command]
$ fml run qwen3.8-27b
```

## The hardware was ready first

On a Mac, models run through MLX, Apple's open-source framework for machine learning on its own chips. Apple silicon gives the CPU and the GPU one shared pool of memory, and for inference that matters more than anything else on the spec sheet. Generating each token means reading the model's weights out of memory, so what you can run depends on how much memory holds the model and how fast the chip reads it. A 70B model quantized to 4 bits (each weight stored in 4 bits instead of 16) needs roughly 40 GB. It won't fit on a 24 GB graphics card, and it fits on a 128 GB Mac with room to spare.

Training is a different job, one that needs far more arithmetic, plus memory for gradients and optimizer state on top of the weights, and NVIDIA's data-center GPUs win that work easily. Apple's design is weak for training and strong for inference, and inference is the work people do every day.

## 142 tokens a second on a laptop

Mac inference fell behind in the software. MLX-LM, llama.cpp, and Ollama all run open models on Apple silicon, and plenty of people use them every day. On the same MacBook Pro, running the same Qwen 3.8 27B at 4 bits with a 512-token prompt, they generate 41, 33, and 29 tokens per second. FML generates 142, about 3.5 times stock MLX. [NEED: benchmark date, the MLX-LM, llama.cpp, and Ollama versions tested, and a link to the benchmark script so readers can rerun it.]

The gap comes from [NEED: what FML does differently, in one or two plain sentences, such as how it loads weights into unified memory or schedules work on the GPU]. [NEED: one detail from building it that only the team could supply, such as the first time a cold load came in under a second, or a model that wouldn't fit until it did.]

## Why all of it is open source

An engine that promises your prompts stay on your machine should let you check. The FML source is public under [NEED: license], so anyone can read what it does with a prompt and rerun our benchmark on their own Mac. If you disagree with a choice we made, fork it. [NEED: repo link]

The engine is also the bottom of a stack. Everything Mokira builds on top of FML inherits its speed and its bugs, and we'd rather have more people looking for the bugs.

## What runs on top

FML is the first piece of Mokira, a company building private AI that runs on the machines you already own. Agents and apps sit above the engine, and they're only as fast as the model underneath them. Next on the roadmap is running models across every machine you own, and after that come agents that belong to you. We'll talk about the rest when it ships.

Your Mac was holding back. Install FML, run a model, and tell us what it does now, in [NEED: GitHub issues link] or at support@mokira.ai.
