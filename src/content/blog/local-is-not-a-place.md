---
title: "Local is not a place"
summary: "The next wave of AI infrastructure will be defined less by where a model runs than by whose system it belongs to."
order: 1
kind: "perspective"
author: "Florian Leibert"
authorship: "human_and_ai"
human_edited: true
human_edited_by: "Matt Trifiro"
published_at: "2026-12-02T13:09:36.672-06:00"
updated_at: "2026-12-14T16:00:00.000-06:00"
---

"Local AI" sounds like a location, a model running on your laptop instead of on someone else's server. 

That definition is too small for what people want from it. They run models locally because nobody bills them by the token and their prompts stay on hardware they control. Both of those survive a second machine. The workstation under your desk can keep them, and so can a GPU server you rent in a data center, as long as you decide which models run on it, where your data can go, and when an outside service gets involved. A server in someone else's building can still behave like one of your own machines.

Mokira builds for that boundary: models you run, on machines you choose. Most teams building with AI rent it from one lab instead, call by call, and every prompt is billed by the token and read on the lab's servers. We think per-token billing is the worst default in the business, because it makes teams ration their experiments. They try the safest idea, skip the second review, and stop an agent before it finishes exploring.

We started with the Mac on the desk, which can run a capable open model, but spends its day drawing browser tabs.

## **What runs on your Mac**

FML, the Fast Model Loader, is our inference engine for Apple Silicon. On November 30 we ran it against stock MLX-LM on one Apple silicon Mac, with both engines loading the same model files and GuideLLM 0.8.1 sending the requests. On long answers, one request at a time, FML generated 1.5 to 1.95 times as many tokens per second across four models from 135M to 4B parameters. On short answers it can be slower to return the first token. The numbers and the conditions behind them are in [the FML note](/fml/).

```
$ fml serve --model <model-folder> --port 8080
```

