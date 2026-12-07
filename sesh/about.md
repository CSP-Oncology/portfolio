---
layout: sesh
compact_heading: true
title: About
nav: about
heading: About
permalink: /sesh/about
---
<!-- Contact form: messages are saved by the backend (POST /api/contact);
     admins read them on their profile page and at Data -> Contact Messages in the backend -->
<section class="ocs__section ocs__container" aria-labelledby="mission-heading">
  <div class="ocs__section-title"><span>01</span><h2 id="mission-heading">Our mission</h2></div>
  <p class="about-lead">Sesh works to advance precision cancer care through diagnostic tests that enable personalized treatment.</p>
  <ul class="ocs__grid ocs__grid--card ocs__grid--hover">
    <li class="ocs__grid-cell"><div class="ocs__stack"><span class="ocs__tile-number">01</span><span class="ocs__tile-title">Innovative technology</span><span class="ocs__tile-text">Liquid biopsy that detects predictive biomarkers in real time.</span></div></li>
    <li class="ocs__grid-cell"><div class="ocs__stack"><span class="ocs__tile-number">02</span><span class="ocs__tile-title">Clinical excellence</span><span class="ocs__tile-text">Rigorous scientific validation and clinical utility.</span></div></li>
    <li class="ocs__grid-cell"><div class="ocs__stack"><span class="ocs__tile-number">03</span><span class="ocs__tile-title">Patient impact</span><span class="ocs__tile-text">Non-invasive detection of genomic changes for timely treatment changes.</span></div></li>
  </ul>
</section>

{% include sesh/collaborators.html %}

<section class="ocs__section ocs__container" id="company-contact" aria-labelledby="company-contact-heading">
  <div class="ocs__section-title"><span>03</span><h2 id="company-contact-heading">Leadership</h2></div>
  <div class="ocs__grid ocs__grid--card ocs__grid--hover ocs__grid--equal-3">
    {% for person in site.data.sesh_team %}
    <article class="ocs__grid-cell ocs__thumbnail-link">
      <img class="ocs__image-frame ocs__image-frame--thumbnail" src="{{ person.image | relative_url }}" alt="{{ person.name }}" width="96" height="96" loading="lazy">
      <div>
        <h3>{{ person.name }}</h3>
        <p>{{ person.role }}</p>
        <a href="{{ person.linkedin }}" target="_blank" rel="noopener noreferrer" aria-label="{{ person.name }} on LinkedIn (opens in a new tab)">LinkedIn ↗</a>
      </div>
    </article>
    {% endfor %}
  </div>
</section>

<section class="ocs__section ocs__container" id="faq" aria-labelledby="faq-heading">
  <div class="ocs__section-title"><span>04</span><h2 id="faq-heading">Frequently asked questions</h2></div>
  <div class="ocs__accordion">
    <details><summary>What is immunotherapy?</summary><p>A cancer treatment that helps the patient's own immune system find and attack cancer cells.</p></details>
    <details><summary>What is the process for testing a patient with RELOAD?</summary><p>A blood sample is drawn, the lab sequences the cell-free DNA in it, and a report goes back to the care team.</p></details>
    <details><summary>How is a liquid biopsy different from a tissue biopsy?</summary><p>A tissue biopsy removes a piece of the tumor. A liquid biopsy uses a blood draw and reads tumor DNA in the blood.</p></details>
    <details><summary>Who is RELOAD for?</summary><p>RELOAD is being developed first for non-small cell lung cancer, where HLA loss is common, to help oncologists predict whether immunotherapy is likely to work before treatment begins.</p></details>
  </div>
</section>

<section class="ocs__section ocs__container about-contact" aria-labelledby="contact-heading">
  <div class="ocs__section-title"><span>05</span><h2 id="contact-heading">Contact Sesh</h2></div>
  <div class="ocs__grid ocs__grid--split">
    <div class="ocs__frame ocs__stack about-contact__info">
      <h3>About Sesh</h3>
      <p>Sesh is a San Diego precision-oncology company developing RELOAD, a liquid biopsy that helps oncologists choose the right immunotherapy.</p>
      <dl class="ocs__facts about-contact__facts">
        <dt>Based in</dt><dd>San Diego, California</dd>
        <dt>Incubator</dt><dd>EvoNexus Portfolio Company</dd>
        <dt>Recognition</dt><dd>CONNECT Cool Companies 2026</dd>
      </dl>
      <a class="ocs__btn" href="{{ '/sesh/news' | relative_url }}">News <span aria-hidden="true">→</span></a>
    </div>
    <div class="ocs__frame">
      <h3>Send us a message</h3>
      <form class="ocs__form" id="contact-form">
        <div class="ocs__grid ocs__grid--col2">
          <label class="ocs__field"><span class="ocs__label">Name</span><input class="ocs__input" name="name" required autocomplete="name"></label>
          <label class="ocs__field"><span class="ocs__label">What's it about?</span><select class="ocs__input" name="topic" id="contact-topic"><option value="general">General inquiry</option></select></label>
        </div>
        <div class="ocs__grid ocs__grid--col2">
          <label class="ocs__field"><span class="ocs__label">Email</span><input class="ocs__input" name="email" type="email" required autocomplete="email"></label>
          <label class="ocs__field"><span class="ocs__label">Phone</span><input class="ocs__input" name="phone" type="tel" autocomplete="tel" placeholder="Optional"></label>
        </div>
        <label class="ocs__field"><span class="ocs__label">Message</span><textarea class="ocs__input" name="message" rows="3" required></textarea></label>
        <div class="ocs__form-row">
          <p class="ocs__status" id="contact-message" role="status"></p>
          <button class="ocs__btn medium accent fill">Send message</button>
        </div>
      </form>
    </div>
  </div>
</section>

<script type="module">
    import { pythonURI, fetchOptions } from '{{site.baseurl}}/assets/js/api/config.js';

    const api = async (path, method = 'GET', body) => {
        const response = await fetch(pythonURI + path, { ...fetchOptions, method, cache: 'no-store', body: body ? JSON.stringify(body) : undefined });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || `Request failed: ${response.status}`);
        return data;
    };
    const form = document.getElementById('contact-form'), status = document.getElementById('contact-message');
    const say = (text, isError) => { status.textContent = text; status.classList.toggle('is-error', !!isError); };

    // Topics come from the backend; logged-in users get their details filled in
    api('/api/contact/topics').then(topics => form.topic.replaceChildren(...topics.map(t => new Option(t.label, t.value)))).catch(() => {});
    api('/api/id').then(u => { form.name.value = u.name; form.email.value = u.email; form.phone.value = u.phone; }).catch(() => {});

    form.addEventListener('submit', async e => {
        e.preventDefault();
        const send = form.querySelector('button');
        send.disabled = true;
        say('Sending…');
        try {
            const result = await api('/api/contact', 'POST', {
                name: form.name.value, email: form.email.value,
                phone: form.phone.value, topic: form.topic.value, message: form.message.value
            });
            form.message.value = '';
            say(result.message);
        } catch (err) { say(err.message, true); }
        send.disabled = false;
    });
</script>
