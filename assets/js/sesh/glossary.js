// Glossary filter: hides terms that don't match the search box
const search = document.getElementById('glossary-search');
const items = [...document.querySelectorAll('.glossary__item')];
const empty = document.getElementById('glossary-empty');

function filterTerms(query) {
  const normalizedQuery = query.trim().toLowerCase();
  let shown = 0;
  items.forEach(item => {
    const match = item.textContent.toLowerCase().includes(normalizedQuery);
    item.hidden = !match;
    if (match) shown++;
  });
  empty.hidden = shown > 0;
}

search.addEventListener('input', () => {
  filterTerms(search.value);
});

filterTerms(search.value);
