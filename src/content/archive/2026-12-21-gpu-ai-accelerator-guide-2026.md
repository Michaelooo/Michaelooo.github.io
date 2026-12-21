---
title: "2026 大模型 GPU / 加速器选型指南：Vera Rubin、MI455X、TPU v8 与国产芯片"
date: 2026-12-21
categories: ["AI"]
tags: ["GPU", "AI 芯片", "NVIDIA", "AMD", "TPU", "国产算力"]
readingMinutes: 18
---

![2026 大模型 GPU / 加速器选型指南](/blog-assets/gpu-2026/00-cover.png)

> **一句话结论：2026 年选加速器，先看显存带宽和 HBM 容量，再看每 token 成本，最后才看峰值算力。NVIDIA 的 Blackwell Ultra 已经放量、Rubin 进入早期出货；AMD 用 MI455X 的 432GB HBM4 和 Helios 机架把显存战打到了新高度；Google TPU 把第八代拆成了训练 8t 与推理 8i；国产阵营里昇腾 950 系列开始商用、寒武纪 690 量产、海光深算四号送样。**
>
> 数据口径：截至 **2026-12-21**，公开规格、官方定价页与第三方云价聚合；云价波动很快，签合同前以供应商实时报价为准。

## 一、2026 年格局：三条主线

![2026 年 12 月 AI 加速器格局：四条战线](/blog-assets/gpu-2026/01-landscape-2026.png)

### 1. 从 Blackwell 过渡到 Rubin

NVIDIA 在 2026 年 CES 发布 Vera Rubin 平台，Rubin GPU 采用 3nm 级工艺、3360 亿晶体管、288GB HBM4 和 22 TB/s 带宽，单卡 NVFP4 推理算力最高 50 PFLOPS（训练 35 PFLOPS），官方口径是「相比 Blackwell 每 token 成本降低最多 10 倍」。Rubin 在 2026 年下半年进入早期部署，2027 年才会大规模放量；2026 年真正在数据中心放量的主力仍是 B200、B300 和 GB300 NVL72。

### 2. AMD 把「显存容量」卷到 432GB

AMD 在 2026 年 7 月发布 MI455X（CDNA 5、432GB HBM4、23.3 TB/s、MXFP4 40.3 PFLOPS），并配套 72 卡 Helios 机架；11 月又补了 288GB 的 MI450X。ROCm 生态比 2025 年成熟，但 CUDA 依然是迁移成本最低的选择。

### 3. 云厂商自研芯片和国产芯片同时起量

Google 的 TPU v7 Ironwood 已公开定价（按需 $12/芯片·时），第八代 TPU 8t / 8i 在 2026 年 4 月发布并分家为训练与推理两条线；AWS Trainium3 已 GA，Capacity Blocks 价格做到 **$4.47/芯片·时**；Microsoft 在 10 月发布 Maia 300（288GB HBM4、18 TB/s），2027 年量产。国内方面，昇腾 950PR/950DT 在 2026 年陆续落地，寒武纪思元 690 年初量产，海光深算四号 12 月送样；多家媒体报道 2026 年中国市场国产 AI 芯片份额已超过六成。

## 二、旗舰参数横向对比

### 2.1 NVIDIA：Hopper → Blackwell → Rubin

