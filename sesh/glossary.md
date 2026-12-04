---
layout: sesh-account
title: Glossary
account_tab: glossary
intro: Key terms used across the site.
permalink: /sesh/glossary
---
<div class="glossary-page">
  <form class="ocs__form glossary-search" role="search" onsubmit="return false">
    <label class="ocs__field"><span class="ocs__label">Search terms</span><input class="ocs__input" type="search" id="glossary-search" placeholder="e.g. cfDNA"></label>
  </form>
  <dl class="glossary" id="glossary">
    {%- for item in site.data.sesh_glossary %}
    <div class="glossary__item"><dt>{{ item.term }}</dt><dd>{{ item.def }}</dd></div>
    {%- endfor %}
  </dl>
  <p class="muted" id="glossary-empty" hidden>No terms match that search.</p>
</div>
<script type="module" src="{{ '/assets/js/sesh/glossary.js' | relative_url }}"></script>
