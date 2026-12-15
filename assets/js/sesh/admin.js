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

// Survey responses: one card per response, each question with its answer and a sentiment label
async function loadSurveys(list) {
  const { questions, responses } = await apiRequest('/api/survey');
  setCount('surveys', responses.length);
  if (!responses.length) { list.replaceChildren(el('p', 'muted', 'No survey responses yet.')); return; }

  // Count the labels across every scored text answer
  const totals = { positive: 0, neutral: 0, negative: 0 };
  responses.forEach(r => Object.values(r.sentiment || {}).forEach(s => {
    if (s.label in totals) totals[s.label]++;
  }));
  const summary = el('p', 'small muted',
    `Text answers: ${totals.positive} positive · ${totals.neutral} neutral · ${totals.negative} negative`);

  const cards = responses.map((r, i) => {
    const card = el('article', 'message');
    const head = el('div', 'message__head');
    head.append(el('strong', null, `Response ${responses.length - i}`),
      el('span', 'tag', r.user || 'Not logged in'), el('span', 'small muted', when(r.created_at)));
    const answers = el('dl', 'survey-answers');
    questions.forEach(q => {
      const value = r.answers[q.key];
      if (!value || (Array.isArray(value) && !value.length)) return;
      const dd = el('dd', null, Array.isArray(value) ? value.join(', ') : value);
      // Sentiment is only sent for scored text answers, so other questions skip this
      const s = r.sentiment && r.sentiment[q.key];
      if (s) {
        const badge = el('span', `sentiment sentiment--${s.label}`, s.label);
        badge.title = `Score: ${s.score}`;
        dd.append(badge);
      }
      answers.append(el('dt', null, q.label), dd);
    });
    card.append(head, answers);
    return card;
  });

  list.replaceChildren(summary, ...cards);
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