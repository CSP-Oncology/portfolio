---
layout: sesh-account
title: My profile
account_tab: profile
permalink: /profile
search_exclude: true
show_reading_time: false
---
<!-- Your details are read from and saved to the backend database (PUT /api/user): assets/js/sesh/profile.js.
     Admin lists have their own pages in the sidebar (Contact messages, Survey responses, Members). -->
<div class="profile-main" id="profile-page" hidden>
  <p class="muted">Member since <span id="member-since"></span> · <span id="member-role"></span></p>

  <section class="ocs__frame">
    <h2>Your details</h2>
    <form class="ocs__form" id="profile-form">
      <div class="ocs__grid ocs__grid--fields">
        <label class="ocs__field"><span class="ocs__label">Username</span><input class="ocs__input" type="text" name="uid" readonly></label>
        <label class="ocs__field"><span class="ocs__label">Name</span><input class="ocs__input" type="text" name="name" required autocomplete="name"></label>
      </div>
      <div class="ocs__grid ocs__grid--fields">
        <label class="ocs__field"><span class="ocs__label">Email</span><input class="ocs__input" type="email" name="email" autocomplete="email"></label>
        <label class="ocs__field"><span class="ocs__label">Phone</span><input class="ocs__input" type="tel" name="phone" autocomplete="tel"></label>
      </div>
      <div class="ocs__form-row">
        <p class="ocs__status" id="profile-message" role="status"></p>
        <button class="ocs__btn medium accent fill">Save changes</button>
      </div>
    </form>
  </section>

  <details class="ocs__frame password-panel">
    <summary>Change password</summary>
    <form class="ocs__form" id="password-form">
      <label class="ocs__field"><span class="ocs__label">Current password</span><input class="ocs__input" type="password" name="current_password" required autocomplete="current-password"></label>
      <div class="ocs__grid ocs__grid--fields">
        <label class="ocs__field"><span class="ocs__label">New password</span><input class="ocs__input" type="password" name="new_password" required minlength="6" autocomplete="new-password"></label>
        <label class="ocs__field"><span class="ocs__label">Confirm new password</span><input class="ocs__input" type="password" name="confirm" required minlength="6" autocomplete="new-password"></label>
      </div>
      <div class="ocs__form-row">
        <p class="ocs__status" id="password-message" role="status"></p>
        <button class="ocs__btn medium accent">Update password</button>
      </div>
    </form>
  </details>
</div>

<script type="module" src="{{ '/assets/js/sesh/profile.js' | relative_url }}"></script>
