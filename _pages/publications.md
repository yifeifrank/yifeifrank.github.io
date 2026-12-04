---
layout: page
permalink: /publications/
title: Publications
nav: true
nav_order: 2
description: Published and accepted papers, invitations to resubmit, working papers, and book chapters.
enable_publication_thumbnails: false
max_author_limit: 6
hide_working_paper_note: true
---

<!-- _pages/publications.md -->

<nav aria-label="Publication sections">
  <ul class="section-nav">
    <li><a href="#published-papers">Published &amp; Accepted</a></li>
    <li><a href="#invited-to-resubmit">Invited to Resubmit</a></li>
    <li><a href="#working-papers">Working Papers</a></li>
    <li><a href="#book-chapters">Book Chapters</a></li>
  </ul>
</nav>

<h2 id="published-papers" class="publications-section-heading">Published and accepted papers</h2>

<div class="publications compact-publications">

{% bibliography --group_by none --query @*[key=zhu2025politnuggets] %}
{% bibliography --group_by none --query @*[key=zang2026mobilizing] %}
{% bibliography --group_by none --query @*[key=wei2025silicon] %}

</div>

<h2 id="invited-to-resubmit" class="publications-section-heading">Invited to resubmit</h2>

<div class="publications compact-publications">

{% bibliography --group_by none --query @*[key=zhu2025agentic] %}

</div>

<h2 id="working-papers" class="publications-section-heading">Working papers</h2>

<div class="publications compact-publications">

{% bibliography --group_by none --query @*[key=zhu2026siliconsubjects] %}
{% bibliography --group_by none --query @*[key=zhu2025power] %}
{% bibliography --group_by none --query @*[key=feng2025party] %}
{% bibliography --group_by none --query @*[key=su2025consensus] %}

</div>

<h2 id="book-chapters" class="publications-section-heading">Book chapters</h2>

<div class="publications compact-publications">

{% bibliography --group_by none --query @*[key=zhu2026llmbook] %}

</div>
