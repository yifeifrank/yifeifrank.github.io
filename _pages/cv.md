---
layout: page
permalink: /cv/
title: CV
nav: true
nav_order: 5
description: Academic Curriculum Vitae — Political Methodology and AI for Social Science.
---

{% assign methods_cv = '/assets/pdf/Yifei_Zhu_Academic_CV_Methods.pdf' | relative_url %}

<div class="cv-toolbar">
  <div class="cv-actions">
    <a class="cv-btn cv-btn-primary" href="{{ methods_cv }}" target="_blank" rel="noopener noreferrer">
      <i class="fa-solid fa-file-pdf"></i> Open PDF
    </a>
    <a class="cv-btn cv-btn-secondary" href="{{ methods_cv }}" download>
      <i class="fa-solid fa-download"></i> Download CV
    </a>
  </div>
</div>

<div class="cv-viewer-shell">
  <iframe
    class="cv-viewer"
    src="{{ methods_cv }}#view=FitH"
    title="Yifei Zhu academic CV — Political Methodology"
    loading="eager"
  ></iframe>
</div>

<p class="cv-mobile-note">
  If the embedded document does not display on your device, use <a href="{{ methods_cv }}" target="_blank" rel="noopener noreferrer">Open PDF</a>.
</p>
