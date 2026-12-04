---
layout: sesh
title: Create an account
permalink: /signup
search_exclude: true
---
<!-- Creates the account in the backend (POST /api/user) -->
<section class="auth">
  <div class="auth__card ocs__frame">
    <h1>Create an account</h1>
    <form class="ocs__form" id="signup-form">
      <label class="ocs__field"><span class="ocs__label">Name</span><input class="ocs__input" type="text" name="name" required autocomplete="name"></label>
      <label class="ocs__field"><span class="ocs__label">Username</span><input class="ocs__input" type="text" name="uid" required minlength="3" maxlength="40" pattern="[A-Za-z0-9._\-]+" autocomplete="username" placeholder="Letters, numbers, dots or dashes"></label>
      <div class="ocs__grid ocs__grid--fields">
        <label class="ocs__field"><span class="ocs__label">Email</span><input class="ocs__input" type="email" name="email" autocomplete="email" placeholder="Optional"></label>
        <label class="ocs__field"><span class="ocs__label">Phone</span><input class="ocs__input" type="tel" name="phone" autocomplete="tel" placeholder="Optional"></label>
      </div>
      <div class="ocs__grid ocs__grid--fields">
        <label class="ocs__field"><span class="ocs__label">Password</span><input class="ocs__input" type="password" name="password" required minlength="6" autocomplete="new-password" placeholder="At least 6 characters"></label>
        <label class="ocs__field"><span class="ocs__label">Confirm password</span><input class="ocs__input" type="password" name="confirm" required minlength="6" autocomplete="new-password"></label>
      </div>
      <button class="ocs__btn large accent fill auth__submit">Create account</button>
      <p class="ocs__status is-error" id="signup-message" role="status"></p>
    </form>
    <p class="auth__alt">Already have an account? <a href="{{site.baseurl}}/login">Log in</a></p>
  </div>
</section>

<script type="module" src="{{site.baseurl}}/assets/js/sesh/signup.js"></script>