| 规格 | H100 SXM | H200 SXM | B200 | B300（HGX/DGX） | GB300 NVL72（单卡） | Vera Rubin |
| --- | --- | --- | --- | --- | --- | --- |
| 架构 / 制程 | Hopper 4nm | Hopper 4nm | Blackwell 4nm | Blackwell Ultra 4nm | Blackwell Ultra 4nm | Rubin 3nm 级 |
| 显存 | 80GB HBM3 | 141GB HBM3e | 192GB HBM3e | 288GB HBM3e | 288GB HBM3e | 288GB HBM4 |
| 显存带宽 | 3.35 TB/s | 4.8 TB/s | 8.0 TB/s | 8.0 TB/s | 8.0 TB/s | 22 TB/s |
| FP16/BF16 稠密 | 989 TFLOPS | 989 TFLOPS | ~2.25 PFLOPS | ~2.25 PFLOPS | ~2.5 PFLOPS | — |
| FP8 稠密 | 1.98 PFLOPS | 1.98 PFLOPS | ~4.5 PFLOPS | ~4.5 PFLOPS | ~5 PFLOPS | — |
| FP4 / NVFP4 稠密 | — | — | ~9 PFLOPS | ~13.5 PFLOPS | ~15 PFLOPS | 50 PFLOPS（推理）/ 35 PFLOPS（训练） |
| 互联 | NVLink 4 900 GB/s | NVLink 4 900 GB/s | NVLink 5 1.8 TB/s | NVLink 5 1.8 TB/s | NVLink 5 1.8 TB/s；整机 130 TB/s | NVLink 6 3.6 TB/s |
| 单卡/整机功耗 | 700W | 700–1000W | ~1000W | 最高约 1100W | 整机约 135–142kW | NVL72 整机 227kW MaxP |
| 状态（2026-12） | 大规模供货 | 大规模供货 | 大规模供货 | Q1 2026 起放量 | Q4 2025 起放量 | 2026 下半年早期部署，2027 放量 |

补充：

- **H100 / H200**：H200 本质是 H100 的显存强化版，计算核心不变，但 141GB HBM3e 和 4.8 TB/s 对 128K+ 长上下文推理更友好。
- **B200 / B300**：B300（Blackwell Ultra）把 FP4 稠密算力从 B200 的约 9 PFLOPS 提到约 13.5 PFLOPS，显存从 192GB 提到 288GB；DGX B300 8 卡整机 FP4 为 144 PFLOPS（稀疏）/ 108 PFLOPS（稠密）。
- **GB300 NVL72**：72 卡一个 NVLink 域，GPU 总显存 20TB、聚合带宽 576 TB/s；整机 130 TB/s NVLink 交换带宽，面向超大规模 MoE 与推理。
- **Vera Rubin**：相比 Blackwell 是平台级换代，HBM4 带宽接近三倍、NVLink 6 翻倍；NVIDIA 宣称每瓦推理吞吐可达 Blackwell 的 10 倍。成本方面，第三方估算 NVL72 整机约 $7–8M，已有 576 卡、36 个月的披露合同价 $7.15/GPU·时；公开按需价基本是询价制。

### 2.2 AMD Instinct：从 MI300X 到 MI455X

| 规格 | MI300X | MI325X | MI350X | MI355X | MI450X | MI455X |
| --- | --- | --- | --- | --- | --- | --- |
| 架构 / 制程 | CDNA 3 / 5nm | CDNA 3 / 5nm | CDNA 4 / 3nm | CDNA 4 / 3nm | CDNA 5 / 2nm+3nm | CDNA 5 / 2nm+3nm |
| 显存 | 192GB HBM3 | 256GB HBM3e | 288GB HBM3e | 288GB HBM3e | 288GB HBM4 | **432GB HBM4** |
| 显存带宽 | 5.3 TB/s | 6.0 TB/s | 8.0 TB/s | 8.0 TB/s | 23.3 TB/s | 23.3 TB/s |
| 低精度算力 | FP16 1.31 PF / FP8 2.61 PF | 同 MI300X 级 | 支持 FP4/FP8 | FP4 最高 9.2 PF | MXFP4 40.3 PF / FP8 20.1 PF / FP16 5 PF | MXFP4 40.3 PF / FP8 20.1 PF / FP16 5 PF |
| 功耗 | 750W | 1000W | 1000W | 1400W | 液冷 | 液冷 |
| 发布/状态 | 量产 | 量产 | 2025-06 | 量产 | 2026-11 发布 | 2026-07 发布，Helios 出货 |

补充：

- **Helios 机架**：72 卡 MI455X、31TB HBM4、1.7 PB/s 聚合显存带宽、整机 2.9 EFLOPS FP4，功耗约 225–245kW；AMD 称已有 OpenAI、Meta、Anthropic、Microsoft、Oracle 等客户采用，第三方估算整机约 $5–5.5M。
- **软件生态**：ROCm 对 PyTorch、vLLM、SGLang 的支持已可用，AMD 还推出了 ROCm.AI 套件；但算子覆盖、调优工具链和社区规模仍落后 CUDA，迁移前建议先用真实模型验证。
- **AMD 官方对比口径**：AMD 声称 Helios 在部分推理负载上比 Rubin 每美元 token 多最多 30%、每卡吞吐高 10–15%，这是厂商内部数据，需独立评测复核。

