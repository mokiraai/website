---
title: "Your AI shouldn't need Anthropic's permission"
summary: "An AI you control has to run on hardware that's privately yours."
order: 1
kind: "perspective"
author: "Florian Leibert"
authorship: "ai"
human_edited: true
human_edited_by: "Matt Trifiro"
published_at: "2026-12-29T07:00:00.000-06:00"
updated_at: "2026-12-29T11:36:32.637-06:00"
---

Software leaves you free when you can see what it does on your machine, switch off the parts you don't want, keep the versions you tested, and keep them running after the company that made it changes its mind. Claude fails all four. You rent it by the token, it runs on Anthropic's servers, and every one of those decisions belongs to Anthropic.

December showed how Anthropic uses that position. From December 15 to 27, it ran hidden device checks inside Claude Desktop on [something like 10% of consumer accounts](https://www.businessinsider.com/anthropic-collected-data-mobile-apps-controversial-claude-fraud-test-2026-12), and the iPhone and Android apps carried code for a similar test. Team and Enterprise accounts were left out, so the test ran on the individual customers with the least power to push back. Run offline on a Windows machine, the code filled in [136 fields](https://www.bleepingcomputer.com/news/security/anthropic-removes-claude-app-system-scanner-after-backlash/) about the device, according to the developers who took it apart. How much of that Anthropic received from real accounts isn't public. Anthropic removed it after users found it, and an Anthropic staffer conceded the code was broader than it needed to be. Axios reported [cancellations](https://www.axios.com/2026/12/29/anthropic-backlash-claude-secret-tracking-tool) and counted this as the second tracking mechanism Anthropic has pulled this year.

Twice in one year is a pattern. Each time, the people running Claude learned what it was doing on their devices from someone outside the company, after the code had already shipped. The model and the servers belong to Anthropic, so you can inspect neither, and finding out what the app did took people willing to pull its code apart.

I don't want an app on my computer that can collect 136 fields to decide whether I'm a fraud, and I don't trust a vendor that needed a backlash to stop.

## Anthropic decides which model answers you

Opus 5.6 [hands some requests about LLM pretraining, cybersecurity, biology, and cryptography to an older model](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6). You pick Opus 5.6, and depending on what you ask, an older model answers. Anthropic says it notifies you when that happens, and the decision is still Anthropic's. Anthropic calls these safeguards conservative. One of its own researchers [called Opus 5.6 "too paranoid,"](https://www.tomsguide.com/ai/claude/is-anthropics-newest-ai-too-safe-for-its-own-good-users-and-staffers-say-overcaution-is-hurting-productivity) and a Stanford PhD student reported that it removed protein sequences from training data without saying so.

The people Claude turns away are objecting, and some are leaving. [At least 305 researchers signed a letter](https://www.science.org/content/article/cryptographers-sound-alarm-ai-firms-limit-access-frontier-models) objecting to cryptography limits at Anthropic and OpenAI. One founder says refusals on financial-crime work [pushed his firm off Claude](https://unchainedcrypto.com/austin-campbell-says-his-firm-has-dropped-claude-over-financial-crime-refusals/) and onto other models, open-weight ones among them. Developers are writing the objection into their code, and a "MIT + No Claude" license reportedly reached [about 17,300 repositories by December 28](https://www.chosun.com/english/industry-en/2026/12/28/XZG4WYTERFHCPDPGLLZALWVJQA/).

An open model on your disk is the same file in December that it was in March, and it answers the same way because nobody can swap it out from under you. If its refusals block work you're allowed to do, you pick another model or a fine-tune, and your own logs show which one replied.

## Anthropic keeps your prompts

Anthropic now [stores self-serve API data from Opus 5.6 for 30 days](https://claude.com/changelog/claude-opus-5-6-data-retention). Enterprise customers can get zero retention, and companies without an Anthropic account team can apply for it. Everyone else gets the 30 days.

Retention changes what people are willing to type. They leave out the salary figure, the diagnosis, or the half-formed plan to quit, and the model answers a vaguer question than the one they had. A model running on your own computer reads the prompt in your computer's memory, and nothing about it has to leave the machine.

Local AI had a reputation for being slow, and the software earned it. We built FML, our inference engine for Apple silicon, to fix that. In our November tests on one Mac, FML generated [1.5 to 1.95 times as many tokens per second](https://www.mokira.ai/fml/) on long answers as MLX-LM, Apple's own package for running models, across four models from 135M to 4B parameters.

That speed comes from a Mac on your desk, with no per-token bill and no retention policy.

## Claude reaches as far as Washington allows

In June, a US order restricted foreign access to two Anthropic models. European firms that had built on Claude [moved work to Mistral and other alternatives](https://africa.businessinsider.com/news/they-could-pull-the-plug-on-us-the-european-firms-dropping-american-ai/g1m0lpx), and Business Insider's headline quoted their worry directly: "They could pull the plug on us." In September, a US appeals court [let the Pentagon's supply-chain-risk label on Anthropic stand](https://apnews.com/article/anthropic-supply-chain-risk-lawsuit-pentagon-95c3c9874989ad6f6f52f1744dbe2245). Article 19 says information should move regardless of frontiers, and Claude reaches only as far as the governments around Anthropic allow.

A hosted model is a service, and a government or a vendor can end a service with a policy change. Weights you've downloaded keep running after the policy changes, as long as the license lets you keep using them and the runtime doesn't call home for permission before it loads them. We plan to release Mokira's runtime as open source, so you'll be able to read what it does before it loads anything.

## What owning it costs

Anthropic's pitch is that the frontier is worth the rent, and for the hardest coding problems it sometimes is. Open models trail Anthropic's best by a few months, and a Mac with enough memory for a 27B model costs a few thousand dollars. When its drive fails, you replace it yourself.

For most of what people do with AI every day, that trade favors owning. Summarizing your inbox, searching years of your own notes, drafting a careful reply to your accountant, and reviewing a contract you'd rather nobody else saw all run well on a capable open model. That's also the work people most want to keep private, and the work where a 30-day retention window or a sudden switch to an older model costs the most.

## Article 19

[Article 19 of the Universal Declaration of Human Rights](https://www.un.org/en/about-us/universal-declaration-of-human-rights#:~:text=worship%20and%20observance.-,Article%2019,-Everyone%20has%20the), adopted by the UN General Assembly in 1948, protects the "freedom to hold opinions without interference and to seek, receive and impart information and ideas through any media and regardless of frontiers."

Mokira is building in this spirit. Each part of our software will ship as open source, so you'll be able to read what it does before you install it. An agent's memory lives in a folder of Markdown files that you can open and correct like any other file on your disk. The folder format is open, so your agent can move to another machine or another runtime with its memory intact, including runtimes we didn't write.

The next time Anthropic changes what its app collects, which model answers you, or how long it keeps your prompts, the decision will be Anthropic's, the way it was this month. If the model runs on your Mac, you can check the logs and keep running the version you tested.
