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
updated_at: "2026-11-29T09:04:50.898-06:00"
---

Most people who use AI at work rent it as one bundle from one lab. The model, the harness that runs it, the memory and the interface arrive together, and your data travels to the lab's servers to be processed.

The bill shapes the work. When every token is billed by someone else, teams ration experiments. They try the safest idea, skip the second review, and stop an agent before it finishes exploring. Meanwhile the Mac on the desk, a machine that could run a capable open model, sits idle.

We started with that Mac.

## Built for answering, not for training

On a Mac, models run through MLX, Apple's own framework for machine learning on its chips. Apple silicon gives the CPU and the GPU one shared pool of memory, so a model doesn't have to be copied into separate graphics memory before it runs.

That design is weak for training a model and strong for inference. Inference is most of what people actually do with AI every day. The hardware is ready for it. The software around it mostly isn't.

## So we built an engine

FML, the Fast Model Loader, is the inference engine we wrote over MLX. Its job is narrow: make local models fast, and make them easy to set up on a Mac. Pick a model, load it, run it, on hardware you already own, with nothing leaving the machine.

It does one job, and it's meant to be one piece of something larger. The lowest piece of a system is the one everything above it depends on, so that's where we began.

## Why it's open source

FML is the first thing we're letting out, and all of it is open source. Read it, fork it, run it on your own machine. If your Mac has been holding back, we'd like to hear what it does once it stops.

More on what goes on top soon.