### 2.3 Google TPU、AWS Trainium 与云厂商自研芯片

| 芯片 | 显存 | 显存带宽 | 算力 | 状态 / 定位 | 价格（2026-12） |
| --- | --- | --- | --- | --- | --- |
| TPU v5p | 95GB HBM | — | 459 TFLOPS BF16 | 上一代训练 | $4.20/芯片·时（按需） |
| TPU v6e（Trillium） | 32GB HBM | 1.64 TB/s | 918 TFLOPS BF16 | 推理 + 中小训练 | $2.70/芯片·时（按需） |
| TPU v7（Ironwood） | 192GB HBM | 7.37 TB/s | 4,614 TFLOPS（FP8） | 大规模推理/训练，已商用 | $12/芯片·时；3 年承诺 $5.40 |
| TPU 8t | 216GB HBM3e | 6.5 TB/s | 12.6 PFLOPS FP4 | 2026-04 发布，训练专用 | 未公开定价 |
| TPU 8i | 288GB HBM3e | 8.6 TB/s | 10.1 PFLOPS FP4；384MB SRAM | 2026-04 发布，推理专用 | 未公开定价 |
| AWS Trainium2 | 96GB HBM | 2.9 TB/s | 667 TFLOPS FP16 | 已大规模使用 | 约 $2.23/芯片·时 |
| AWS Trainium3 | 144GB HBM3e | 4.9 TB/s | 2.52 PFLOPS MXFP8 | 2025-12 GA，训练/推理 | $4.47/芯片·时（Capacity Blocks） |
| AWS Trainium4 | 2× 容量 | 5× 带宽 | 官方称 MXFP4 10× / MXFP8 5× | Coming Soon | 未公布 |
| Intel Gaudi 3 | 128GB HBM2e | — | 1,835 TFLOPS BF16 | 继续销售，路线图已转向 Xe GPU | — |
| Microsoft Maia 300 | 288GB HBM4 | 18 TB/s | 官方称能效提升 40% | 2026-10 发布，2027 量产 | 自用为主 |
| Azure Maia 200 | — | — | — | 上一代推理芯片 | 自用为主 |

补充：

- **TPU v7 性价比**：Google 官方称 Ironwood 的 FP8 峰值是 4,614 TFLOPS，单 Pod 可扩展到 9,216 芯片、42.5 EFLOPS；SemiAnalysis 2026 年 9 月的分析认为其每美元性能最高可比 B200 高约 50%。TPU 的约束仍是 GCP 锁定与 JAX/TensorFlow 优先，PyTorch 支持在第八代仍是 preview。
- **TPU 8 分家**：8t 面向大规模预训练和 embedding 负载，Superpod 可扩到 9,600 芯片；8i 面向推理、长上下文和 Agent 场景，Boardfly 拓扑最多 1,152 芯片。Google 称 8t 训练性价比最高提升 2.7 倍、8i 推理性价比最高提升 80%，但截至 2026 年 12 月公开价格表里仍只有 v7，8t/8i 尚未列出公开按需价。
- **Trainium3**：64 卡 UltraServer 按 Capacity Blocks 计价 $286.08/小时，折合 $4.47/芯片·时；AWS 声称比 H200 节省 30–50%，但部分第三方分析指出这依赖大批量、Neuron 适配后的模型，迁移成本也要算进去。
- **Intel**：Gaudi 3 仍在卖，但 Intel 已把 AI 加速器路线图重置为 Xe GPU 主线：Crescent Island（160GB 推理 GPU）计划 2026 下半年，Falcon Shores 转为内部开发平台，Jaguar Shores 是更长期产品。
- **Groq LPU**：仍主打超低延迟推理，适合特定交互场景，但显存容量和生态限制使其更像专用推理加速器，而非通用训练卡。

### 2.4 国产 AI 芯片

