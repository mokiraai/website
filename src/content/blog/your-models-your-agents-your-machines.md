---
title: "Your models, your agents, your machines"
summary: "Most teams rent AI as one bundle from one lab. Mokira is betting the other way, on small parts that each do one job and run on hardware you already own."
order: 1
kind: "perspective"
owner: "Matt Trifiro"
authorship: "ai"
human_edited: false
published_at: "2026-11-28T09:00:00-06:00"
updated_at: "2026-11-28T09:00:00-06:00"
---

Start with the question almost everyone asks at the start of a working day: what in my inbox actually needs my attention?

Mokira is built around a small moment. You download a local model, connect Gmail, and ask. The answer comes back as three things. Reply to Maya by 4 p.m., because her venue quote expires today. Review the revised budget, because Finance needs comments before tomorrow's meeting. Confirm Thursday's appointment, because the office asked for a reply today.

The answer is useful, but the detail that matters more sits in the corner of the card: *On this Mac*. Gmail supplied the messages and your Mac ran the model. Nothing about your inbox had to leave the machine to get a smart answer about it.

## The bundle everyone rents

Most companies that use AI rent it from one lab as a single package. The model, the harness that runs it, the memory and the interface ship together, and your data goes to the lab's servers to be processed. The labs are racing to make that package more complete, adding memory and connectors to the same subscription, on the assumption that the most complete bundle wins.

We're betting the other way, and the reasons are sitting on most people's desks.

Models keep improving. A team tied to one lab's bundle can't switch when a better model ships, because the harness, the memory and the interface came with the old one. Swapping the model means swapping everything that was welded to it.

A company's most useful data sits behind its own firewall, in systems like SAP. A bundle can only use that data by sending it to the lab's servers. A hosted tool can draw a chart in minutes, and getting it the company's own numbers is where the project stalls.

And every token is billed by someone else. So teams ration experiments, skip the second review, and stop an agent before it finishes, while the Macs and workstations on their own desks hold GPUs that could already run a capable open model and sit idle instead.

## Small parts that each do one job

Mokira borrows the Unix idea that each program does one thing well, and bigger systems come from connecting them. We hold every Mokira component to four conditions. It works alone, so you can adopt it without taking anything else. It has a published interface, and other pieces reach it through that interface and nothing else. It can be replaced without rewriting what sits above it. And it declares which versions of its dependencies it works with, so installing one app can't quietly break another.

All four have to hold. A platform whose pieces don't work alone is a bundle again, whatever it calls itself. Without published interfaces, pieces couple in ways nobody wrote down, and a change in one breaks another. If a piece can't be replaced, you're stuck with whichever model or harness came first.

Two pieces sit at the core. Mokira Mesh is the model runtime, a process that stays running, keeps models loaded and answers at one standard endpoint. Mokira Conductor is the agent harness: it wraps a model, sends it each turn, compacts the history when a long conversation outgrows the model's context window, reaches tools through MCP, and stops a model that has started going in circles. It ships as a library with a plain contract. If you want something, you call a function.

The two split the work by a simple rule. Sorting one email is a discrete request, and an app can send it straight to a model. A task that needs a plan and access to other software goes through the harness. An app picks the lowest piece that can do the job.

## Start with the hardware you own

Mokira runs on Apple silicon Macs, AMD GPUs and NVIDIA GPUs, and it starts with the Mac on purpose. Apple gives the CPU and GPU one shared pool of memory, so a model doesn't have to be copied into separate graphics memory before it can run. That makes a Mac a weak machine for training and a strong one for inference, and a great many professionals already own one. We're building an inference engine over MLX, Apple's machine-learning framework, to make local models fast there.

When a laptop isn't enough, the same endpoint reaches further. An app calls it the same way whether a small open model answers on your MacBook, a larger model answers on your team's GPU server, or a frontier model handles the hardest step. The interface stays one size while the power behind it changes, and the day a local model can find that late-payments report on its own, every app built on the stack can switch to it.

## Agents that belong to you

The piece that matters most to us is ownership. Everything an agent is lives in one folder on your machine: its settings, its conversation history, its saved prompts and schedules, and its memory, kept as plain Markdown you can open and read. Any compatible Mokira instance can load that folder and pick up the agent's work where it left off.

Apps sit on top of that folder and are meant to stay thin. Anything an app learns about you is meant to go into your agent's memory, where you can open it, so you can delete an app without losing what your agent knows and try a new one without risking anything. Switching models should keep the apps and knowledge you've already built up. When a business decision would make leaving Mokira harder without making your work better, we turn it down.

## What's being built

Three apps are in development, and each one is a test of the parts underneath. Mokira Code is a command-line coding agent that works in one linear thread. Mokira Assistant is a native Mac app that reads your Gmail and Google Calendar and lays your day out as a personal morning paper, with everything kept on your Mac; it has no server of its own, never sends mail and never deletes anything for good. Mokira Desktop organizes many threads into projects, each one an agent with its own memory that can talk to the others.

The first app shows the pieces fit together. A second app that reuses them unchanged shows they compose, and that's the claim we have to keep earning. It still starts with one question about your inbox, answered by a model running on the machine in front of you.
