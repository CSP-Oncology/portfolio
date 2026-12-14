---
layout: sesh
compact_heading: true
title: News
nav: news
heading: News
intro: Updates on Sesh's research, funding and company milestones.
permalink: /sesh/news
---
<!-- From Sesh: the company's own announcements, as a row that scrolls sideways (arrows in news.js) -->
<section class="ocs__section ocs__container" id="company-news" aria-labelledby="company-heading">
  <div class="ocs__section-title rail-title"><span>01</span><h2 id="company-heading">From Sesh</h2>
    <div class="rail-nav"><button class="rail-nav__btn" type="button" data-rail="-1" aria-label="Previous stories">←</button><button class="rail-nav__btn" type="button" data-rail="1" aria-label="More stories">→</button></div>
  </div>
  <!-- Cards, newest first; a card pops the story open in the viewer below (like the cards on the OCS Capstone page).
       Filled from the backend by assets/js/sesh/news.js (synced with Sesh's News page); this saved copy shows until then. -->
  <ul class="news-rail" id="news-list">
    {% for item in site.data.sesh_news %}
    <li>
      <a class="ocs__frame ocs__frame--flush news-tile" href="#news-saved-{{ forloop.index }}">
        {% if item.image %}<span class="news-tile__media"><img src="{{ item.image | relative_url }}" alt="" loading="lazy"></span>{% else %}<span class="news-tile__media news-tile__media--empty" aria-hidden="true">{{ item.category }}</span>{% endif %}
        <span class="news-tile__body">
          <span class="news-tile__meta"><span class="news-tile__tag">{{ item.category }}</span><time datetime="{{ item.datetime }}">{{ item.date }}</time></span>
          <span class="news-tile__title">{{ item.headline | default: item.title }}</span>
          <span class="news-tile__excerpt">{{ item.summary }}</span>
          <span class="media-card__foot">Read the story →</span>
        </span>
      </a>
    </li>
    {% endfor %}
  </ul>
  <p class="news-source">Summaries based on Sesh's official updates. <a href="https://www.oncologysesh.com/news" target="_blank" rel="noopener noreferrer">Read the original news ↗</a></p>
</section>

<!-- In the Media: videos, interviews, articles, podcasts, posts and research about Sesh and its team from around
     the web, found and refreshed by the backend (GET /api/media; flask: model/media.py) and filled by news.js,
     which falls back to the saved copy in _data/sesh_media.json.
     Search, chips and the people dropdown stay at the top while scrolling; the coverage comes in sections (Watch, Listen,
     Interviews, In the press, Social, Research), each a grid of cards the same size as the From Sesh cards,
     and more loads as you scroll. A card pops open in the viewer below. Hidden only if JavaScript is off. -->
<section class="ocs__section ocs__container media-feed" id="in-the-media" aria-labelledby="media-heading" hidden>
  <div class="ocs__section-title"><span>02</span><h2 id="media-heading">In the Media</h2></div>
  <div class="media-toolbar">
    <input class="media-search" id="media-search" type="search" placeholder="Search videos, interviews, articles, research…" aria-label="Search coverage" autocomplete="off">
    <div class="media-chips">
      <div class="media-filters" id="media-kinds" role="group" aria-label="Type"></div>
      <label class="media-person"><span class="media-person__label">People</span>
        <select class="media-person__select" id="media-people" aria-label="People"></select>
      </label>
    </div>
  </div>
  <p class="media-count" id="media-count" aria-live="polite"></p>
  <div id="media-feed"></div>
  <div class="media-sentinel" id="media-sentinel" aria-hidden="true"><span></span><span></span><span></span></div>
  <p class="media-end" id="media-end" hidden>You're all caught up</p>
</section>

<!-- Viewer: one story or media item at a time, popping out of the card that was clicked, with Previous / Next (filled by news.js).
     Videos and podcasts play here, papers show their abstract, articles show a live preview when their site allows it. -->
<dialog class="viewer" id="news-viewer" aria-labelledby="viewer-title">
  <div class="viewer__bar">
    <span class="viewer__position" id="viewer-position"></span>
    <button class="ocs__btn small" type="button" data-viewer="close">Close <span aria-hidden="true">✕</span></button>
  </div>
  <div class="viewer__media" id="viewer-media"></div>
  <div class="viewer__body">
    <p class="news-tile__meta" id="viewer-meta"></p>
    <h2 id="viewer-title"></h2>
    <div class="viewer__text" id="viewer-text"></div>
  </div>
  <div class="viewer__nav">
    <button class="ocs__btn" type="button" data-viewer="prev"><span aria-hidden="true">←</span> Previous</button>
    <a class="ocs__btn accent" id="viewer-source" target="_blank" rel="noopener noreferrer">Read on Sesh's site ↗</a>
    <button class="ocs__btn" type="button" data-viewer="next">Next <span aria-hidden="true">→</span></button>
  </div>
</dialog>

<script type="application/json" id="news-saved">{{ site.data.sesh_news | jsonify }}</script>
<script type="module" src="{{ '/assets/js/sesh/news.js' | relative_url }}"></script>