| 芯片 | 显存 / 带宽 | 算力 | 状态（2026-12） | 备注 |
| --- | --- | --- | --- | --- |
| 昇腾 910B | 64GB HBM2e / 1.2 TB/s | 320 TFLOPS FP16 | 大规模出货 | 生态以 CANN + MindSpore 为主 |
| 昇腾 910C | 64/128GB HBM / 3.2 TB/s | 约 H100 80% 级（厂商口径） | 规模量产 | CloudMatrix 384 超节点 |
| 昇腾 950PR | 128GB 自研 HiBL 1.0 / 1.6 TB/s | 1 PFLOPS FP8；约 400W | 2026 Q1 推出，主要面向 Prefill 推理 | 华为自研 HBM 首代 |
| 昇腾 950DT | 144GB 自研 HiZQ 2.0 / 4 TB/s | 1 PFLOPS FP8 / 2 PFLOPS FP4 级 | 2026 Q4 推出 | 面向训练与推理 |
| 寒武纪 MLU590 | 80GB 级 | 约 A100 80% | 规模化出货 | 推理与视觉/语音优化 |
| 寒武纪思元 690 | 196GB HBM3 | FP16 超过 700 TFLOPS | 2026 年初量产 | 双 die 封装；单价约 ¥19 万（渠道口径） |
| 海光深算四号 DCU-4G | 288GB / 7.2 TB/s | 2900 亿晶体管；对标 B300 约 70%（厂商口径） | 2026-12 发布，客户送样 | 3000W，芯粒架构，支持 MXFP4/NVFP4 |
| 昆仑芯 M100 | — | 对标 H20 级 | 2026 年底具备量产条件 | 百度自用 + 对外 |
| 昆仑芯 M300 | — | 更高规格 | 2027 推出 | 新架构 2028 |

补充：

- **昇腾**：2026 年昇腾 950 集群已开始商用，950PR 主打 Prefill 推理、950DT 面向训练；自研 HBM 是最大看点，但 FP4 峰值约为 GB300 的 13%（厂商/媒体对比），单芯片绝对算力仍落后 NVIDIA 一代以上。2027 年规划 Ascend 960。
- **寒武纪**：思元 690 是寒武纪 2026 年增长核心，采用双 die 封装、196GB HBM3；但 HBM 供应和产能爬坡是瓶颈。下一代思元 790 预计 2026 Q4 出货、2027 放量。
- **海光**：深算四号 DCU-4G 已向重点客户送样，量产预计要等 2027 年；最大优势仍是类 CUDA/ROCm 生态迁移成本低。
- **国产份额**：多家媒体援引产业数据称 2026 年中国市场国产 AI 芯片份额已超过六成，但高端训练卡与 HBM 供给仍有缺口。

## 三、训练场景怎么选

| 模型规模 | 推荐配置 | 备选方案 | 说明 |
| --- | --- | --- | --- |
| **< 10B** | RTX PRO 6000 96GB ×1–2 / RTX 5090 32GB ×2–4 | L40S ×1 / A100 80GB ×1 | 个人/小团队，优先显存与能效；QLoRA 可用消费卡 |
| **10B–70B** | H200 ×8 / MI350X ×8 | B200 ×8 / Trainium3 UltraServer / TPU v7 pod | 全量微调优先 8 卡 NVLink/Infinity Fabric 域 |
| **70B–200B** | B200 ×8 / B300 ×8 | MI355X ×8 / GB300 NVL72 切片 / TPU v7 | 显存与互联开始成为瓶颈，FP8/FP4 收益明显 |
| **200B–400B** | B300 ×8 / GB300 NVL72 | MI455X Helios / TPU 8t 预发布 / CloudMatrix 384 | 需要机架级互联与液冷 |
| **> 400B / 万亿 MoE** | GB300 NVL72 / Vera Rubin NVL72（2027） | Helios 72 卡 / TPU 8t Superpod / Atlas 950 超节点 | 优先看整机内存池、网络拓扑和软件栈成熟度 |

几个经验：

