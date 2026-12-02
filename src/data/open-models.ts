// Notable open-weight language models for /learn/models/. A selection, not
// a census. Every figure comes from the model's official model card or launch
// post, linked in `source`; total and active are billions of parameters
// (active is null for dense models). `formats` lists common 4-bit downloads,
// with the precision a lab released in when it shipped quantized weights.
export interface OpenModel {
  id: string; name: string; family: string; publisher: string; released: string;
  total: number; active: number | null; license: string; context?: number;
  note: string; formats: string[]; source: string;
}
export interface Family { name: string; publisher: string; color: string }

export const CHECKED = 'December 2026';

// Families in lane order, front to back. Colours are picked to stay apart on the dark background.
export const FAMILIES: Family[] = [
  {
    "name": "Llama",
    "publisher": "Meta",
    "color": "#5a9bff"
  },
  {
    "name": "Muse",
    "publisher": "Meta",
    "color": "#9cc8ff"
  },
  {
    "name": "Qwen",
    "publisher": "Alibaba",
    "color": "#8b7bff"
  },
  {
    "name": "DeepSeek",
    "publisher": "DeepSeek",
    "color": "#4fd1c5"
  },
  {
    "name": "Kimi",
    "publisher": "Moonshot AI",
    "color": "#ff7a85"
  },
  {
    "name": "GLM",
    "publisher": "Z.ai",
    "color": "#ffc757"
  },
  {
    "name": "MiniMax",
    "publisher": "MiniMax",
    "color": "#ff9f5a"
  },
  {
    "name": "Gemma",
    "publisher": "Google",
    "color": "#c6ff3d"
  },
  {
    "name": "gpt-oss",
    "publisher": "OpenAI",
    "color": "#d9d8d2"
  },
  {
    "name": "Phi",
    "publisher": "Microsoft",
    "color": "#f07bff"
  },
  {
    "name": "Mistral",
    "publisher": "Mistral AI",
    "color": "#ff5f3d"
  },
  {
    "name": "Nemotron",
    "publisher": "NVIDIA",
    "color": "#3ddc84"
  },
  {
    "name": "Granite",
    "publisher": "IBM",
    "color": "#a3b1d6"
  },
  {
    "name": "OLMo",
    "publisher": "Ai2",
    "color": "#f5a3c7"
  }
];

