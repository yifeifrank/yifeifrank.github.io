---
layout: page
title: Research
permalink: /projects/
description: AI for transparent social science, evidence-backed data building, surveys and experiments, and Chinese elite politics.
nav: false
nav_order: 1
---

<p class="research-lead">
  I develop language-model methods for social-science research and use them to investigate political elites and institutions. Across projects, I ask how to make evidence collection, measurement, and evaluation more transparent and scalable.
</p>

<div class="agenda-grid">
  <section class="agenda-card" aria-labelledby="dataset-building">
    <div class="agenda-meta">
      <span class="agenda-num">01</span>
      <span class="venue-chip">ACL 2026</span>
      <span class="venue-chip">AJPS · Invited to resubmit</span>
    </div>
    <h2 id="dataset-building">From scattered sources to structured evidence</h2>
    <p>
      <strong>PoliSearcher</strong> is an agentic pipeline that connects recursive search and evidence synthesis with structured coding. Political biography extraction is a central application: the aim is to build research datasets from heterogeneous sources while retaining the evidence behind coded facts.
    </p>
    <p>
      <strong>PolitNuggets</strong>, my sole-authored ACL 2026 paper, evaluates whether research agents can discover long-tail political facts. The benchmark covers 400 political elites and more than 10,000 facts. Its FactNet protocol evaluates discovery, fine-grained accuracy, and efficiency against the evidence available to an agent.
    </p>
    <p>
      The broader political-biography framework is <strong>invited to resubmit at the American Journal of Political Science</strong>. It connects the data-building method to substantive political-science applications.
    </p>
    <div class="agenda-links">
      <a href="https://aclanthology.org/2026.acl-long.2085/">ACL paper</a>
      <a href="https://arxiv.org/abs/2603.18010">Framework preprint</a>
      <a href="https://github.com/yifeifrank/poli_searcher">Code</a>
      <a href="https://huggingface.co/datasets/frankyifei/politnuggets">Dataset</a>
      <a href="{{ '/blog/2026/poli-searcher/' | relative_url }}">Project note</a>
    </div>
  </section>

  <section class="agenda-card" aria-labelledby="surveys-experiments">
    <div class="agenda-meta">
      <span class="agenda-num">02</span>
      <span class="venue-chip">Sociological Science · Conditionally accepted</span>
    </div>
    <h2 id="surveys-experiments">Language models for surveys and experiments</h2>
    <p>
      With Lai Wei, I study how <strong>AI predictions can augment rather than replace surveys</strong>. Our paper is conditionally accepted at <em>Sociological Science</em>. Related ongoing work combines survey-data harmonization, supervised fine-tuning, and comparison with statistical and machine-learning baselines to evaluate model-based predictions.
    </p>
    <p>
      In <strong>foreign-policy experiments</strong>, I design, implement, and analyze experiments with language-model subjects, comparing average treatment effects and treatment-effect heterogeneity with original human experimental benchmarks. This work asks when simulated responses are useful research instruments and where they diverge from human behavior.
    </p>
    <p>
      I also collaborate on a consensus-aware framework with persona-seeded LLM coders to study perceived occupational prestige and career mobility networks.
    </p>
    <div class="agenda-links">
      <a href="{{ '/publications/' | relative_url }}">Publications and working papers</a>
    </div>
  </section>

  <section class="agenda-card" aria-labelledby="chinese-politics">
    <div class="agenda-meta">
      <span class="agenda-num">03</span>
      <span class="venue-chip">Public Administration and Development</span>
    </div>
    <h2 id="chinese-politics">Political elites and institutions in China</h2>
    <p>
      My substantive work examines <strong>elite selection, career mobility, and authoritarian institutions</strong>. Biographical datasets make it possible to connect officials' career histories to the organization of political power.
    </p>
    <p>
      Current projects study CCDI membership and elite promotion, and the selection of Party Organization Department heads. My published work with Leizhen Zang and Antoine Roth examines how China's poverty-alleviation campaign mobilized the state while preserving local knowledge.
    </p>
    <p>
      The methodological and substantive agendas inform each other: Chinese-politics questions guide what evidence to collect, while new data-building tools expand the scope of research that can be done.
    </p>
    <div class="agenda-links">
      <a href="https://doi.org/10.1002/pad.70112">Poverty-alleviation paper</a>
      <a href="{{ '/publications/#working-papers' | relative_url }}">Working papers</a>
    </div>
  </section>
</div>