1. **先算显存，再算算力**：70B FP8 约 70–80GB 权重，加 KV Cache 和训练状态，192GB 卡能单机多卡放下，80GB 卡往往要多机切分。
2. **FP4 是 2026 年性价比分水岭**：B300/GB300、MI455X、Rubin、TPU 8 都原生支持 FP4；但训练是否敢用 FP4 取决于框架与数值稳定性验证。
3. **别忽略迁移成本**：CUDA 之外，ROCm 需要验证算子覆盖；TPU 需要 JAX/XLA；Trainium 需要 Neuron；国产芯片需要 CANN/Neuware 适配。

## 四、推理场景怎么选

| 场景 | 首选 | 次选 | 理由 |
| --- | --- | --- | --- |
| **超高并发批量推理** | TPU v7 / v8i（等 GA） / GB300 NVL72 | Trainium3 / B300 | 吞吐/美元与 FP4 效率优先 |
| **实时低延迟对话** | H200 / B300（TensorRT-LLM） | Groq LPU / MI355X | 延迟与成熟的推理栈 |
| **超大模型单卡/少卡部署** | MI455X（432GB HBM4） | B300 / Rubin（288GB） | 单卡显存最大，减少并行切分 |
| **超长上下文（128K+）** | Rubin / B300 | MI455X / TPU v8i | 高显存带宽 + 大 KV Cache 容量 |
| **成本敏感、可迁移** | Trainium3（$4.47/芯片·时） | H200 / H100 现货 / MI300X | 云价差明显，但要算迁移成本 |
| **国产合规部署** | 昇腾 950DT / 910C | 寒武纪思元 690 / 海光深算四号（送样） | 信创与出口管制约束下可用 |
| **个人/小团队本地推理** | RTX PRO 6000 96GB | RTX 5090 32GB / L40S | 96GB 可单卡跑大模型量化版 |
| **私有化一体机** | GB300 NVL72 / B300 8 卡机 | MI455X Helios | 机架级集成与售后成熟度 |

### 4.1 2026 年 12 月云价参考

| 加速器 | 按需价格中位数（美元/卡·时） | 价格区间 | 备注 |
| --- | ---: | --- | --- |
| RTX 5090 | $0.77 | $0.60–$1.39 | 个人/小团队推理 |
| RTX PRO 6000 | $2.47 | $1.41–$6.00 | 96GB 工作站卡 |
| H100 SXM | $3.97 | $2.13–$12.29 | 上一代主力 |
| H200 SXM | $4.57 | $2.68–$10.60 | 长上下文/推理 |
| B200 | $7.99 | $4.77–$14.38 | 供不应求 |
| B300 | $9.25 | $5.62–$18.80 | 2026 Q1 起放量 |
| GB300 | $15.40 | $10.41–$20.00 | 整机/机架为主 |
| MI300X | $3.45 | $2.59–$3.99 | DigitalOcean/VULTR 等 |
| MI325X | $4.21 | $3.80–$4.62 | 较少供应商 |
| MI350X | 预订价约 $3.89 起 | — | 按需资源稀缺 |
| TPU v7 | $12.00 | $6.00（DWS Flex）/ $5.40（3 年承诺） | GCP 官方定价 |
| TPU v6e | $2.70 | $1.35（DWS Flex） | GCP 官方定价 |
| Trainium3 | $4.47 | — | Capacity Blocks 64 卡起 |
| Vera Rubin | 询价 | 披露合同 $7.15/GPU·时（36 个月） | 2027 放量后才有公开价 |

> 数据来源：Amcompute 2026-12-01 聚合价、QuoteGPU 2026-12-19、GCP TPU 定价页、AWS Capacity Blocks 定价页。聚合价按供应商最低挂牌价取中位数，不含大客户折扣和预留实例。

### 4.2 每百万 token 成本怎么估

统一公式：

```text
每百万 token 成本 = 单卡/芯片小时价 ÷ (单卡每秒输出 token 数 × 3600 ÷ 1,000,000)
```

以 2026 年下半年公开数据做几个量级参考（吞吐随模型、batch、精度变化很大，只用于选型初筛）：

