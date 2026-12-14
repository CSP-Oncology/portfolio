---
layout: sesh-account
title: Contact messages
intro: Review and organize messages sent from the About page's contact form.
account_tab: messages
admin: true
permalink: /admin/messages
search_exclude: true
---
<div class="message-toolbar">
  <div class="media-filters" id="message-status-filter" role="group" aria-label="Message status">
    <button class="media-filter" type="button" data-status="All" aria-pressed="false" disabled>All <span class="media-filter__count">0</span></button>
    <button class="media-filter" type="button" data-status="Unhandled" aria-pressed="true" disabled>Unhandled <span class="media-filter__count">0</span></button>
    <button class="media-filter" type="button" data-status="Handled" aria-pressed="false" disabled>Handled <span class="media-filter__count">0</span></button>
  </div>
  <label class="media-person">
    <span class="media-person__label">Sort</span>
    <select class="media-person__select" id="message-sort" disabled>
      <option value="time-desc">Time: newest first</option>
      <option value="time-asc">Time: oldest first</option>
      <option value="length-asc">Length: shortest first</option>
      <option value="length-desc">Length: longest first</option>
    </select>
  </label>
</div>
<div id="messages-list" aria-live="polite" aria-label="Filtered messages"></div>
<p class="ocs__status is-error" id="admin-message" role="status"></p>
<script type="module" src="{{ '/assets/js/sesh/admin.js' | relative_url }}"></script>
