---
---
// Sesh's news from the backend (GET /api/news), which keeps it synced with oncologysesh.com/news
// (flask: model/news.py), like the Poway Recovery Center calendar. Used on the News page
// (#news-list) and the home page (#home-news). The News page also shows outside coverage
// from GET /api/media (#in-the-media), which the backend keeps searching for (flask: model/media.py).
// Each page already has a saved copy of the news and the coverage (_data/sesh_media.json),
// which stays if the backend can't be reached.
import { pythonURI, fetchOptions } from '{{ site.baseurl }}/assets/js/api/config.js';

const NEWS_PAGE = '{{ "/sesh/news" | relative_url }}';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// The story on Sesh's own site (its own page if it has one, otherwise Sesh's News page)
function sourceLink(article, className) {
  const link = el('a', className, "Read on Sesh's site ↗");
  link.href = article.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function time(article) {
  const node = el('time', '', article.date);
  if (article.datetime) node.dateTime = article.datetime;
  return node;
}

// Our own saved copies of Sesh's pictures (_data/sesh_news.yml), by headline. Shown first, so the
// pictures don't depend on Sesh's site; Sesh's link is the fallback for stories we haven't saved.
const SAVED_PICTURES = {
  {%- for item in site.data.sesh_news %}{% if item.image %}
  {{ item.headline | default: item.title | jsonify }}: {{ item.image | relative_url | jsonify }},
  {%- endif %}{% endfor %}
};

function withSavedPicture(article) {
  const saved = SAVED_PICTURES[article.title];
  if (!saved) return article;
  return { ...article, image_url: saved, fallback_image_url: article.image_url !== saved ? article.image_url : '' };
}

// A picture that tries the fallback link once before giving up (onFail)
function storyImage(article, onFail) {
  const img = el('img');
  img.src = article.image_url;
  img.alt = '';
  img.loading = 'lazy';
  img.addEventListener('error', () => {
    if (article.fallback_image_url && img.src !== article.fallback_image_url) img.src = article.fallback_image_url;
    else onFail();
  });
  return img;
}

async function getNews(limit) {
  const query = limit ? `?limit=${limit}` : '';
  const response = await fetch(`${pythonURI}/api/news${query}`, { ...fetchOptions, cache: 'no-store' });
  if (!response.ok) throw new Error(`News request failed: ${response.status}`);
  const data = await response.json();
  if (!data.articles?.length) throw new Error('No news yet');
  return { ...data, articles: data.articles.map(withSavedPicture) };
}

// News page: every story as a card; a card opens the story in the viewer (#news-viewer).
// Each card links to #news-<id>, so a story has its own address (the home page links to them).
const BASEURL = '{{ site.baseurl }}';

// The saved copy in the page (_data/sesh_news.yml), in the backend's format
function savedStories() {
  const saved = JSON.parse(document.getElementById('news-saved')?.textContent || '[]');
  return saved.map((item, i) => ({
    id: `saved-${i + 1}`,
    title: item.headline || item.title,
    excerpt: item.summary || '',
    content: '',
    category: item.category || 'News',
    date: item.date || '',
    datetime: item.datetime || '',
    image_url: item.image ? BASEURL + item.image : '',
    url: item.url || 'https://www.oncologysesh.com/news',
  }));
}

function meta(article, className) {
  const line = el(className === 'p' ? 'p' : 'span', 'news-tile__meta');
  line.append(el('span', 'news-tile__tag', article.category));
  if (article.featured) line.append(el('span', 'news-tile__tag', 'Featured'));
  line.append(time(article));
  return line;
}

function card(article) {
  const item = el('li');
  const link = el('a', 'ocs__frame ocs__frame--flush news-tile');
  link.href = `#news-${article.id}`;
  const media = el('span', 'news-tile__media');
  // No picture (or Sesh moved it): the story's topic fills the box instead
  const noPicture = () => {
    media.className = 'news-tile__media news-tile__media--empty';
    media.setAttribute('aria-hidden', 'true');
    media.replaceChildren(article.category);
  };
  if (article.image_url) {
    media.append(storyImage(article, noPicture));
  } else {
    noPicture();
  }
  const body = el('span', 'news-tile__body');
  body.append(meta(article), el('span', 'news-tile__title', article.title), el('span', 'news-tile__excerpt', article.excerpt));
  link.append(media, body);
  item.append(link);
  return item;
}

// ---- In the Media: outside coverage (GET /api/media; flask: model/media.py) ----
// Articles, interviews, videos, podcasts, posts and papers about Sesh and its team, found by the
// backend on news, video, podcast and research sites, or added by an admin. Each one opens on this page: videos, podcasts
// and posts in their site's own player, papers with their abstract, and articles as a live preview of
// the page when its site allows it (else its picture and summary).

// "2024-11-18" -> "Nov 18, 2024"
function mediaDate(item) {
  const node = el('time', '', item.date
    ? new Date(`${item.date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    : '');
  if (item.date) node.dateTime = item.date;
  return node;
}

function mediaMeta(item, tagName = 'span') {
  const line = el(tagName, 'news-tile__meta');
  line.append(el('span', 'news-tile__tag', item.kind_label));
  if (item.publisher) line.append(el('span', 'news-tile__tag news-tile__tag--quiet', item.publisher));
  line.append(mediaDate(item));
  return line;
}

// The only players framed on the page: the addresses the backend builds, checked again here
const PLAYERS = [
  [/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}$/, 'video', 'YouTube'],
  [/^https:\/\/player\.vimeo\.com\/video\/\d+$/, 'video', 'Vimeo'],
  [/^https:\/\/open\.spotify\.com\/embed\/(episode|show)\/\w+$/, 'audio', 'Spotify'],
  [/^https:\/\/embed\.podcasts\.apple\.com\//, 'audio', 'Apple Podcasts'],
  [/^https:\/\/www\.linkedin\.com\/embed\/feed\/update\/urn:li:activity:\d+$/, 'post', 'LinkedIn'],
  [/^https:\/\/www\.instagram\.com\/p\/[\w-]+\/embed$/, 'post', 'Instagram'],
];
const playerFor = item => PLAYERS.find(([pattern]) => pattern.test(item.embed_url || ''));
// Outlets without a picture come with their logo (a small icon); it isn't shown as a picture
const isLogo = url => /google\.com\/s2\/favicons/.test(url || '');
const hasPicture = item => Boolean(item.image_url) && !isLogo(item.image_url);

function frame(src, title, shape, sandboxed) {
  const node = el('iframe', `media-frame media-frame--${shape}`);
  node.src = src;
  node.title = title;
  node.loading = 'lazy';
  node.allow = 'encrypted-media; picture-in-picture; fullscreen; clipboard-write';
  node.allowFullscreen = true;
  node.referrerPolicy = 'strict-origin-when-cross-origin';
  // Another site's whole page: it can run, but can't navigate this page
  if (sandboxed) node.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms');
  return node;
}

// What sits at the top of an open item: its player, the live page, its picture, or nothing
function mediaStage(item) {
  const player = playerFor(item);
  if (player) return frame(item.embed_url, item.title, player[1]);
  if (/^https:\/\//.test(item.frame_url || '')) {
    const box = el('div', 'media-page');
    box.append(el('p', 'media-page__note', `Live preview of ${item.publisher || 'the original page'}`), frame(item.frame_url, item.title, 'page', true));
    return box;
  }
  if (hasPicture(item)) {
    const img = el('img', 'media-picture');
    img.src = item.image_url;
    img.alt = '';
    img.addEventListener('error', () => img.remove());
    return img;
  }
  return null;
}

// The words of an open item: a paper's abstract and authors, else its summary
function mediaText(item) {
  const nodes = [];
  if (item.kind === 'paper') {
    if (item.content) {
      // The first part of the abstract, the rest folded away so the viewer doesn't open on a wall of text
      const [first, ...rest] = item.content.split(/\n\n+/);
      nodes.push(el('p', 'viewer__lead', first.length > 360 ? `${first.slice(0, 360).replace(/\s+\S*$/, '')}…` : first));
      if (rest.length || first.length > 360) {
        const fold = el('details', 'media-abstract');
        fold.append(el('summary', '', 'Read the full abstract'), ...item.content.split(/\n\n+/).map(part => el('p', '', part)));
        nodes.push(fold);
      }
    } else {
      nodes.push(el('p', 'viewer__lead', 'PubMed has no abstract for this paper; the full record is on PubMed.'));
    }
    if (item.summary) nodes.push(el('p', 'viewer__author', `Authors: ${item.summary}`));
  } else if (item.summary) {
    nodes.push(el('p', 'viewer__lead', item.summary));
  }
  if (item.people?.length) nodes.push(el('p', 'viewer__author', `About: ${item.people.join(', ')}`));
  return nodes;
}

const VERBS = { video: 'Watch', audio: 'Listen', post: 'View' };

function sourceLabel(item) {
  const player = playerFor(item);
  if (item.source === 'pubmed') return 'Read on PubMed ↗';
  if (player) return `${VERBS[player[1]]} on ${player[2]} ↗`;
  return `Read on ${item.publisher || 'the original site'} ↗`;
}

// ---- Viewer: one story or media item at a time, with Previous / Next within its own list ----

const viewer = document.getElementById('news-viewer');
// What Previous / Next step through, by the address prefix: #news-3 is a Sesh story, #media-12 outside coverage
const groups = { news: [], media: [] };

function fillViewer(group, entry) {
  const box = document.getElementById('viewer-media');
  box.replaceChildren();
  box.className = 'viewer__media';
  const text = document.getElementById('viewer-text');
  const source = document.getElementById('viewer-source');
  document.getElementById('viewer-title').textContent = entry.title;

  if (group === 'media') {
    const stage = mediaStage(entry) || mediaArt(entry);  // no picture: the same tile as its card
    if (stage.tagName !== 'IMG') box.classList.add('viewer__media--frame');
    box.append(stage);
    box.hidden = false;
    document.getElementById('viewer-meta').replaceWith(Object.assign(mediaMeta(entry, 'p'), { id: 'viewer-meta' }));
    text.replaceChildren(...mediaText(entry));
    source.textContent = sourceLabel(entry);
  } else {
    box.hidden = !entry.image_url;
    if (entry.image_url) {
      const img = el('img');
      img.src = entry.image_url;
      img.alt = entry.title;
      box.append(img);
    }
    document.getElementById('viewer-meta').replaceWith(Object.assign(meta(entry, 'p'), { id: 'viewer-meta' }));
    text.replaceChildren(el('p', 'viewer__lead', entry.excerpt));
    if (entry.content && entry.content !== entry.excerpt) text.append(el('p', '', entry.content));
    if (entry.author) text.append(el('p', 'viewer__author', `By ${entry.author}`));
    source.textContent = "Read on Sesh's site ↗";
  }
  source.hidden = !entry.url;
  if (entry.url) source.href = entry.url;
}

function showEntry(group, index) {
  const list = groups[group];
  const entry = list[index];
  if (!viewer || !entry) return;
  viewer.dataset.group = group;
  viewer.dataset.index = index;
  document.getElementById('viewer-position').textContent =
    `${group === 'media' ? 'Item' : 'Story'} ${index + 1} of ${list.length}`;
  fillViewer(group, entry);
  viewer.querySelector('[data-viewer="prev"]').disabled = index === 0;
  viewer.querySelector('[data-viewer="next"]').disabled = index === list.length - 1;
  if (!viewer.open) viewer.showModal();
}

// The address names the open entry: #news-3 or #media-12 opens it, no hash closes the viewer
function syncWithAddress() {
  const match = location.hash.match(/^#(news|media)-(.+)$/);
  const index = match ? groups[match[1]].findIndex(entry => String(entry.id) === decodeURIComponent(match[2])) : -1;
  if (index >= 0) showEntry(match[1], index);
  else if (viewer?.open) viewer.close();
}

function go(index) {
  const group = viewer.dataset.group || 'news';
  const entry = groups[group][index];
  if (entry) location.hash = `${group}-${entry.id}`;
}

if (viewer) {
  viewer.addEventListener('click', event => {
    const action = event.target.closest('[data-viewer]')?.dataset.viewer;
    const index = Number(viewer.dataset.index);
    if (action === 'close' || event.target === viewer) viewer.close();  // the button, or a click outside the story
    if (action === 'prev') go(index - 1);
    if (action === 'next') go(index + 1);
  });
  viewer.addEventListener('keydown', event => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step && event.target.tagName !== 'IFRAME') go(Number(viewer.dataset.index) + step);
  });
  // Closed (button, Esc or outside click): stop any video, and drop the entry from the address without a page jump
  viewer.addEventListener('close', () => {
    document.getElementById('viewer-media').replaceChildren();
    if (location.hash) history.pushState(null, '', location.pathname + location.search);
  });
  window.addEventListener('hashchange', syncWithAddress);
}

async function fillNewsPage(list) {
  groups.news = savedStories();
  syncWithAddress();
  try {
    groups.news = (await getNews()).articles;
    list.replaceChildren(...groups.news.map(card));
  } catch (error) {
    // Backend unreachable: keep the saved cards
  }
  syncWithAddress();
}

// ---- The In the Media feed (news.md #in-the-media) ----
// Search and filter chips that stay at the top while scrolling, then the coverage in sections, each in the
// form its medium is known by, with no boxes: Watch (video thumbnails), Listen (podcast episodes),
// Interviews (pull quotes with the team's portraits), In the press (a lead story and headlines),
// Social (posts with clickable hashtags) and Research (papers by year). More loads as you scroll.
// Anything opens in the viewer, where videos and podcasts play and papers show their abstract.
const BATCH = 10;
const KIND_ORDER = [['video', 'Videos'], ['podcast', 'Podcasts'], ['interview', 'Interviews'], ['article', 'Articles'], ['post', 'Posts'], ['paper', 'Research']];
const KIND_ICON = { video: '▶', interview: '“', podcast: '♪', article: '¶', paper: '§', post: '#' };

// Everyone on the team (_data/sesh_team.yml), for the people dropdown
const TEAM = {{ site.data.sesh_team | map: 'name' | jsonify }};

// The team's portraits (_data/sesh_team.yml), for interviews and posts about them
const PORTRAITS = {
  {%- for person in site.data.sesh_team %}
  {{ person.name | jsonify }}: {{ person.image | relative_url | jsonify }},
  {%- endfor %}
};

// The designed tile for an item without a picture: one of four tints, the kind's mark, the outlet
function mediaArt(item, box = el('span'), withSource = true) {
  box.className = `media-art media-art--${item.kind} media-art--tint${Number(item.id) % 4}`;
  box.setAttribute('aria-hidden', 'true');
  box.replaceChildren(el('span', 'media-art__mark', KIND_ICON[item.kind] || '•'));
  if (withSource) box.append(el('span', 'media-art__source', item.publisher || item.kind_label));
  return box;
}

// An item's picture in a box of the caller's shape, or its tile if it has none (or it fails to load)
function mediaThumb(item, className, withSource = true) {
  const box = el('span', className);
  if (hasPicture(item)) {
    const img = storyImage(item, () => { box.replaceChildren(); box.append(mediaArt(item, el('span'), withSource)); });
    box.append(img);
  } else {
    box.append(mediaArt(item, el('span'), withSource));
  }
  return box;
}

const openLink = (item, className) => {
  const link = el('a', className);
  link.href = `#media-${item.id}`;
  return link;
};

// Research topics, for grouping papers on the timeline by subject rather than by date.
// Matched against the title in MATCH order (the first fits best); shown in the order listed in TOPIC_ORDER.
const TOPICS = {
  biopsy: { name: 'Liquid biopsy', note: 'Reading cancer from a blood draw', pattern: /liquid biops|cell-free|\bLOH\b|loss of heterozygosity/i },
  bioeng: { name: 'Bioengineering & modeling', note: 'Earlier PhD work at RPI', pattern: /optimal experimental|co-culture|metabolic engineering|computational/i },
  tcell: { name: 'Engineered T cells', note: 'Cell therapies that hunt tumors', pattern: /\bTCR\b|T[- ]cells?\b/i },
  checkpoint: { name: 'Checkpoint immunotherapy', note: 'Releasing the brakes on immunity', pattern: /PD-L1|TGF|checkpoint|neoepitope|blockade/i },
  hpv: { name: 'HPV & head and neck cancer', note: 'Virus-driven and head and neck tumors', pattern: /HPV|papilloma|head and neck/i },
  other: { name: 'More research', note: 'Other papers', pattern: /./ },
};
const TOPIC_MATCH = ['biopsy', 'bioeng', 'tcell', 'checkpoint', 'hpv', 'other'];
const TOPIC_ORDER = ['biopsy', 'tcell', 'checkpoint', 'hpv', 'bioeng', 'other'];
const topicOf = item => TOPIC_MATCH.find(key => TOPICS[key].pattern.test(item.title));

const byline = item => [...(item.people || []), item.publisher].filter(Boolean).join(' · ');
const year = item => (item.date || '').slice(0, 4);

// The person's portrait if we have one, else the outlet's first letter
function avatar(item) {
  const name = (item.people || []).find(person => PORTRAITS[person]);
  const box = el('span', 'media-avatar');
  if (name) {
    const img = el('img');
    img.src = PORTRAITS[name];
    img.alt = '';
    box.append(img);
  } else {
    box.textContent = (item.publisher || item.kind_label || '?').trim().charAt(0).toUpperCase();
  }
  return box;
}

// Each section's form. make(body, total, ctx) returns add(item, index) for the feed to call per item.
const SECTIONS = [
  {
    key: 'watch', title: 'Watch', note: 'Videos', kinds: ['video'],
    make(body, total) {
      const grid = el('div', `vid-grid${total === 1 ? ' vid-grid--one' : ''}`);
      body.append(grid);
      return (item, i) => {
        const link = openLink(item, `vid${i === 0 ? ' vid--lead' : ''}`);
        const thumb = mediaThumb(item, 'vid__thumb', false);
        thumb.append(el('span', 'vid__play', '▶'), el('span', 'vid__badge', 'Watch'));
        const text = el('span', 'vid__text');
        text.append(el('span', 'vid__title', item.title), el('span', 'vid__by', [byline(item), mediaDate(item).textContent].filter(Boolean).join(' · ')));
        link.append(thumb, text);
        grid.append(link);
      };
    },
  },
  {
    key: 'listen', title: 'Listen', note: 'Podcasts and audio', kinds: ['podcast'],
    make(body) {
      const list = el('div', 'pod-list');
      body.append(list);
      return (item, i) => {
        const link = openLink(item, `pod${i === 0 ? ' pod--lead' : ''}`);
        const text = el('span', 'pod__text');
        if (i === 0) text.append(el('span', 'pod__label', 'Latest episode'));
        text.append(el('span', 'pod__show', item.publisher || 'Podcast'), el('span', 'pod__title', item.title));
        const when = el('span', 'pod__when');
        when.append(mediaDate(item));
        if (item.people?.length) when.append(` · with ${item.people.join(', ')}`);
        text.append(when);
        link.append(mediaThumb(item, 'pod__cover', false), text, el('span', 'pod__wave'), el('span', 'pod__play', '▶'));
        list.append(link);
      };
    },
  },
  {
    key: 'talk', title: 'Interviews', note: 'Conversations with the team', kinds: ['interview'],
    make(body, total) {
      const list = el('div', `quote-list${total === 1 ? ' quote-list--one' : ''}`);
      body.append(list);
      return item => {
        const link = openLink(item, 'quote');
        const foot = el('span', 'quote__foot');
        const who = el('span', 'quote__who');
        who.append(el('span', 'quote__name', (item.people || []).join(', ') || item.publisher), el('span', 'quote__src', [item.people?.length ? item.publisher : '', mediaDate(item).textContent].filter(Boolean).join(' · ')));
        foot.append(avatar(item), who, el('span', 'quote__go', 'Read →'));
        link.append(el('span', 'quote__mark', '“'), el('span', 'quote__text', item.title), foot);
        list.append(link);
      };
    },
  },
  {
    key: 'press', title: 'In the press', note: 'News coverage', kinds: ['article'],
    make(body) {
      const lead = el('div', 'press-lead-slot');
      const list = el('div', 'press-list');
      body.append(lead, list);
      return (item, i) => {
        const outlet = el('span', 'press__outlet');
        if (isLogo(item.image_url)) {
          const icon = el('img', 'press__icon');
          icon.src = item.image_url;
          icon.alt = '';
          icon.addEventListener('error', () => icon.remove());
          outlet.append(icon);
        }
        outlet.append(item.publisher || 'News');
        if (i === 0) {
          const link = openLink(item, 'press-lead');
          const text = el('span', 'press-lead__text');
          text.append(outlet, el('span', 'press-lead__title', item.title));
          if (item.summary) text.append(el('span', 'press-lead__summary', item.summary));
          text.append(mediaDate(item));
          link.append(mediaThumb(item, 'press-lead__pic'), text);
          lead.append(link);
          return;
        }
        const link = openLink(item, 'press-item');
        const text = el('span', 'press-item__text');
        text.append(outlet, el('span', 'press-item__title', item.title), mediaDate(item));
        link.append(text);
        if (hasPicture(item)) link.append(mediaThumb(item, 'press-item__pic', false));
        list.append(link);
      };
    },
  },
  {
    key: 'social', title: 'Social', note: 'Posts from LinkedIn, Instagram and more', kinds: ['post'],
    make(body, total, ctx) {
      const grid = el('div', 'post-grid');
      body.append(grid);
      return item => {
        const post = el('article', 'post');
        const head = el('div', 'post__head');
        const who = el('span', 'post__who');
        who.append(el('span', 'post__name', (item.people || [])[0] || item.publisher || 'Post'), el('span', 'post__where', [playerFor(item)?.[2] || item.publisher, mediaDate(item).textContent].filter(Boolean).join(' · ')));
        head.append(avatar(item), who);
        const link = openLink(item, 'post__body');
        if (hasPicture(item)) link.append(mediaThumb(item, 'post__pic', false));
        // The post's words without its hashtags, which get their own row of buttons
        const words = (item.summary || item.title).replace(/(^|\s)#[\p{L}\p{N}_]+/gu, ' ').replace(/\s+/g, ' ').trim();
        link.append(el('span', 'post__text', words || item.title));
        post.append(head, link);
        const tags = [...new Set(`${item.title} ${item.summary}`.match(/#[\p{L}\p{N}_]+/gu) || [])];
        if (tags.length) {
          const row = el('div', 'post__tags');
          tags.slice(0, 8).forEach(tag => {
            const b = el('button', 'post__tag', tag);
            b.type = 'button';
            b.title = `Show everything with ${tag}`;
            b.addEventListener('click', () => ctx.search(tag));
            row.append(b);
          });
          post.append(row);
        }
        grid.append(post);
      };
    },
  },
  {
    key: 'research', title: 'Research', note: 'Papers and inventions, by topic', kinds: ['paper'],
    // Grouped by topic (TOPIC_ORDER), newest first within each
    arrange(list) {
      this.counts = {};
      list.forEach(item => { const key = topicOf(item); this.counts[key] = (this.counts[key] || 0) + 1; });
      return TOPIC_ORDER.flatMap(key => list.filter(item => topicOf(item) === key));
    },
    make(body) {
      const timeline = el('div', 'papers');
      body.append(timeline);
      let group = null;
      return item => {
        const key = topicOf(item);
        if (!group || group.dataset.topic !== key) {
          group = el('div', 'papers__year');
          group.dataset.topic = key;
          const label = el('div', 'papers__label');
          const count = this.counts?.[key] || 1;
          label.append(el('span', 'papers__topic', TOPICS[key].name), el('span', 'papers__note', TOPICS[key].note),
            el('span', 'papers__count', `${count} ${count === 1 ? 'paper' : 'papers'}`));
          group.append(label, el('div', 'papers__list'));
          timeline.append(group);
        }
        const link = openLink(item, 'paper');
        const authors = el('span', 'paper__authors');
        if (item.source === 'pubmed') {
          // A PubMed author list, with the team's own names in bold ("Sinkoe AL")
          (item.summary || '').replace(/\.$/, '').split(', ').forEach((name, i) => {
            if (i) authors.append(', ');
            authors.append(/Sinkoe|Creager|Lowe/.test(name) ? el('strong', '', name) : name);
          });
        } else {
          authors.textContent = item.summary || '';  // an invention or report: its description as written
        }
        const top = el('span', 'paper__top');
        top.append(el('span', `paper__journal paper__journal--tint${Number(item.id) % 4}`, item.publisher), el('span', 'paper__year', year(item)));
        link.append(top, el('span', 'paper__title', item.title), authors,
          el('span', 'paper__more', item.content ? 'Read the abstract →' : item.source === 'pubmed' ? 'View on PubMed →' : 'Read more →'));
        group.lastChild.append(link);
      };
    },
  },
];

// The saved copy of the coverage, shown when the backend can't be reached or takes too long
const SAVED_MEDIA = {{ site.data.sesh_media | jsonify }};

async function getMedia() {
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), 5000);
  try {
    const response = await fetch(`${pythonURI}/api/media`, { ...fetchOptions, cache: 'no-store', signal: giveUp.signal });
    if (!response.ok) throw new Error(`Media request failed: ${response.status}`);
    const { items } = await response.json();
    if (items?.length) return items;
  } catch (error) {
    // Backend unreachable: the saved copy below
  } finally {
    clearTimeout(timer);
  }
  return SAVED_MEDIA || [];
}

async function fillMedia(section) {
  const items = await getMedia();
  if (!items.length) return;

  const $ = id => section.querySelector(`#${id}`);
  const search = $('media-search');
  const feed = $('media-feed');
  const sentinel = $('media-sentinel');
  const end = $('media-end');
  const state = { kind: '', person: '', query: '' };
  let queue = [];     // [{ def, total, item }] in feed order, still to show
  let shown = 0;
  let current = null; // the section being filled: { key, add, count }

  const ctx = {
    search(text) {  // a hashtag: search for it from the top of the feed
      search.value = text;
      state.query = text.toLowerCase();
      restart();
      section.scrollIntoView({ behavior: 'smooth' });
    },
  };

  // A row of chips to choose one from ("All" first), with how many items each has
  function chips(box, choices, key) {
    box.replaceChildren(...choices.map(([value, label, count]) => {
      const b = el('button', 'media-filter', `${label} `);
      b.type = 'button';
      b.dataset.value = value;
      b.append(el('span', 'media-filter__count', String(count)));
      b.addEventListener('click', () => { state[key] = value; restart(); });
      return b;
    }));
  }
  const kindCounts = {};
  const personCounts = {};
  items.forEach(item => {
    kindCounts[item.kind] = (kindCounts[item.kind] || 0) + 1;
    (item.people || []).forEach(name => { personCounts[name] = (personCounts[name] || 0) + 1; });
  });
  chips($('media-kinds'), [['', 'All', items.length],
    ...KIND_ORDER.filter(([kind]) => kindCounts[kind]).map(([kind, label]) => [kind, label, kindCounts[kind]])], 'kind');
  // Dropdown of the whole team (in the About page's order), also those without coverage yet, then anyone else named
  const people = [...new Set([...TEAM, ...Object.keys(personCounts)])];
  const peopleMenu = $('media-people');
  peopleMenu.replaceChildren(...['', ...people].map(name => {
    const option = el('option', '', name || 'Everyone');
    option.value = name;
    return option;
  }));
  peopleMenu.addEventListener('change', () => { state.person = peopleMenu.value; restart(); });

  // filters defaults to what is picked now; a button's count asks "what if this one were picked?"
  function matches(item, filters = state) {
    if (filters.kind && item.kind !== filters.kind) return false;
    if (filters.person && !(item.people || []).includes(filters.person)) return false;
    if (!filters.query) return true;
    const text = [item.title, item.summary, item.publisher, item.kind_label, ...(item.people || [])].join(' ').toLowerCase();
    return filters.query.split(/\s+/).every(word => text.includes(word));
  }

  // A section's heading, then its body in its own form
  function startSection(def, total) {
    const wrap = el('section', `media-section media-section--${def.key}`);
    const head = el('header', 'media-section__head');
    const titles = el('div', 'media-section__titles');
    titles.append(el('h3', 'media-section__title', def.title), el('p', 'media-section__note', `${def.note} · ${total}`));
    head.append(titles);
    if (!state.kind && def.kinds.length === 1 && total > 1 && total < items.length) {
      const only = el('button', 'media-section__only', 'Only these →');
      only.type = 'button';
      only.addEventListener('click', () => { state.kind = def.kinds[0]; restart(); section.scrollIntoView({ behavior: 'smooth' }); });
      head.append(only);
    }
    const body = el('div', 'media-section__body');
    wrap.append(head, body);
    feed.append(wrap);
    current = { key: def.key, add: def.make(body, total, ctx), count: 0 };
  }

  // Show the next batch: new sections start as the feed reaches them
  function more() {
    const batch = queue.slice(shown, shown + BATCH);
    batch.forEach(({ def, total, item }) => {
      if (current?.key !== def.key) startSection(def, total);
      current.add(item, current.count);
      current.count += 1;
    });
    shown += batch.length;
    const done = shown >= queue.length;
    sentinel.hidden = done;
    end.hidden = !done || !queue.length;
  }

  function restart() {
    const found = items.filter(item => matches(item));
    queue = SECTIONS.flatMap(def => {
      let inSection = found.filter(item => def.kinds.includes(item.kind));
      if (def.arrange) {
        inSection = def.arrange(inSection);
      } else {
        // Lead with the newest item that has a real picture, so the big spot is never a plain tile
        const lead = inSection.findIndex(hasPicture);
        if (lead > 0) inSection.unshift(...inSection.splice(lead, 1));
      }
      return inSection.map(item => ({ def, total: inSection.length, item }));
    });
    groups.media = queue.map(entry => entry.item);  // the viewer's Previous / Next follow the feed
    feed.replaceChildren();
    current = null;
    shown = 0;
    section.querySelectorAll('.media-filter').forEach(button => {
      const pressed = button.dataset.value === state.kind;
      button.setAttribute('aria-pressed', String(pressed));
      // The count is how many items clicking it would show, with the other filters and the search kept
      const count = items.filter(item => matches(item, { ...state, kind: button.dataset.value })).length;
      button.querySelector('.media-filter__count').textContent = String(count);
      button.disabled = count === 0 && !pressed;
    });
    peopleMenu.value = state.person;
    for (const option of peopleMenu.options) {
      const count = items.filter(item => matches(item, { ...state, person: option.value })).length;
      option.textContent = `${option.value || 'Everyone'} (${count})`;
    }
    const count = $('media-count');
    count.replaceChildren(found.length === items.length ? `${items.length} items` : `${found.length} of ${items.length} items`);
    if (found.length < items.length) {
      const nobody = state.person && !personCounts[state.person];
      if (nobody) count.replaceChildren(`No coverage of ${state.person} found yet`);
      const clear = el('button', 'media-clear', found.length || nobody ? 'Clear filters' : 'Nothing matches. Clear filters');
      clear.type = 'button';
      clear.addEventListener('click', () => {
        Object.assign(state, { kind: '', person: '', query: '' });
        search.value = '';
        restart();
      });
      count.append(' · ', clear);
    }
    more();
  }

  // Infinite scroll: load the next batch when the end of the feed comes within reach
  new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting) && shown < queue.length) more();
  }, { rootMargin: '600px 0px' }).observe(sentinel);

  let typing;
  search.addEventListener('input', () => {
    clearTimeout(typing);
    typing = setTimeout(() => { state.query = search.value.trim().toLowerCase(); restart(); }, 150);
  });
  restart();
  section.hidden = false;
  syncWithAddress();  // a #media-... address can open now
}

// From Sesh as a row that scrolls sideways, with arrow buttons
function fillRail(rail) {
  const step = direction => rail.scrollBy({ left: direction * rail.clientWidth * 0.9, behavior: 'smooth' });
  document.querySelectorAll('[data-rail]').forEach(button => {
    button.addEventListener('click', () => step(Number(button.dataset.rail)));
  });
  const update = () => {
    const back = document.querySelector('[data-rail="-1"]');
    const next = document.querySelector('[data-rail="1"]');
    if (back) back.disabled = rail.scrollLeft <= 2;
    if (next) next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
  };
  rail.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(rail);
  update();
}

// Home page: the featured story large, with the next few as "More news" beside it
function picture(article, className) {
  const box = el(className === 'home-news__thumb' ? 'span' : 'div', className);
  box.append(storyImage(article, () => box.remove()));  // no copy of the picture loads
  return box;
}

async function fillHome(list) {
  const { articles } = await getNews(Number(list.dataset.limit) || 5);
  const [featured, ...rest] = articles;
  const link = article => `${NEWS_PAGE}#news-${article.id}`;

  const card = document.getElementById('home-news-featured');
  if (card && featured) {
    const body = el('div', 'home-news__body');
    const meta = el('p', 'home-news__meta', `${featured.featured ? 'Featured · ' : ''}${featured.category} · `);
    meta.append(time(featured));
    const more = el('a', 'ocs__btn accent fill', 'Read full story');
    more.href = link(featured);
    const actions = el('div', 'home-news__actions');
    actions.append(more);
    if (featured.url) actions.append(sourceLink(featured, 'ocs__btn accent'));
    body.append(meta, el('h3', '', featured.title), el('p', '', featured.excerpt), actions);
    card.replaceChildren(...(featured.image_url ? [picture(featured, 'home-news__image')] : []), body);
  }

  list.replaceChildren(...rest.map(article => {
    const item = el('li');
    const row = el('a', 'home-news__row');
    row.href = link(article);
    if (article.image_url) row.append(picture(article, 'home-news__thumb'));
    const text = el('span', 'home-news__text');
    const tag = el('span', 'home-news__tag', `${article.category} · `);
    tag.append(time(article));
    text.append(tag, el('span', 'home-news__title', article.title));
    row.append(text);
    item.append(row);
    return item;
  }));
}

const newsList = document.getElementById('news-list');
const homeList = document.getElementById('home-news');
if (newsList) fillNewsPage(newsList);
if (homeList) fillHome(homeList).catch(() => {});
const mediaSection = document.getElementById('in-the-media');
if (mediaSection) fillMedia(mediaSection);
const rail = document.querySelector('.news-rail');
if (rail) fillRail(rail);