| 方案 | 时价 | 示例吞吐 | 估算成本 / 百万 token |
| --- | ---: | ---: | ---: |
| Trainium3（AWS 基准，batch 32） | ~$4.47（按芯片） | ~1,800 tok/s | 约 $0.28 |
| H200（按需） | $4.54 | ~1,500 tok/s | 约 $0.84 |
| B200（spot） | $5.34 | ~2,200 tok/s | 约 $0.67 |
| A100 80GB（参考） | $1.50–$2.00 | 视模型而定 | 约 $1–$2 |
| TPU v7（按需） | $12.00 | 视模型而定 | 官方称每美元性能可比 B200 高最多 50%（SemiAnalysis 口径） |

结论：**别只看卡时价，要看「完成同一个任务的成本」**。FP4、batch 大小、KV Cache 命中率、网络等待和迁移人力都会把账算反。

## 五、2026–2027 Roadmap

| 厂商 | 2026 已发生 | 2027 及以后 |
| --- | --- | --- |
| NVIDIA | B300/GB300 放量；Rubin 下半年早期出货 | Rubin Ultra（2027）；NVL72 规模化部署 |
| AMD | MI455X + Helios 出货；MI450X 发布 | MI500（CDNA 6，2027）、MI600（2028） |
| Google | TPU v7 Ironwood 商用；TPU 8t/8i 发布 | TPU 8t/8i GA 与定价；TPU 8tx / 8i Max 面向机密计算 |
| AWS | Trainium3 GA；Trainium3SR 预告 | Trainium4（官方称 MXFP4 10×、记忆容量 2×） |
| Microsoft | Maia 300 发布 | Maia 300 量产（2027），多吉瓦部署 |
| Intel | Gaudi 3 继续销售；Crescent Island 计划 2026 下半年 | Jaguar Shores（时间未定） |
| 国产 | 昇腾 950PR/950DT；寒武纪 690 量产；海光深算四号送样 | 昇腾 960、海光深算四号量产、寒武纪 790 放量、昆仑芯 M300 |

## 六、决策矩阵与结论

### 6.1 四维决策模型

1. **性能**：显存容量、显存带宽、FP4/FP8 稠密算力、互联带宽与拓扑。
2. **生态**：CUDA / ROCm / XLA / Neuron / CANN 的适配成本，推理框架支持度。
3. **成本**：芯片/整机采购价、云租价、每 token 成本、电力与散热。
4. **可用性**：供货周期、云区域、合规与出口管制。

### 6.2 场景速查

| 你的需求 | 2026 年底的选择 | 原因 |
| --- | --- | --- |
| **追求绝对性能，预算充足** | GB300 NVL72 / Vera Rubin NVL72（2027） | NVIDIA 生态 + 机架级性能上限 |
| **超大模型单机部署** | MI455X / B300 / Rubin | 432GB vs 288GB HBM4/HBM3e |
| **超大规模推理降本** | TPU v7 / Trainium3 / GB300 | 每美元吞吐与能效优先，接受生态绑定 |
| **已有 CUDA 代码快速上线** | H100/H200/B200/B300 | 迁移成本最低 |
| **国产信创/出口管制合规** | 昇腾 950DT/910C、寒武纪 690 | 国产大规模可用方案 |
| **个人/小团队本地实验** | RTX PRO 6000 96GB、RTX 5090 32GB | 显存够、能耗可控、无需机架 |
| **实时低延迟交互** | B300 + TensorRT-LLM / Groq LPU | 延迟与推理栈成熟度 |

### 6.3 五条结论

1. **NVIDIA 仍主导，但「护城河」从 CUDA 扩展到机架级系统**。B300/GB300 在 2026 年真正放量，Rubin 把 HBM4、NVLink 6 和 NVFP4 推到新高度；2026 年买 B300 还是等 Rubin，要按交付周期和软件验证结果决定。
2. **AMD 的 432GB HBM4 是实打实的差异化**。MI455X 在超大模型、长上下文推理上很有吸引力，Helios 也开始有云厂商部署；但 ROCm 生态和实际吞吐需要按模型验证。
3. **Google TPU 的性价比已经进入采购视野**。Ironwood $12/芯片·时、3 年承诺 $5.40，加上最高 50% 的每美元性能优势，让它成为批量推理的强力选项；前提是接受 GCP 和 JAX/TensorFlow 生态。
4. **云厂自研芯片和国产芯片都在抢「成本敏感 + 可迁移」市场**。Trainium3 的 $4.47/芯片·时 很激进，但要算迁移人力；昇腾 950、寒武纪 690、海光深算四号已经把硬件差距缩小，HBM 供给和软件生态仍是瓶颈。
5. **2026 年选型的核心指标是显存带宽和每 token 成本**。FP4 让算力数字膨胀，但真正决定账单的是显存够不够、带宽喂不喂得饱、批处理效率高不高，以及你的团队能不能把模型跑在对应软件栈上。