Nothing you type leaves the machine, and [the source is on GitHub](https://github.com/mokiraai/fml) so you can check that. A Mac can do this work because Apple silicon gives the CPU and GPU one shared pool of memory. Generating each token means reading the model's weights out of memory, so a 128 GB Mac fits a 70B model quantized to 4 bits (each weight stored in 4 bits instead of 16\) with room to spare, and a 24 GB graphics card can't fit it at all.

## **Add the machines you already own**

Running a local model is usually a one-machine job. You download weights, start a runtime, and point an application at a port, and the application talks to that runtime until you stop it or ask for something the machine can't fit in memory.

We're building software that joins your machines into a mesh so a model on one can serve work from another. On a mesh, an application describes what a task needs and a scheduler decides which machine runs it. Autocomplete needs an answer before you type the next character, so it stays on your laptop and never waits on the network. Indexing a 5,000-page client archive takes hours, and the documents can't leave company hardware, so the job goes to the office workstation and the index stays there with them. Both requests look the same to the application, which states the requirement (fast, or kept on owned hardware) and lets the scheduler find a machine that meets it. Add another machine to the mesh and the same applications start using it without changes.

A mesh also keeps working while your laptop sleeps. Ask an agent to summarize your email every morning, and the request becomes a scheduled job with its prompt, its timing, and the agent's memory attached. On your Mac alone, that job runs only while the machine is awake. On a mesh, the scheduler hands it to an available machine, so the summary is waiting when you open the lid.

Meshes can be shared, too. You can join several at once, one for each team you work with, and a colleague you invite brings their own machines along. Their agents can then find yours and ask questions within the permissions each of you sets.

## **Rent a machine and add it to the mesh**

Rented machines are where the definition of local gets tested. Suppose a five-person engineering team works this way. Each developer's laptop runs small quantized models, the office has a shared workstation for longer context windows, and during a heavy release cycle the team rents a dedicated multi-GPU server in a data center for a repository review too big for anything in the office.

That server is a machine the team runs, with a different billing arrangement from the laptops. The team picks its runtime, the models installed on it, what it can reach on the network, and when it's switched on. Running it can't turn into a second job maintaining Kubernetes clusters, custom overlay tunnels, and fragile model-serving scripts. If leaving a cloud API means hiring a full-time infrastructure engineer, most teams will rightly stay put. Adding a server to a mesh should feel like adding a device to Tailscale: you sign in on the host, the mesh checks its state and sends it the team's rules, and from then on the scheduler decides what runs there.

Once it joins, the rented server shows up the same way the office workstation does. Say a developer closes a laptop to catch a train while a refactoring job is running on it. If the job has been saving checkpoints to the office workstation, the workstation picks up from the last one, finishes the run, and syncs the resulting branch back when the laptop reconnects.

When the release ships, the mesh moves the remaining jobs off the server, erases its disks, and revokes its keys, and the team stops paying. The work keeps running on the machines that remain.

## **Connecting machines is the easy part**

Tools like WireGuard and Tailscale already connect machines over encrypted links, and a mesh for models needs more than that. Its scheduler has to know what each machine can run, which model weights are already loaded into GPU memory, which machine holds each conversation's cache, and which data rules apply, across network links whose speeds differ by orders of magnitude.

Sending a prompt across a wide-area network costs almost nothing. Sending 50 gigabytes of model weights, or shipping gigabytes of repository context over and over, is where simple distributed setups fall over. A chat request looks stateless, but the machine answering it builds a cache of the conversation in memory, and in a long coding session that cache can reach tens of gigabytes. Move the session to another machine and the new one has to reread the whole conversation before it answers, which can take minutes for a large model. The scheduler has to keep each conversation on the machine that already has its cache and move it only when the wait is worth it.

People using a mesh should rarely see any of this. Their tools send work to one pool of compute, and the scheduler makes the trade-offs underneath. It picks between a machine 20 milliseconds away where the model is already loaded and a cold load on the local machine. It pauses an overnight indexing run so an interactive debugging session gets GPU memory right away. When the office uplink drops, it decides whether to queue work locally or send it to a rented server. We think decisions like these are most of what we're building, and the encrypted network is there so the scheduler can make them.

## **Privacy is a policy you write down**

A dedicated server in a colocation facility sits in someone else's building, and the provider's staff and systems can still reach it. Renting the whole box removes the noisy neighbors and leaves the provider. Treating single-tenant hardware as if it were in your own office is a security mistake, and engineers who take security seriously will stop reading the moment a vendor makes it.

So the trust boundaries have to be written down as rules and backed by cryptography where the hardware supports it. Work sent to a rented server can require measured boot, hardware attestation, encrypted memory, or confidential GPU enclaves, which are hardware features that let the team check what software a remote machine is running and keep its memory unreadable to the host. The keys stay with the team, and the server's disks are erased when the team gives it back.

A team should be able to write rules like these and have the mesh enforce them on every job:

* This directory never leaves this laptop, even when that limits which models are large enough to read it.  
* This repository runs on our office workstation and on rented servers that pass attestation.  
* Calls to frontier APIs need approval for each task, and secrets are redacted before anything is sent.  
* Project servers lose their keys when their lease ends.

Each kind of machine comes with its own trust assumptions. The mesh tracks them so engineers don't have to keep hostnames and API keys straight by hand.

## **Models are replaceable parts**

Most AI software today is built around one model. Prompts, tool schemas, and application logic get written to one provider's endpoint, and moving them later means rewriting them.

Swapping one model for another still breaks things, and anyone who has shipped a production agent knows how. Tokenizers split text differently, models follow structured-output formats with different reliability, tool-calling conventions differ, and a new embedding model makes every existing vector index useless until you rebuild it. On a mesh, an application asks for a tested capability, such as fast local autocomplete, strict schema extraction, or repository-scale code review, and evaluation checks confirm that new weights still meet it before they roll out. On the five-person team, a small model on each laptop interprets shell commands, the office workstation runs a mid-sized coding model that drafts routine edits, and a frontier-class open-weights model on the rented GPUs looks for subtle concurrency bugs.

When better weights ship next quarter, upgrading is a staged rollout inside your own infrastructure. You test the new model against existing workloads, rebuild indexes where the embeddings changed, and shift traffic over. On a Mac, trying new weights against yesterday's prompts is one FML command, and FML checks the model's files before it loads them, so a broken download fails at the start instead of halfway through a run.

## **Control without owning every machine**

The usual cloud-versus-local argument offers two choices. You buy every GPU yourself, or you hand your workflows to someone else's platform. A mesh separates control from ownership. You own the hardware that keeps your most sensitive data, rent capacity when renting is cheaper, and run all of it under one set of rules.

You control an AI setup when you can do all five of these:

* Inspect the runtime.  
* See where your context travels.  
* Pin a model version for as long as you need it.  
* Move workloads between providers.  
* Walk away without losing anything.

A laptop on your desk fails that test if its best features only work through a vendor's cloud. A rented server a thousand miles away passes it if you hold the keys, control the image, and can shut it down in five minutes without breaking a workflow.

Leaving has to stay cheap. A mesh that lets you add machines in minutes and then keeps your prompts, indexes, and scheduling rules in proprietary formats has rebuilt the lock-in it promised to remove.

## **Start with one Mac**

A Mokira setup starts on a single laptop and should grow without changing how you think about it. Adding a rented GPU server should feel like adding memory to a machine you already have. When a machine goes offline, work slows down and keeps going, and a new generation of models becomes routine maintenance. Local, in the sense we're building for, is the set of machines you hold the keys to, including the laptop you carry, the workstation in the office, and the server you rented for the release and will hand back when it ships.

Every part launches at the same time, FML included. When it does, install FML, run a model, and tell us what your Mac does with it, in [GitHub issues](https://github.com/mokiraai/fml/issues) or at support@mokira.ai. If your numbers beat ours, we want to see the machine.
