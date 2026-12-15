const listContainer = document.getElementById('marginalia-list');
const recordCountEl = document.getElementById('record-count');
const genreFilterEl = document.getElementById('genre-filter');
const formEl = document.getElementById('marginalia-form');
const feedbackEl = document.getElementById('feedback-banner');

function showFeedback(message, type = 'error') {
  feedbackEl.textContent = message;
  feedbackEl.className = `feedback ${type}`;
}

function hideFeedback() {
  feedbackEl.className = 'feedback hidden';
  feedbackEl.textContent = '';
}

function createCardElement(item) {
  const card = document.createElement('article');
  card.className = 'note-card';

  const header = document.createElement('div');
  header.className = 'card-header';

  const title = document.createElement('h3');
  title.className = 'book-title';
  title.textContent = item.bookTitle;
  header.appendChild(title);

  if (item.isFavorite) {
    const fav = document.createElement('span');
    fav.className = 'favorite-star';
    fav.textContent = '★ Favorite';
    header.appendChild(fav);
  }

  const meta = document.createElement('div');
  meta.className = 'book-meta';

  const genreBadge = document.createElement('span');
  genreBadge.className = 'genre-pill';
  genreBadge.textContent = item.genre;

  const authorPage = document.createElement('span');
  authorPage.textContent = `${item.author} · p. ${item.page}`;

  meta.appendChild(genreBadge);
  meta.appendChild(authorPage);

  const quote = document.createElement('blockquote');
  quote.className = 'quote-block';
  quote.textContent = `“${item.quote}”`;

  const note = document.createElement('p');
  note.className = 'note-text';
  note.textContent = item.note;

  const footer = document.createElement('div');
  footer.className = 'card-footer';

  const tagsDiv = document.createElement('div');
  tagsDiv.className = 'tags-list';
  if (Array.isArray(item.tags)) {
    item.tags.forEach((tagText) => {
      const span = document.createElement('span');
      span.className = 'tag';
      span.textContent = `#${tagText}`;
      tagsDiv.appendChild(span);
    });
  }

  const dateSpan = document.createElement('span');
  const formattedDate = new Date(item.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
  dateSpan.textContent = `ID: ${item.id} · ${formattedDate}`;

  footer.appendChild(tagsDiv);
  footer.appendChild(dateSpan);

  card.append(header, meta, quote, note, footer);
  return card;
}

async function loadMarginalia(genre = '') {
  try {
    const url = genre
      ? `/api/marginalia?genre=${encodeURIComponent(genre)}`
      : '/api/marginalia';

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to load annotations');
    }

    listContainer.innerHTML = '';
    recordCountEl.textContent = `${data.length} ${data.length === 1 ? 'note' : 'notes'}`;

    if (data.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'No marginalia entries found for this category.';
      listContainer.appendChild(empty);
      return;
    }

    [...data].reverse().forEach((item) => {
      listContainer.appendChild(createCardElement(item));
    });
  } catch (err) {
    recordCountEl.textContent = 'Error';
    showFeedback(err.message, 'error');
  }
}

genreFilterEl.addEventListener('change', (e) => {
  hideFeedback();
  loadMarginalia(e.target.value);
});

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideFeedback();

  const rawTags = document.getElementById('tags').value;
  const tagsArray = rawTags
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  const pageInput = document.getElementById('page').value;

  const payload = {
    bookTitle: document.getElementById('bookTitle').value,
    author: document.getElementById('author').value,
    genre: document.getElementById('genre').value,
    page: pageInput === '' ? null : Number(pageInput),
    quote: document.getElementById('quote').value,
    note: document.getElementById('note').value,
    tags: tagsArray,
    isFavorite: document.getElementById('isFavorite').checked
  };

  try {
    const response = await fetch('/api/marginalia', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (!response.ok) {
      showFeedback(`Server Error (${response.status}): ${result.error}`, 'error');
      return;
    }

    formEl.reset();
    showFeedback(`Saved annotation "${result.bookTitle}" (${result.id})!`, 'success');
    loadMarginalia(genreFilterEl.value);
  } catch (err) {
    showFeedback(`Network error: ${err.message}`, 'error');
  }
});


loadMarginalia();