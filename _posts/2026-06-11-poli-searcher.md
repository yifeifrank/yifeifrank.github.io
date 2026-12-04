---
layout: post
title: Poli Searcher
date: 2026-06-11 00:00:00 +0800
description: Poli Searcher is Yifei Zhu's agentic research pipeline for building transparent political science datasets from web sources with language models.
tags: political-science language-models dataset-building
categories: projects
mermaid:
  enabled: true
  zoomable: false
---

Poli Searcher is an agentic research pipeline for building transparent political science datasets from heterogeneous web sources. It connects recursive search and evidence synthesis with downstream structured coding, so large language models can retrieve, curate, and evaluate political facts at scale. Elite biography extraction is one core application, but the same pipeline can support diverse political science dataset construction problems by changing the codebook, task instructions, and validation rules.

The agentic framework defines a search-synthesis-coding pipeline and demonstrates it through political biography extraction. PolitNuggets evaluates search agents with a benchmark of 400 political elites and more than 10,000 facts, alongside FactNet, an evidence-conditional evaluation protocol. The sole-authored PolitNuggets paper was published at ACL 2026; the broader biography-extraction paper is invited to resubmit at the American Journal of Political Science.

## Project Map

```mermaid
flowchart LR
  A["Agentic Framework<br/>for Dataset Building<br/><small>search-synthesis-coding pipeline</small>"]
  B["Poli Searcher<br/><small>open-source implementation</small>"]
  C["PolitNuggets<br/><small>benchmark + automated evaluation</small>"]
  D["Task-Specific Dataset<br/><small>codebooks, instructions, and artifacts</small>"]

  A --> B
  B --> C
  C --> D
  D -. supports .-> A
```

## Resources

- [Agentic Framework for Political Biography Extraction](https://arxiv.org/abs/2603.18010): the methodological foundation for agentic political science dataset building, demonstrated through political biography extraction.
- [PolitNuggets: Benchmarking Agentic Discovery of Long-Tail Political Facts](https://aclanthology.org/2026.acl-long.2085/): the ACL 2026 benchmark paper and evaluation framework for search agents.
- [Poli Searcher GitHub repository](https://github.com/yifeifrank/poli_searcher): the companion implementation for the deep-research/search-agent pipeline.
- [PolitNuggets dataset on Hugging Face](https://huggingface.co/datasets/frankyifei/politnuggets): the public dataset and evaluation artifacts.

## Related Papers

<div class="publications compact-publications">
{% bibliography --group_by none --query @*[key=zhu2025agentic] %}
{% bibliography --group_by none --query @*[key=zhu2025politnuggets] %}
</div>
