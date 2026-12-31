---
title: "Local is not a place"
summary: "The next wave of AI infrastructure will be defined less by where a model runs than by whose system it belongs to."
order: 2
kind: "perspective"
author: "Florian Leibert"
authorship: "human_and_ai"
human_edited: true
human_edited_by: "Matt Trifiro"
published_at: "2026-12-02T13:09:36.672-06:00"
updated_at: "2026-12-25T19:15:00.000-06:00"
---

"Local AI" sounds like a location, a model running on your laptop instead of on someone else's server. That definition describes where the model runs and leaves out why people run it there. They run models locally because nobody bills them by the token and their prompts stay on hardware they control. Neither one requires the model to sit on your laptop. You still get both when the model runs on a teammate's Mac Studio or on a GPU server you rent in a data center, as long as you decide which models run there, where your data can go, and when an outside service gets involved.

Most teams building with AI buy it as a bundle instead: one lab's model, run by that lab's software on that lab's servers, billed by the token. We think per-token billing is the worst default in the business because it makes teams ration their experiments. They try the safest idea, skip the second review, and stop an agent before it finishes exploring. We build Mokira without a meter, and every change we make gets two or three independent agent reviews. In six or seven months of working that way, traditional CI hasn't caught a problem those reviews missed.

Getting out of the bundle means running each piece of it yourself, on machines you choose, and the [Mokira stack](https://www.mokira.ai/stack/) is the software for that. The way to get all of it is [Mokira Desktop](https://www.mokira.ai/desktop/), a Mac app in early access that answers questions about your company's files with an open model on your own Mac.

## Built from composable parts

Mokira runs from the hardware you already own up to the apps you use. At the bottom is your Mac. [FML](https://www.mokira.ai/fml/) loads and runs models on it, and [Mokira Mesh](https://www.mokira.ai/mesh/) connects that Mac to other machines and runs models on them too. [Mokira Conductor](https://www.mokira.ai/conductor/) sits above Mokira Mesh and runs your agents. On top sit Mokira Desktop, [Mokira Code](https://www.mokira.ai/code/), and any app built after them, starting with [Mokira Studio](https://www.mokira.ai/studio/), which is coming soon.

<figure class="pfig pstack">
<ol role="list">
<li class="top"><span class="fn">Apps</span><span class="fapps">
<span><a href="https://www.mokira.ai/desktop/"><b>Mokira Desktop</b></a> <em>Early access</em></span>
<span><a href="https://www.mokira.ai/code/"><b>Mokira Code</b></a> <em>Early build</em></span>
<span><a href="https://www.mokira.ai/studio/"><b>Mokira Studio</b></a> <em>Coming soon</em></span>
</span></li>
<li class="l3"><span class="fn">03</span><span class="ft"><a href="https://www.mokira.ai/conductor/"><b>Mokira Conductor</b></a> <small>Runs your agents</small></span> <em>Installs with Desktop</em></li>
<li class="l2"><span class="fn">02</span><span class="ft"><a href="https://www.mokira.ai/mesh/"><b>Mokira Mesh</b></a> <small>Connects your machines</small></span> <em>Installs with Desktop</em></li>
<li class="l1"><span class="fn">01</span><span class="ft"><a href="https://www.mokira.ai/fml/"><b>FML</b></a> <small>Loads and runs the models</small></span> <em>Early build</em></li>
<li class="hw"><span class="fn">Hardware</span><span class="ft"><b>Your Mac</b> <small>And the other machines on your hub</small></span></li>
</ol>
<figcaption>The Mokira stack, bottom to top, and where each part stands in December 2026.</figcaption>
</figure>

We build the parts [the way Unix was built](https://www.mokira.ai/composability/). Each one does useful work alone, reaches the others only through a published interface, can be replaced without rewriting what sits above it, and declares which versions of the parts below it it works with. A stack that misses any of the four is a bundle, and bundles are what we're trying to get people out of. Much of the stack will ship as open source, with each part on its own schedule and with its own launch. Some of us did this before at Mesosphere, releasing infrastructure one component at a time.

Mokira Mesh and Mokira Conductor install once per machine as one shared copy that every app uses. Each app declares which versions it works with, and the installer respects the declaration, so installing one app leaves every other app working.

## Your Mac was holding back

Apple silicon gives the CPU and GPU one shared pool of memory. A model has to sit in memory the GPU can reach, and on a Mac that's nearly all of it. A 70B model [quantized to 4 bits](https://www.mokira.ai/learn/model-names/) (each weight stored in 4 bits instead of 16) takes about 35 GB, so a 128 GB Mac holds it with room to spare, and a 24 GB graphics card can't fit it at all. The same design makes these chips poor for training and very good for inference. Most of them spend the day drawing browser tabs.

## FML runs the model

FML, the Fast Model Loader, is a native inference engine written in Rust. It runs open models through MLX, Apple's machine-learning framework, and answers with the same API OpenAI uses, so anything that already talks to ChatGPT can talk to a model on your Mac. MLX-LM, Ollama, and LM Studio already do this job and are widely used. We built FML to be faster.

On November 30, 2026, we ran FML against stock MLX-LM on one Apple silicon Mac, with both engines loading the same model files and GuideLLM 0.8.1 sending the requests. On long answers, one request at a time, FML generated 1.5 to 1.95 times as many tokens per second across four models from 135M to 4B parameters. With four requests running together, it got through 1.4 to 1.8 times as much total work. On short answers, two of the models were slower to start on FML. Llama 3.2 1B took 213 milliseconds to return its first token on FML and 22 on MLX-LM. The conditions behind every number are in the [FML note](https://www.mokira.ai/fml/).

<figure class="pfig ptab">
<table>
<thead><tr><th scope="col">Model</th><th scope="col">FML</th><th scope="col">MLX-LM</th><th scope="col">FML ahead</th></tr></thead>
<tbody>
<tr><th scope="row">SmolLM2 135M</th><td>38.1</td><td>20.0</td><td><b>1.91×</b></td></tr>
<tr><th scope="row">Qwen3 0.6B</th><td>34.4</td><td>19.9</td><td><b>1.73×</b></td></tr>
<tr><th scope="row">Llama 3.2 1B</th><td>48.7</td><td>25.0</td><td><b>1.95×</b></td></tr>
<tr><th scope="row">Qwen3 4B</th><td>19.6</td><td>12.8</td><td><b>1.53×</b></td></tr>
</tbody>
<tbody class="big">
<tr><th scope="row">Qwen4 35B-A3B <small>separate run</small></th><td>50–57</td><td>Didn’t run</td><td>n/a</td></tr>
</tbody>
</table>
<figcaption>Tokens per second on 256-token answers, one request at a time. Higher is better. The first four are from November 30. The 35B model ran on December 23 on an M5 Max with 128 GB, and the MLX-LM build we tested couldn’t run it. Compare engines across a row, not the 35B row with the ones above it.</figcaption>
</figure>

FML's slower start is a trade that pays off as answers get longer. With Llama 3.2 1B, short answers started about a fifth of a second later than on MLX-LM, and 256-token answers finished in about half the time.

Running the model is only part of the engine's job. FML reads a model's files and settings before loading it and turns away a broken or half-finished download instead of failing partway through. When several requests arrive together, it decides how many to run at once and queues the rest. It tracks how much of the Mac's memory its models use, so it doesn't starve everything else on the machine, and it can snapshot and search a code repository so a coding agent pulls in the files that matter.

FML is an early build. It mostly runs the Llama and Qwen families, some models don't load yet, and we haven't qualified it on specific models and Macs.

## Mokira Mesh holds the state

Running a local model is usually a one-machine job. You download weights, start a runtime, and point an application at a port, and the application talks to that runtime until you ask for something the machine can't fit in memory.

Turn on Mokira Mesh and your Mac joins a hub, a group of people, agents, and machines working together. The machines connect over WireGuard, and Mokira Mesh is the same program on a laptop as on a server, so one hub can hold a MacBook Air with 16 GB, a teammate's Mac Studio with 128 GB, and an office workstation with an NVIDIA GPU. When a question needs more than your laptop can hold, Mokira Mesh sends it to a machine that runs a bigger open model. A scheduled job can run on another machine while your Mac sleeps. You can join a hub for each team you work with, and each hub keeps a registry of its agents, so your agent can find a teammate's and ask what it knows, within the sharing its owner set.

Everything above Mokira Mesh calls one standard model endpoint, the way it would call any model provider. Behind that endpoint can sit a small open model on your Mac, a larger one on the team's GPU server, or a frontier model for the hardest step in a task, and an app moves up or down a size with no change to its code. A developer shipping an app can have it call Mokira Mesh on the user's own machine, so the user gets a model without handing the developer an API key.

Connecting the machines is the easy part, since WireGuard and Tailscale already do it. Sending a prompt across a network costs almost nothing, and sending 50 gigabytes of model weights is where simple distributed setups fall over. A chat request also looks stateless, but the machine answering it builds a cache of the conversation in memory, and in a long coding session that cache can reach tens of gigabytes. Move the session to another machine and the new one has to reread the whole conversation before it answers, which can take minutes for a large model. Mokira Mesh has to keep each conversation on the machine that already has its cache and move it only when the wait is worth it, and that's the main reason it sits low in the stack.

Rented machines are where the definition of local gets tested, and they're where Mokira Mesh is headed. A team that rents a multi-GPU server for a heavy release cycle should be able to add it to the hub the way you add a device to Tailscale, then hand it back when the release ships with its disks erased and its keys revoked. A server in a colocation facility still sits in someone else's building, where the provider's staff and systems can reach it, so work sent there should be able to require measured boot, hardware attestation, encrypted memory, or confidential GPU enclaves. Those are hardware features that let the team check what software a remote machine is running and keep its memory unreadable to the host. A team should be able to write rules like these and have Mokira Mesh enforce them on every job:

- This directory never leaves this laptop, even when that limits which models are large enough to read it.
- This repository runs on our office workstation and on rented servers that pass attestation.
- Calls to frontier APIs need approval for each task, and secrets are redacted before anything is sent.
- Project servers lose their keys when their lease ends.

## Mokira Conductor keeps the agent from going in circles

A model answers one turn, and a harness keeps the conversation going. Mokira Conductor is that harness, the software that wraps a model, sends it each turn, and runs the tools it asks for. Ask enough questions and the history no longer fits in the model's context window, so Mokira Conductor compacts it. When the model needs to act, Mokira Conductor runs its tool calls through MCP. And when the model goes wrong, something has to notice. We watched a model spend an hour choosing option A, then B, then A again. Mokira Conductor has the end conditions that stop a loop like that, surface the problem, and tell the model what to do next.

Mokira Conductor holds no state of its own. It ships as a library with a small contract, and if you want something, you call a function. We split it out of Mokira Code so Mokira Desktop, and any app after it, could use the harness without inheriting a terminal interface. Memory works the same way, as read and write functions behind a storage adapter that decides where the memory is kept. Memory one app keeps to itself can't help a second app, so it lives in the shared library. An app doesn't need the harness for every call, either. Sorting one email can go straight to a model through Mokira Mesh, and a task that needs a plan and access to other software goes through Mokira Conductor.

Coding agents will build most of the apps that run on this stack, and an agent takes the easiest path in front of it. If the Mokira Conductor SDK is the easiest way to give an app memory, tools, and a model, an agent asked to build something will build a Mokira app. If it isn't, the agent writes its own version of each piece, and the app it produces composes with nothing.

## Mokira Desktop sits on top

Mokira Desktop is the app that puts the whole stack to work. You choose a folder (a new one, or one you already keep, such as an Obsidian vault), connect GitHub and Linear, and ask questions in your own words. Desktop indexes the folder on your Mac, newest month first, so it can answer within minutes. Suppose your notes cover three pilots that didn't convert. Ask why, and an open model on your Mac reads `customers/pilots.md` where it sits and tells you two stalled waiting for single sign-on and the third never finished setup after its champion changed jobs.

<figure class="pfig pshot">
<div class="shot">
<a href="/blog/mokira-desktop-start.webp"><img src="/blog/mokira-desktop-start.webp" width="2000" height="1244" alt="The Mokira Desktop start screen. It asks what you would like to work on and offers four starting points: build something, work with documents, create a personal assistant, or just chat. The model picker under the message box reads DeepSeek V4.1 Flash, Mesh." /></a>
<i style="left:17.6%;top:15.7%" aria-hidden="true">1</i><i style="left:54.5%;top:33.2%" aria-hidden="true">2</i><i style="left:60.9%;top:97.2%" aria-hidden="true">3</i>
</div>
<ol>
<li>Each agent you create gets its own place in the sidebar.</li>
<li>Open a project folder, or start from documents you already have.</li>
<li>The model, and where it runs. Here that’s DeepSeek V4.1 Flash, reached through Mokira Mesh.</li>
</ol>
<figcaption>The Mokira Desktop start screen, before the first agent.</figcaption>
</figure>

Threads in Desktop are organized into projects, and each one is an agent with its own memory and history. Mokira Code, a coding agent for the terminal, runs on the same stack and shares the same installed copy of Mokira Mesh and Mokira Conductor. Mokira Studio, an app builder that's coming soon, will too. Mokira has an open API, so the next app on the stack doesn't have to be ours.

## Control without owning every machine

The usual cloud-versus-local argument offers two choices. You buy every GPU yourself, or you hand your workflows to someone else's platform. A hub separates control from ownership. You own the hardware that keeps your most sensitive data, rent capacity when renting is cheaper, and run all of it under one set of rules.

You control an AI setup when you can do all five of these:

- Inspect the runtime.
- See where your context travels.
- Pin a model version for as long as you need it.
- Move workloads between providers.
- Walk away without losing anything.

A laptop on your desk fails that test if its best features only work through a vendor's cloud. A rented server a thousand miles away passes it if you hold the keys, control the image, and can shut it down in five minutes without breaking a workflow. Leaving has to stay cheap, which is why each layer of the stack can be replaced and why Desktop keeps its memory as files in your folder.

## Install Mokira Desktop

Local, in the sense we're building for, is the set of machines you hold the keys to, including the laptop you carry, the workstation in the office, and the server you rented for the release and will hand back when it ships. The first machine in that set is probably the Mac you're reading this on.

Installing Mokira Desktop puts the whole stack on it: FML to run the models, Mokira Mesh to connect your Mac to your team's machines when you turn it on, and Mokira Conductor to run your agent. [Ask for early access](https://www.mokira.ai/desktop/) and we'll write when your invite is ready. Then point Desktop at the folder you already keep, connect GitHub and Linear, and ask it the question you'd otherwise spend an afternoon digging for. When it gets something wrong, tell us at support@mokira.ai.
