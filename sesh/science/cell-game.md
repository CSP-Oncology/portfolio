---
layout: sesh
title: Cell game
nav: science
heading: Cell game
parent: Science
parent_url: /sesh/science
permalink: /sesh/science/cell-game
---
<div class="science-workspace ocs__container">
  {% include sesh/science-sidebar.html %}
  <section class="ocs__section science-workspace__content">
    <div id="cellgame-root"></div>
  </section>
</div>
<script type="module">
  import CellGame from '{{ "/assets/js/sesh/cell-game.js" | relative_url }}';
  CellGame.main(document.getElementById('cellgame-root'));
</script>
