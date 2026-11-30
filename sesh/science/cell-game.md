---
layout: sesh
title: Cell game
nav: science
heading: Cell game
parent: Science
parent_url: /sesh/science
permalink: /sesh/science/cell-game
---
<section class="section wrap">
  <div id="cellgame-root"></div>
</section>
<script type="module">
  import CellGame from '{{ "/assets/js/sesh/cell-game.js" | relative_url }}';
  CellGame.main(document.getElementById('cellgame-root'));
</script>
