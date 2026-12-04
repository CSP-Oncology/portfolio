---
layout: sesh
title: Log in
permalink: /login
search_exclude: true
---
<!-- Logs in with the backend (POST /api/authenticate) -->
<section class="auth">
  <div class="auth__card ocs__frame">
    <h1>Log in</h1>
    <form class="ocs__form" id="login-form">
      <label class="ocs__field"><span class="ocs__label">Username or email</span><input class="ocs__input" type="text" name="uid" required autocomplete="username"></label>
      <label class="ocs__field"><span class="ocs__label">Password</span><input class="ocs__input" type="password" name="password" required minlength="6" autocomplete="current-password"></label>
      <button class="ocs__btn large accent fill auth__submit">Log in</button>
      <p class="ocs__status is-error" id="login-message" role="status"></p>
    </form>
    <p class="auth__alt">New here? <a href="{{site.baseurl}}/signup">Create an account</a></p>
  </div>
</section>

<script type="module" src="{{site.baseurl}}/assets/js/sesh/login.js"></script>
