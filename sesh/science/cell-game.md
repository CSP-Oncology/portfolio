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
  <div class="next-link">
    <a class="sesh__btn accent" href="{{ '/sesh/science/cancer-cycle' | relative_url }}">← Back: Cancer cycle</a>
    <a class="sesh__btn accent" href="{{ '/sesh/science' | relative_url }}">Next: Science →</a>
  </div>
</section>
<script type="module">
  import CellGame from '{{ "/assets/js/sesh/cell-game.js" | relative_url }}';
  CellGame.main(document.getElementById('cellgame-root'));
</script>