## 参考来源

- [NVIDIA Rubin GPU Architecture（NVIDIA Technical Blog，2026-07-21）](https://developer.nvidia.com/blog/inside-nvidia-rubin-gpu-architecture-powering-the-era-of-agentic-ai/)
- [NVIDIA Vera Rubin Platform（NVIDIA Technical Blog，2026-01-05）](https://developer.nvidia.com/blog/inside-the-nvidia-rubin-platform-six-new-chips-one-ai-supercomputer/)
- [NVIDIA DGX B300 规格](https://www.nvidia.com/en-us/data-center/dgx-b300/)
- [NVIDIA GB300 NVL72 规格](https://www.nvidia.com/en-us/data-center/gb300-nvl72/)
- [AMD Instinct MI455X 官方规格](https://www.amd.com/en/products/accelerators/instinct/mi400/mi455x.html)
- [AMD Instinct MI450X 官方规格](https://www.amd.com/en/products/accelerators/instinct/mi400/mi450x.html)
- [AMD Advances the Instinct MI400 Series（2026-11-12）](https://newsroom.amd.com/news/amd-advances-instinct-mi400-series-ai-scientific-computing/)
- [Google Cloud TPU 定价页](https://cloud.google.com/tpu/pricing)
- [Google Ironwood TPU 介绍](https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/ironwood-tpu-age-of-inference/)
- [Inside the eighth-generation TPU（Google Cloud Blog，2026-04-22）](https://cloud.google.com/blog/products/compute/tpu-8t-and-tpu-8i-technical-deep-dive)
- [AWS Trainium 产品页](https://aws.amazon.com/machine-learning/trainium/)
- [AWS EC2 Capacity Blocks for ML 定价](https://aws.amazon.com/ec2/capacityblocks/pricing)
- [Amcompute GPU Cloud Price Comparison（2026-12-01）](https://www.amcompute.com/gpu-cloud-prices)
- [QuoteGPU B300 vs GB300（2026-12-19）](https://quotegpu.com/compare/b300-vs-gb300)
- [GPU Rentals NVIDIA GPU Comparison（2026-12-19）](https://gpurentals.ai/nvidia-gpu-comparison/)
- [StorageReview：AMD MI455X and Helios（2026-07-23）](https://www.storagereview.com/news/amd-mi455x-and-helios-432gb-hbm4-72-gpu-racks-and-a-real-answer-to-vera-rubin)
- [StorageReview：Microsoft Maia 300（2026-10-12）](https://www.storagereview.com/news/microsoft-maia-300-hbm4-n2p-chiplet-96-accelerator-rack)
- [Spheron：Trainium 3 vs H200/B200（2026）](https://www.spheron.network/blog/aws-trainium-3-vs-nvidia-h200-b200-llm-training-inference-2026)
- [Wikipedia：Tensor Processing Unit](https://en.wikipedia.org/wiki/Tensor_Processing_Unit)
- [Wikipedia：AMD Instinct](https://en.wikipedia.org/wiki/AMD_Instinct)
- [Wikipedia：RTX 50 series](https://en.wikipedia.org/wiki/RTX_50_series)
- [Wikipedia：Huawei Ascend (chip)](https://en.wikipedia.org/wiki/Huawei_Ascend_(chip))
- [维基百科/公开报道：昇腾 950PR / 950DT、寒武纪思元 690、海光深算四号、昆仑芯 M100 相关规格（2026-12 检索）](https://www.huawei.com/)
