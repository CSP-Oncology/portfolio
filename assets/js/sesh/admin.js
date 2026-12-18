---
---
// Admin pages (/admin/messages, /admin/surveys, /admin/members): each fills the list on its own page.
// account.js has already sent anyone who isn't an admin away.
import { apiRequest } from '{{ site.baseurl }}/assets/js/sesh/api.js';
import { currentUser, el, say, when, setCount } from '{{ site.baseurl }}/assets/js/sesh/account.js';

const user = await currentUser;

// Choose a compose page from the signed-in administrator's registered email.
function createReplyLink(message, adminEmail) {
  const email = (message.email || '').trim();
  const name = (message.name || '').trim();
  const subject = 'Re: Your message to OncologySESH';
  const body = `Hi${name ? ' ' + name : ''},\r\n\r\n`;
  const account = (adminEmail || '').trim();
  const domain = account.split('@').pop().toLowerCase();
  if (['gmail.com', 'googlemail.com'].includes(domain)) {
    const query = new URLSearchParams({ view: 'cm', fs: '1', authuser: account, to: email, su: subject, body });
    return { href: `https://mail.google.com/mail/?${query}`, provider: 'Gmail' };
  }
  if (['hotmail.com', 'outlook.com', 'live.com', 'msn.com', 'hotmail.co.uk', 'outlook.co.uk', 'live.co.uk'].includes(domain)) {
    const query = new URLSearchParams({ to: email, subject, body });
    return { href: `https://outlook.live.com/mail/0/deeplink/compose?${query}`, provider: 'Outlook' };
  }
  return {
    href: `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    provider: 'your email app'
  };
}

// Contact messages: keep the current status filter when messages reload.
let messageRecords = [];
let selectedMessageStatus = 'Unhandled';
const messageFilter = document.getElementById('message-status-filter');
const messageSort = document.getElementById('message-sort');

function filterMessages(messages, selectedStatus) {
  const matchingMessages = [];
  for (const message of messages) {
    if (selectedStatus === 'All') {
      matchingMessages.push(message);
    } else if (selectedStatus === 'Unhandled' && !message.handled) {
      matchingMessages.push(message);
    } else if (selectedStatus === 'Handled' && message.handled) {
      matchingMessages.push(message);
    }
  }
  return matchingMessages;
}

// Sort a copy so changing the view does not reorder the cached API data.
function sortMessages(messages, sortOrder) {
  const byLength = sortOrder.startsWith('length-');
  const direction = sortOrder.endsWith('-asc') ? 1 : -1;
  return [...messages].sort((a, b) => {
    if (byLength) {
      return direction * (Array.from(a.message || '').length - Array.from(b.message || '').length);
    }
    const aTime = Date.parse(a.created_at);
    const bTime = Date.parse(b.created_at);
    // Missing or invalid dates stay at the end in either direction.
    if (!Number.isFinite(aTime)) return Number.isFinite(bTime) ? 1 : 0;
    if (!Number.isFinite(bTime)) return -1;
    return direction * (aTime - bTime);
  });
}

async function loadMessages(list, status) {
  messageRecords = await apiRequest('/api/contact');
  setCount('messages', messageRecords.filter(m => !m.handled).length);
  renderMessages(list, status);
}

function renderMessages(list, status) {
  const visibleMessages = sortMessages(
    filterMessages(messageRecords, selectedMessageStatus), messageSort?.value || 'time-desc'
  );
  if (messageSort) messageSort.disabled = false;
  messageFilter?.querySelectorAll('[data-status]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.status === selectedMessageStatus));
    button.querySelector('.media-filter__count').textContent = String(filterMessages(messageRecords, button.dataset.status).length);
    button.disabled = false;
  });
  if (!visibleMessages.length) {
    list.replaceChildren(el('p', 'muted', messageRecords.length
      ? 'No messages match this status.' : 'No messages yet.'));
    return;
  }
  list.replaceChildren(...visibleMessages.map(m => {
    const card = el('article', 'message' + (m.handled ? ' is-handled' : ''));
    const head = el('div', 'message__head');
    head.append(el('strong', null, m.name));
    if (m.organization) head.append(el('span', 'small muted', m.organization));
    head.append(el('span', 'ocs__badge', m.topic_label), el('span', 'small muted', when(m.created_at)));
    const reply = el('p', 'small muted');
    const email = (m.email || '').trim();
    if (email) {
      const emailLink = el('a', null, email);
      const replyLink = createReplyLink(m, user?.email);
      emailLink.href = replyLink.href;
      if (replyLink.href.startsWith('https:')) {
        emailLink.target = '_blank';
        emailLink.rel = 'noopener noreferrer';
      }
      emailLink.title = `Draft a reply in ${replyLink.provider}`;
      emailLink.setAttribute('aria-label', `Draft a reply to ${m.name || email} in ${replyLink.provider}`);
      reply.append(emailLink);
    }
    if (m.phone) reply.append(el('span', null, `${email ? ' · ' : ''}${m.phone}`));
    if (!email && !m.phone) reply.textContent = 'No contact details left';
    const toggle = el('button', 'ocs__btn small ' + (m.handled ? 'accent' : 'accent fill'), m.handled ? 'Mark as new' : 'Mark handled');
    toggle.type = 'button';
    toggle.addEventListener('click', async () => {
      toggle.disabled = true;
      say(status, '');
      try {
        await apiRequest('/api/contact', 'PUT', { id: m.id, handled: !m.handled });
        await loadMessages(list, status);
      } catch (err) {
        say(status, err.message, true);
      } finally {
        toggle.disabled = false;
      }
    });
    card.append(head, el('p', 'message__body', m.message), reply, toggle);
    return card;
  }));
}

// Survey responses: two tabs. "Responses" = one card per response (answers only).
// "Sentiment" = stat cards, a donut chart, a mood bar per question, and a filterable table
// of each text answer beside its sentiment label and score. Sentiment comes from the backend (VADER).
// All colours and layout live in _sass/sesh/_survey-sentiment.scss.
const MOODS = ['positive', 'neutral', 'negative'];
const MOOD_NAME = { positive: 'Positive', neutral: 'Neutral', negative: 'Negative' };
const pct = (part, whole) => whole ? Math.round(100 * part / whole) : 0;
// Same thresholds as the backend: above 0.05 is positive, below -0.05 is negative
const moodOf = score => score >= 0.05 ? 'positive' : score <= -0.05 ? 'negative' : 'neutral';

function statCard(label, value, note, mood) {
  const card = el('div', 'sentiment-stat' + (mood ? ` sentiment-stat--${mood}` : ''));
  card.append(el('span', 'sentiment-stat__label', label), el('strong', 'sentiment-stat__value', value),
    el('span', 'sentiment-stat__note', note));
  return card;
}

// One bar split into green / grey / red parts, sized by count
function moodBar(counts) {
  const bar = el('span', 'sentiment-bar');
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', MOODS.map(m => `${counts[m]} ${m}`).join(', '));
  MOODS.forEach(m => {
    if (!counts[m]) return;
    const part = el('span', `sentiment-bar__part sentiment-bar__part--${m}`, String(counts[m]));
    part.style.flexGrow = counts[m];
    part.title = `${counts[m]} ${m}`;
    bar.append(part);
  });
  return bar;
}

async function loadSurveys(list) {
  const { questions, responses } = await apiRequest('/api/survey');
  setCount('surveys', responses.length);
  if (!responses.length) { list.replaceChildren(el('p', 'muted', 'No survey responses yet.')); return; }

  // Tab 1: the original answers, unchanged
  const cardsPanel = el('div');
  responses.forEach((r, i) => {
    const card = el('article', 'message');
    const head = el('div', 'message__head');
    head.append(el('strong', null, `Response ${responses.length - i}`),
      el('span', 'tag', r.user || 'Not logged in'), el('span', 'small muted', when(r.created_at)));
    const answers = el('dl', 'survey-answers');
    questions.forEach(q => {
      const value = r.answers[q.key];
      if (!value || (Array.isArray(value) && !value.length)) return;
      answers.append(el('dt', null, q.label), el('dd', null, Array.isArray(value) ? value.join(', ') : value));
    });
    card.append(head, answers);
    cardsPanel.append(card);
  });

  // Tab 2: stats, charts, and a filterable table of scored text answers
  const rows = [];
  responses.forEach((r, i) => {
    questions.forEach(q => {
      const s = r.sentiment && r.sentiment[q.key];
      const value = r.answers[q.key];
      if (!s || typeof value !== 'string') return;
      rows.push({ num: responses.length - i, key: q.key, question: q.label, value, s });
    });
  });
  const sentimentPanel = el('div', 'sentiment-panel');
  sentimentPanel.hidden = true;

  if (!rows.length) {
    sentimentPanel.append(el('p', 'muted', 'No sentiment data received from the server yet.'));
  } else {
    const n = rows.length;
    const totals = { positive: 0, neutral: 0, negative: 0 };
    rows.forEach(row => { if (row.s.label in totals) totals[row.s.label]++; });
    const average = rows.reduce((sum, row) => sum + row.s.score, 0) / n;
    const overall = moodOf(average);

    // Stat cards
    const stats = el('div', 'sentiment-stats');
    stats.append(
      statCard('Answers read', String(n), `from ${responses.length} responses`),
      statCard('Overall mood', MOOD_NAME[overall], `average score ${average.toFixed(2)}`, overall),
      statCard('Positive', `${pct(totals.positive, n)}%`, `${totals.positive} answers`, 'positive'),
      statCard('Negative', `${pct(totals.negative, n)}%`, `${totals.negative} answers`, 'negative'));

    // Donut chart: the split points are passed to Sass as custom properties; the legend gives exact numbers
    const p1 = pct(totals.positive, n);
    const p2 = p1 + pct(totals.neutral, n);
    const donut = el('div', 'sentiment-donut');
    donut.style.setProperty('--p1', `${p1}%`);
    donut.style.setProperty('--p2', `${p2}%`);
    donut.setAttribute('role', 'img');
    donut.setAttribute('aria-label', `${totals.positive} positive, ${totals.neutral} neutral, ${totals.negative} negative text answers`);
    const centre = el('span', 'sentiment-donut__centre');
    centre.append(el('strong', null, `${p1}%`), el('span', null, 'positive'));
    donut.append(centre);
    const legend = el('ul', 'sentiment-legend');
    MOODS.forEach(name => {
      const li = el('li');
      li.append(el('span', `sentiment-swatch sentiment-swatch--${name}`), MOOD_NAME[name],
        el('strong', null, `${totals[name]} · ${pct(totals[name], n)}%`));
      legend.append(li);
    });
    const overview = el('section', 'sentiment-card sentiment-overview');
    overview.append(el('h3', 'sentiment-card__title', 'How people feel'), donut, legend);

    // Per-question breakdown: one coloured bar each
    const perQuestion = el('ul', 'sentiment-questions');
    questions.forEach(q => {
      const qRows = rows.filter(row => row.key === q.key);
      if (!qRows.length) return;
      const avg = qRows.reduce((sum, row) => sum + row.s.score, 0) / qRows.length;
      const counts = { positive: 0, neutral: 0, negative: 0 };
      qRows.forEach(row => { if (row.s.label in counts) counts[row.s.label]++; });
      const li = el('li');
      const label = el('span', 'sentiment-questions__label');
      label.append(el('span', null, q.label), el('span', 'small muted', `avg ${avg.toFixed(2)}`));
      li.append(label, moodBar(counts));
      perQuestion.append(li);
    });
    const byQuestion = el('section', 'sentiment-card');
    byQuestion.append(el('h3', 'sentiment-card__title', 'Mood by question'), perQuestion);

    const charts = el('div', 'sentiment-charts');
    charts.append(overview, byQuestion);

    // Filter (chips) + table
    let filter = 'all';
    const filterBar = el('div', 'media-filters sentiment-filter');
    filterBar.setAttribute('role', 'group');
    filterBar.setAttribute('aria-label', 'Show answers by sentiment');
    ['all', ...MOODS].forEach(name => {
      const b = el('button', 'media-filter', name === 'all' ? 'All ' : `${MOOD_NAME[name]} `);
      b.type = 'button';
      b.dataset.mood = name;
      b.append(el('span', 'media-filter__count', String(name === 'all' ? n : totals[name])));
      b.addEventListener('click', () => { filter = name; renderRows(); });
      filterBar.append(b);
    });

    const table = el('table', 'data-table survey-sentiment');
    const headRow = el('tr');
    ['#', 'Question', 'Answer', 'Sentiment', 'Score'].forEach(t => headRow.append(el('th', null, t)));
    const thead = el('thead');
    thead.append(headRow);
    const tbody = el('tbody');
    table.append(thead, tbody);
    const wrap = el('div', 'table-scroll survey-sentiment-wrap');
    wrap.append(table);

    function renderRows() {
      filterBar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mood === filter)));
      const shown = rows.filter(row => filter === 'all' || row.s.label === filter);
      if (!shown.length) {
        const tr = el('tr');
        const td = el('td', 'muted', 'No answers with this label.');
        td.colSpan = 5;
        tr.append(td);
        tbody.replaceChildren(tr);
        return;
      }
      tbody.replaceChildren(...shown.map(row => {
        const tr = el('tr');
        tr.append(el('td', 'muted', String(row.num)), el('td', 'survey-sentiment__question', row.question),
          el('td', 'survey-sentiment__answer', row.value));
        const labelCell = el('td');
        labelCell.append(el('span', `sentiment sentiment--${row.s.label}`, MOOD_NAME[row.s.label]));
        const scoreCell = el('td', `survey-sentiment__score sentiment-text--${row.s.label}`,
          (row.s.score > 0 ? '+' : '') + row.s.score.toFixed(2));
        tr.append(labelCell, scoreCell);
        return tr;
      }));
    }
    renderRows();

    const tableHead = el('div', 'sentiment-table-head');
    tableHead.append(el('h3', 'sentiment-card__title', 'Every written answer'), filterBar);
    sentimentPanel.append(stats, charts, tableHead, wrap);
  }

  // Tab buttons
  const tabs = el('div', 'survey-tabs');
  tabs.setAttribute('role', 'tablist');
  const panels = [['Responses', cardsPanel], ['Sentiment', sentimentPanel]];
  const buttons = panels.map(([name, panel], idx) => {
    const b = el('button', 'survey-tab', name);
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(idx === 0));
    b.addEventListener('click', () => {
      panels.forEach(([, p], j) => { p.hidden = j !== idx; });
      buttons.forEach((x, j) => x.setAttribute('aria-selected', String(j === idx)));
    });
    return b;
  });
  tabs.append(...buttons);

  list.replaceChildren(tabs, cardsPanel, sentimentPanel);
}

// Members: everyone registered, with a role menu (PUT /api/user/role). Your own role can't be lowered.
async function loadMembers(tbody, status) {
  const members = await apiRequest('/api/user');
  setCount('members', members.length);
  tbody.replaceChildren(...members.map(m => {
    const tr = el('tr');
    [m.name, m.uid, m.email || '—', m.phone || '—'].forEach(value => tr.append(el('td', null, value)));
    const role = el('select', 'role-select');
    role.setAttribute('aria-label', `Role for ${m.name}`);
    ['User', 'Admin'].forEach(name => {
      const option = el('option', null, name);
      option.selected = name === m.role;
      role.append(option);
    });
    const isSelf = m.uid === user.uid;
    role.disabled = isSelf;
    if (isSelf) role.title = "You can't change your own role";
    role.addEventListener('change', async () => {
      role.disabled = true;
      say(status, `Saving ${m.name}…`);
      try {
        const saved = await apiRequest('/api/user/role', 'PUT', { uid: m.uid, role: role.value });
        say(status, `${saved.name} is now ${saved.role === 'Admin' ? 'an Admin' : 'a User'}.`);
      } catch (err) {
        role.value = m.role;
        say(status, err.message, true);
      }
      role.disabled = false;
      m.role = role.value;
    });
    const cell = el('td');
    cell.append(role);
    tr.append(cell);
    return tr;
  }));
}

if (user?.is_admin) {
  const messages = document.getElementById('messages-list');
  const surveys = document.getElementById('surveys-list');
  const members = document.querySelector('#members-table tbody');
  const status = document.getElementById('admin-message');
  const fail = err => say(status, err.message, true);
  if (messages) {
    messageFilter?.querySelectorAll('[data-status]').forEach(button => {
      button.addEventListener('click', () => {
        selectedMessageStatus = button.dataset.status;
        renderMessages(messages, status);
      });
    });
    messageSort?.addEventListener('change', () => renderMessages(messages, status));
    loadMessages(messages, status).catch(fail);
  }
  if (surveys) loadSurveys(surveys).catch(fail);
  if (members) loadMembers(members, status).catch(fail);
}