export const MODELS: OpenModel[] = [
  {
    "id": "mixtral-8x7b",
    "name": "Mixtral 8x7B",
    "family": "Mistral",
    "publisher": "Mistral AI",
    "released": "2023-12",
    "total": 46.7,
    "active": 12.9,
    "license": "Apache 2.0",
    "context": 32768,
    "note": "Early open sparse mixture-of-experts model that ran well on one server",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://mistral.ai/news/mixtral-of-experts"
  },
  {
    "id": "mistral-large-2",
    "name": "Mistral Large 2",
    "family": "Mistral",
    "publisher": "Mistral AI",
    "released": "2024-07",
    "total": 123,
    "active": null,
    "license": "Mistral Research",
    "context": 131072,
    "note": "Large dense model with weights for research; commercial use needs a license",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://mistral.ai/news/mistral-large-2407"
  },
  {
    "id": "mistral-small-3-1",
    "name": "Mistral Small 3.1",
    "family": "Mistral",
    "publisher": "Mistral AI",
    "released": "2025-03",
    "total": 24,
    "active": null,
    "license": "Apache 2.0",
    "context": 131072,
    "note": "24B dense model with image input that fits on a single high-end GPU",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/mistralai/Mistral-Small-3.1-24B-Instruct-2503"
  },
  {
    "id": "mistral-large-3",
    "name": "Mistral Large 3",
    "family": "Mistral",
    "publisher": "Mistral AI",
    "released": "2025-12",
    "total": 675,
    "active": 41,
    "license": "Apache 2.0",
    "context": 262144,
    "note": "Mistral's first large MoE, released under Apache 2.0",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/mistralai/Mistral-Large-3-675B-Instruct-2512"
  },
  {
    "id": "mistral-small-4",
    "name": "Mistral Small 4",
    "family": "Mistral",
    "publisher": "Mistral AI",
    "released": "2026-03",
    "total": 119,
    "active": 6.5,
    "license": "Apache 2.0",
    "context": 262144,
    "note": "The Small line moves to MoE: 119B total with about 6.5B active",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/mistralai/Mistral-Small-4-119B-2603"
  },
  {
    "id": "mistral-large-4",
    "name": "Mistral Large 4",
    "family": "Mistral",
    "publisher": "Mistral AI",
    "released": "2026-10",
    "total": 1000,
    "active": 52,
    "license": "Mistral Ecosystem Open-Weight (modified MIT)",
    "context": 1000000,
    "note": "Mistral's first trillion-parameter open-weight model, multimodal, 1M context",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/mistralai/Mistral-Large-4-1T-A52B"
  },
  {
    "id": "llama-3-1-8b",
    "name": "Llama 3.1 8B",
    "family": "Llama",
    "publisher": "Meta",
    "released": "2024-07",
    "total": 8,
    "active": null,
    "license": "Llama 3.1 Community",
    "context": 131072,
    "note": "Widely used small base for fine-tunes and local inference",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/meta-llama/Llama-3.1-8B-Instruct"
  },
  {
    "id": "llama-3-1-70b",
    "name": "Llama 3.1 70B",
    "family": "Llama",
    "publisher": "Meta",
    "released": "2024-07",
    "total": 70,
    "active": null,
    "license": "Llama 3.1 Community",
    "context": 131072,
    "note": "Mid-size dense model that became a common self-hosting default",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/meta-llama/Llama-3.1-70B-Instruct"
  },
  {
    "id": "llama-3-1-405b",
    "name": "Llama 3.1 405B",
    "family": "Llama",
    "publisher": "Meta",
    "released": "2024-07",
    "total": 405,
    "active": null,
    "license": "Llama 3.1 Community",
    "context": 131072,
    "note": "Meta's largest dense model; the biggest dense open model of 2024",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/meta-llama/Llama-3.1-405B-Instruct"
  },
  {
    "id": "llama-3-2-3b",
    "name": "Llama 3.2 3B",
    "family": "Llama",
    "publisher": "Meta",
    "released": "2024-09",
    "total": 3.21,
    "active": null,
    "license": "Llama 3.2 Community",
    "context": 131072,
    "note": "Small text model aimed at phones and edge devices",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/meta-llama/Llama-3.2-3B-Instruct"
  },
  {
    "id": "llama-3-3-70b",
    "name": "Llama 3.3 70B",
    "family": "Llama",
    "publisher": "Meta",
    "released": "2024-12",
    "total": 70,
    "active": null,
    "license": "Llama 3.3 Community",
    "context": 131072,
    "note": "Refreshed 70B said to approach 405B quality at a fraction of the size",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/meta-llama/Llama-3.3-70B-Instruct"
  },
  {
    "id": "llama-4-scout",
    "name": "Llama 4 Scout",
    "family": "Llama",
    "publisher": "Meta",
    "released": "2025-04",
    "total": 109,
    "active": 17,
    "license": "Llama 4 Community",
    "context": 10000000,
    "note": "Meta's first MoE Llama; advertised a 10M-token context",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/meta-llama/Llama-4-Scout-17B-16E-Instruct"
  },
  {
    "id": "llama-4-maverick",
    "name": "Llama 4 Maverick",
    "family": "Llama",
    "publisher": "Meta",
    "released": "2025-04",
    "total": 400,
    "active": 17,
    "license": "Llama 4 Community",
    "context": 1000000,
    "note": "128-expert MoE sibling of Scout; the last Llama release",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/meta-llama/Llama-4-Maverick-17B-128E-Instruct"
  },
  {
    "id": "muse-glimmer-30b",
    "name": "Muse Glimmer 30B",
    "family": "Muse",
    "publisher": "Meta",
    "released": "2026-08",
    "total": 29.6,
    "active": null,
    "license": "Apache 2.0",
    "context": 131072,
    "note": "Meta's first open release after Llama 4; dense, built for a single GPU",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/meta-models/Muse-Glimmer-30B"
  },
  {
    "id": "muse-spark-open",
    "name": "Muse Spark Open",
    "family": "Muse",
    "publisher": "Meta",
    "released": "2026-10",
    "total": 816,
    "active": 42,
    "license": "Muse Model License",
    "context": 1000000,
    "note": "Open-weight version of Meta's Muse Spark; 256-expert MoE",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/meta-models/Muse-Spark-Open-816B-A42B"
  },
  {
    "id": "qwen2-5-7b-instruct",
    "name": "Qwen2.5-7B-Instruct",
    "family": "Qwen",
    "publisher": "Alibaba",
    "released": "2024-09",
    "total": 7.61,
    "active": null,
    "license": "Apache 2.0",
    "context": 131072,
    "note": "Popular small model for local use and fine-tuning",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/Qwen/Qwen2.5-7B-Instruct"
  },
  {
    "id": "qwen2-5-72b-instruct",
    "name": "Qwen2.5-72B-Instruct",
    "family": "Qwen",
    "publisher": "Alibaba",
    "released": "2024-09",
    "total": 72.7,
    "active": null,
    "license": "Qwen License",
    "context": 131072,
    "note": "Strong dense 72B that set the bar for open models in late 2024",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/Qwen/Qwen2.5-72B-Instruct"
  },
  {
    "id": "qwen3-30b-a3b",
    "name": "Qwen3-30B-A3B",
    "family": "Qwen",
    "publisher": "Alibaba",
    "released": "2025-04",
    "total": 30.5,
    "active": 3.3,
    "license": "Apache 2.0",
    "context": 32768,
    "note": "Small MoE that runs fast on laptops; hybrid thinking mode",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/Qwen/Qwen3-30B-A3B"
  },
  {
    "id": "qwen3-235b-a22b",
    "name": "Qwen3-235B-A22B",
    "family": "Qwen",
    "publisher": "Alibaba",
    "released": "2025-04",
    "total": 235,
    "active": 22,
    "license": "Apache 2.0",
    "context": 32768,
    "note": "Flagship of the Qwen3 release, with switchable thinking mode",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/Qwen/Qwen3-235B-A22B"
  },
  {
    "id": "qwen3-coder-480b-a35b-instruct",
    "name": "Qwen3-Coder-480B-A35B-Instruct",
    "family": "Qwen",
    "publisher": "Alibaba",
    "released": "2025-07",
    "total": 480,
    "active": 35,
    "license": "Apache 2.0",
    "context": 262144,
    "note": "Large coding-agent MoE trained for repository-scale tasks",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/Qwen/Qwen3-Coder-480B-A35B-Instruct"
  },
  {
    "id": "qwen3-coder-next",
    "name": "Qwen3-Coder-Next",
    "family": "Qwen",
    "publisher": "Alibaba",
    "released": "2026-02",
    "total": 80,
    "active": 3,
    "license": "Apache 2.0",
    "context": 262144,
    "note": "Coding model on the hybrid-attention Qwen3-Next design; 3B active",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/Qwen/Qwen3-Coder-Next"
  },
  {
    "id": "qwen3-5-397b-a17b",
    "name": "Qwen3.5-397B-A17B",
    "family": "Qwen",
    "publisher": "Alibaba",
    "released": "2026-02",
    "total": 397,
    "active": 17,
    "license": "Apache 2.0",
    "context": 262144,
    "note": "Multimodal MoE flagship mixing linear (Gated DeltaNet) and full attention",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/Qwen/Qwen3.5-397B-A17B"
  },
  {
    "id": "qwen3-5-27b",
    "name": "Qwen3.5-27B",
    "family": "Qwen",
    "publisher": "Alibaba",
    "released": "2026-02",
    "total": 27,
    "active": null,
    "license": "Apache 2.0",
    "context": 262144,
    "note": "Dense mid-size Qwen3.5 with image input",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/Qwen/Qwen3.5-27B"
  },
  {
    "id": "qwen3-5-4b",
    "name": "Qwen3.5-4B",
    "family": "Qwen",
    "publisher": "Alibaba",
    "released": "2026-03",
    "total": 4,
    "active": null,
    "license": "Apache 2.0",
    "context": 262144,
    "note": "Small multimodal Qwen3.5 for on-device use",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/Qwen/Qwen3.5-4B"
  },
  {
    "id": "qwen3-6-35b-a3b",
    "name": "Qwen3.6-35B-A3B",
    "family": "Qwen",
    "publisher": "Alibaba",
    "released": "2026-04",
    "total": 35,
    "active": 3,
    "license": "Apache 2.0",
    "context": 262144,
    "note": "Small MoE tuned for agentic coding",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/Qwen/Qwen3.6-35B-A3B"
  },
  {
    "id": "qwen3-8-2-4t-a95b",
    "name": "Qwen3.8-2.4T-A95B",
    "family": "Qwen",
    "publisher": "Alibaba",
    "released": "2026-08",
    "total": 2400,
    "active": 95,
    "license": "Qwen3.8-Max License (custom)",
    "context": 262144,
    "note": "First open release of a Qwen-Max-class model; thinking mode always on",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/Qwen/Qwen3.8-2.4T-A95B"
  },
  {
    "id": "deepseek-v3",
    "name": "DeepSeek-V3",
    "family": "DeepSeek",
    "publisher": "DeepSeek",
    "released": "2024-12",
    "total": 671,
    "active": 37,
    "license": "DeepSeek Model License",
    "context": 131072,
    "note": "MoE trained at a reported low cost that reset expectations for open models",
    "formats": [
      "FP8 (as released)",
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/deepseek-ai/DeepSeek-V3"
  },
  {
    "id": "deepseek-r1",
    "name": "DeepSeek-R1",
    "family": "DeepSeek",
    "publisher": "DeepSeek",
    "released": "2025-01",
    "total": 671,
    "active": 37,
    "license": "MIT",
    "context": 131072,
    "note": "Open reasoning model trained with large-scale reinforcement learning",
    "formats": [
      "FP8 (as released)",
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/deepseek-ai/DeepSeek-R1"
  },
  {
    "id": "deepseek-v3-2",
    "name": "DeepSeek-V3.2",
    "family": "DeepSeek",
    "publisher": "DeepSeek",
    "released": "2025-12",
    "total": 671,
    "active": 37,
    "license": "MIT",
    "context": 131072,
    "note": "Adds DeepSeek Sparse Attention to cut long-context cost",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/deepseek-ai/DeepSeek-V3.2"
  },
  {
    "id": "deepseek-v4-flash",
    "name": "DeepSeek-V4-Flash",
    "family": "DeepSeek",
    "publisher": "DeepSeek",
    "released": "2026-04",
    "total": 284,
    "active": 13,
    "license": "MIT",
    "context": 1000000,
    "note": "Smaller, cheaper V4 model with a 1M-token context",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/deepseek-ai/DeepSeek-V4-Flash"
  },
  {
    "id": "deepseek-v4-pro",
    "name": "DeepSeek-V4-Pro",
    "family": "DeepSeek",
    "publisher": "DeepSeek",
    "released": "2026-04",
    "total": 1600,
    "active": 49,
    "license": "MIT",
    "context": 1000000,
    "note": "1.6T-parameter V4 flagship with a 1M-token context, MIT licensed",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro"
  },
  {
    "id": "gemma-3-1b",
    "name": "Gemma 3 1B",
    "family": "Gemma",
    "publisher": "Google",
    "released": "2025-03",
    "total": 1,
    "active": null,
    "license": "Gemma Terms",
    "context": 32768,
    "note": "Text-only 1B model for phones and browsers",
    "formats": [
      "QAT Q4_0",
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/google/gemma-3-1b-it"
  },
  {
    "id": "gemma-3-27b",
    "name": "Gemma 3 27B",
    "family": "Gemma",
    "publisher": "Google",
    "released": "2025-03",
    "total": 27,
    "active": null,
    "license": "Gemma Terms",
    "context": 131072,
    "note": "Multimodal 27B designed to run on a single GPU",
    "formats": [
      "QAT Q4_0",
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/google/gemma-3-27b-it"
  },
  {
    "id": "gemma-4-e2b",
    "name": "Gemma 4 E2B",
    "family": "Gemma",
    "publisher": "Google",
    "released": "2026-04",
    "total": 5.1,
    "active": null,
    "license": "Apache 2.0",
    "context": 131072,
    "note": "On-device model: 5.1B with embeddings, about 2.3B effective; takes audio",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://gemma.ai/models/gemma-4/model-card/"
  },
  {
    "id": "gemma-4-26b-a4b",
    "name": "Gemma 4 26B A4B",
    "family": "Gemma",
    "publisher": "Google",
    "released": "2026-04",
    "total": 25.2,
    "active": 3.8,
    "license": "Apache 2.0",
    "context": 262144,
    "note": "Gemma's first MoE; Gemma moves to Apache 2.0 with this generation",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://gemma.ai/models/gemma-4/model-card/"
  },
  {
    "id": "gemma-4-31b",
    "name": "Gemma 4 31B",
    "family": "Gemma",
    "publisher": "Google",
    "released": "2026-04",
    "total": 30.7,
    "active": null,
    "license": "Apache 2.0",
    "context": 262144,
    "note": "Largest dense Gemma 4 model",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://gemma.ai/models/gemma-4/model-card/"
  },
  {
    "id": "gpt-oss-20b",
    "name": "gpt-oss-20b",
    "family": "gpt-oss",
    "publisher": "OpenAI",
    "released": "2025-08",
    "total": 21,
    "active": 3.6,
    "license": "Apache 2.0",
    "context": 131072,
    "note": "OpenAI's small open reasoning model; runs in about 16 GB of memory",
    "formats": [
      "MXFP4 (as released)",
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/openai/gpt-oss-20b"
  },
  {
    "id": "gpt-oss-120b",
    "name": "gpt-oss-120b",
    "family": "gpt-oss",
    "publisher": "OpenAI",
    "released": "2025-08",
    "total": 117,
    "active": 5.1,
    "license": "Apache 2.0",
    "context": 131072,
    "note": "OpenAI's first open-weight LLM since GPT-2; fits on one 80 GB GPU",
    "formats": [
      "MXFP4 (as released)",
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/openai/gpt-oss-120b"
  },
  {
    "id": "kimi-k2",
    "name": "Kimi K2",
    "family": "Kimi",
    "publisher": "Moonshot AI",
    "released": "2025-07",
    "total": 1000,
    "active": 32,
    "license": "Modified MIT",
    "context": 131072,
    "note": "1T-parameter MoE that became a common open choice for agentic coding",
    "formats": [
      "FP8 (as released)",
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/moonshotai/Kimi-K2-Instruct"
  },
  {
    "id": "kimi-k2-5",
    "name": "Kimi K2.5",
    "family": "Kimi",
    "publisher": "Moonshot AI",
    "released": "2026-01",
    "total": 1000,
    "active": 32,
    "license": "Modified MIT",
    "context": 262144,
    "note": "K2 update with native image input and agent-swarm features",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/moonshotai/Kimi-K2.5"
  },
  {
    "id": "kimi-k2-6",
    "name": "Kimi K2.6",
    "family": "Kimi",
    "publisher": "Moonshot AI",
    "released": "2026-04",
    "total": 1000,
    "active": 32,
    "license": "Modified MIT",
    "context": 262144,
    "note": "Long-horizon coding and multi-agent update to the K2 line",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/moonshotai/Kimi-K2.6"
  },
  {
    "id": "kimi-k3",
    "name": "Kimi K3",
    "family": "Kimi",
    "publisher": "Moonshot AI",
    "released": "2026-07",
    "total": 2800,
    "active": 104,
    "license": "Kimi K3 License",
    "context": 1048576,
    "note": "2.8T-parameter multimodal MoE, among the largest open-weight models released",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/moonshotai/Kimi-K3"
  },
  {
    "id": "kimi-k3-1-pro",
    "name": "Kimi K3.1 Pro",
    "family": "Kimi",
    "publisher": "Moonshot AI",
    "released": "2026-11",
    "total": 2800,
    "active": 104,
    "license": "Kimi K3.1 Pro License",
    "context": 1048576,
    "note": "Successor to K3 at the same size, aimed at full-project coding",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/moonshotai/Kimi-K3.1-Pro"
  },
  {
    "id": "glm-4-5-air",
    "name": "GLM-4.5-Air",
    "family": "GLM",
    "publisher": "Zhipu AI / Z.ai",
    "released": "2025-07",
    "total": 106,
    "active": 12,
    "license": "MIT",
    "context": 131072,
    "note": "Compact sibling of GLM-4.5 for agent and coding work",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/zai-org/GLM-4.5-Air"
  },
  {
    "id": "glm-4-5",
    "name": "GLM-4.5",
    "family": "GLM",
    "publisher": "Zhipu AI / Z.ai",
    "released": "2025-07",
    "total": 355,
    "active": 32,
    "license": "MIT",
    "context": 131072,
    "note": "MIT-licensed MoE built for agentic tool use and coding",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/zai-org/GLM-4.5"
  },
  {
    "id": "glm-5",
    "name": "GLM-5",
    "family": "GLM",
    "publisher": "Zhipu AI / Z.ai",
    "released": "2026-02",
    "total": 744,
    "active": 40,
    "license": "MIT",
    "context": 202752,
    "note": "Doubled GLM's scale to 744B for long-horizon agent tasks",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/zai-org/GLM-5"
  },
  {
    "id": "glm-5-3-flash",
    "name": "GLM-5.3-Flash",
    "family": "GLM",
    "publisher": "Zhipu AI / Z.ai",
    "released": "2026-08",
    "total": 320,
    "active": 18,
    "license": "MIT",
    "note": "Smaller MIT-licensed companion to GLM-5.3",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/zai-org/GLM-5.3-Flash"
  },
  {
    "id": "glm-5-3",
    "name": "GLM-5.3",
    "family": "GLM",
    "publisher": "Zhipu AI / Z.ai",
    "released": "2026-08",
    "total": 753,
    "active": 40,
    "license": "GLM-5.3 License (custom)",
    "note": "Coding-focused GLM flagship; weights followed the API by about two weeks",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/zai-org/GLM-5.3"
  },
  {
    "id": "minimax-m1",
    "name": "MiniMax-M1",
    "family": "MiniMax",
    "publisher": "MiniMax",
    "released": "2025-06",
    "total": 456,
    "active": 45.9,
    "license": "Apache 2.0",
    "context": 1000000,
    "note": "Hybrid linear-attention reasoning model with a 1M-token context",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/MiniMaxAI/MiniMax-M1-80k"
  },
  {
    "id": "minimax-m2",
    "name": "MiniMax-M2",
    "family": "MiniMax",
    "publisher": "MiniMax",
    "released": "2025-10",
    "total": 230,
    "active": 10,
    "license": "Modified MIT",
    "note": "10B-active MoE built for coding agents at low serving cost",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/MiniMaxAI/MiniMax-M2"
  },
  {
    "id": "minimax-m2-5",
    "name": "MiniMax-M2.5",
    "family": "MiniMax",
    "publisher": "MiniMax",
    "released": "2026-02",
    "total": 230,
    "active": 10,
    "license": "Modified MIT",
    "note": "Same 230B/10B design as M2 with further agent and coding training",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/MiniMaxAI/MiniMax-M2.5"
  },
  {
    "id": "minimax-m3",
    "name": "MiniMax-M3",
    "family": "MiniMax",
    "publisher": "MiniMax",
    "released": "2026-06",
    "total": 428,
    "active": 23,
    "license": "MiniMax Community",
    "context": 1000000,
    "note": "Natively multimodal MoE with a 1M-token context",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/MiniMaxAI/MiniMax-M3"
  },
  {
    "id": "phi-4",
    "name": "Phi-4",
    "family": "Phi",
    "publisher": "Microsoft",
    "released": "2025-01",
    "total": 14.7,
    "active": null,
    "license": "MIT",
    "context": 16384,
    "note": "14B dense model trained heavily on synthetic data; strong at math",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/microsoft/phi-4"
  },
  {
    "id": "phi-4-mini-instruct",
    "name": "Phi-4-mini-instruct",
    "family": "Phi",
    "publisher": "Microsoft",
    "released": "2025-02",
    "total": 3.8,
    "active": null,
    "license": "MIT",
    "context": 131072,
    "note": "3.8B model for low-memory and on-device use",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/microsoft/Phi-4-mini-instruct"
  },
  {
    "id": "phi-4-reasoning-vision-15b",
    "name": "Phi-4-reasoning-vision-15B",
    "family": "Phi",
    "publisher": "Microsoft",
    "released": "2026-03",
    "total": 15,
    "active": null,
    "license": "MIT",
    "context": 16384,
    "note": "Multimodal reasoning model that decides when to think step by step",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/microsoft/Phi-4-reasoning-vision-15B"
  },
  {
    "id": "olmo-3-32b",
    "name": "Olmo 3 32B",
    "family": "OLMo",
    "publisher": "Ai2",
    "released": "2025-11",
    "total": 32,
    "active": null,
    "license": "Apache 2.0",
    "context": 65536,
    "note": "Fully open: weights, training data, code and checkpoints all published",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/allenai/Olmo-3-1125-32B"
  },
  {
    "id": "nvidia-nemotron-3-nano-30b-a3b",
    "name": "NVIDIA-Nemotron-3-Nano-30B-A3B",
    "family": "Nemotron",
    "publisher": "NVIDIA",
    "released": "2025-12",
    "total": 30,
    "active": 3.5,
    "license": "NVIDIA Nemotron Open Model",
    "context": 1000000,
    "note": "Hybrid Mamba-Transformer MoE with open training data",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B-BF16"
  },
  {
    "id": "nemotron-3-super",
    "name": "Nemotron 3 Super",
    "family": "Nemotron",
    "publisher": "NVIDIA",
    "released": "2026-03",
    "total": 120,
    "active": 12,
    "license": "NVIDIA Nemotron Open Model",
    "context": 1000000,
    "note": "Hybrid Mamba-Transformer MoE for agentic reasoning; data and recipes released",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://developer.nvidia.com/blog/introducing-nemotron-3-super-an-open-hybrid-mamba-transformer-moe-for-agentic-reasoning/"
  },
  {
    "id": "nemotron-3-ultra",
    "name": "Nemotron 3 Ultra",
    "family": "Nemotron",
    "publisher": "NVIDIA",
    "released": "2026-06",
    "total": 550,
    "active": 55,
    "license": "OpenMDW 1.1",
    "context": 1000000,
    "note": "Largest Nemotron, released with training data and post-training recipes",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B-BF16"
  },
  {
    "id": "granite-4-2-30b",
    "name": "granite-4.2-30b",
    "family": "Granite",
    "publisher": "IBM",
    "released": "2026-08",
    "total": 30,
    "active": null,
    "license": "Apache 2.0",
    "context": 131072,
    "note": "Dense enterprise reasoning model; long-context extension to 512K",
    "formats": [
      "GGUF Q4_K_M",
      "MLX 4-bit"
    ],
    "source": "https://huggingface.co/ibm-granite/granite-4.2-30b"
  }
];

/** Gigabytes for the weights at 4 bits, counting the scales: about 4.5 bits per weight. */
export const mem4 = (billions: number) => (billions * 4.5) / 8;
export const fmtParams = (b: number) => (b >= 1000 ? `${+(b / 1000).toFixed(2)}T` : b < 1 ? `${Math.round(b * 1000)}M` : `${+b.toFixed(1)}B`);
