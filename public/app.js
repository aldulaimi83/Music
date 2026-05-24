const loginView = document.querySelector('#loginView');
const controlView = document.querySelector('#controlView');
const loginForm = document.querySelector('#loginForm');
const loginMessage = document.querySelector('#loginMessage');
const controlMessage = document.querySelector('#controlMessage');
const searchForm = document.querySelector('#searchForm');
const searchInput = document.querySelector('#searchInput');
const logoutButton = document.querySelector('#logoutButton');
const controlButtons = document.querySelectorAll('[data-command]');

function showAuthed(authed) {
  loginView.hidden = authed;
  controlView.hidden = !authed;
}

function setMessage(element, text, isError = false) {
  element.textContent = text;
  element.classList.toggle('error', isError);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

async function loadStatus() {
  try {
    const data = await api('/api/status');
    showAuthed(data.authed);
  } catch {
    showAuthed(false);
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submitButton = loginForm.querySelector('button');
  submitButton.disabled = true;
  setMessage(loginMessage, 'Checking PIN...');

  try {
    await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({ pin: loginForm.pin.value })
    });
    loginForm.reset();
    setMessage(loginMessage, '');
    showAuthed(true);
  } catch (error) {
    setMessage(loginMessage, error.message, true);
  } finally {
    submitButton.disabled = false;
  }
});

logoutButton.addEventListener('click', async () => {
  try {
    await api('/api/logout', { method: 'POST' });
  } finally {
    showAuthed(false);
  }
});

controlButtons.forEach((button) => {
  button.addEventListener('click', async () => {
    button.disabled = true;
    setMessage(controlMessage, `Sending ${button.textContent}...`);

    try {
      await api(`/api/control/${button.dataset.command}`, { method: 'POST' });
      setMessage(controlMessage, `${button.textContent} sent`);
    } catch (error) {
      setMessage(controlMessage, error.message, true);
    } finally {
      button.disabled = false;
    }
  });
});

searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = searchInput.value.trim();

  if (!query) {
    return;
  }

  const submitButton = searchForm.querySelector('button');
  submitButton.disabled = true;
  setMessage(controlMessage, 'Opening search on Mac...');

  try {
    await api('/api/search', {
      method: 'POST',
      body: JSON.stringify({ query })
    });
    setMessage(controlMessage, 'Search opened on Mac');
  } catch (error) {
    setMessage(controlMessage, error.message, true);
  } finally {
    submitButton.disabled = false;
  }
});

loadStatus();
