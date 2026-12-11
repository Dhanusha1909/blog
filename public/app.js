const $ = (s) => document.querySelector(s);
const esc = (v) => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let auth = JSON.parse(localStorage.getItem('auth')), page = 'home', postId = null, post = null;
const setAuth = (a) => { auth = a; localStorage.setItem('auth', JSON.stringify(a)); };

async function api(path, method = 'GET', body) {
  const res = await fetch('/api' + path, {
    method, body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(auth && { Authorization: 'Bearer ' + auth.token }) }
  });
  const data = res.status === 204 ? null : await res.json();
  if (res.status === 401 && auth) { setAuth(null); nav(); }
  if (!res.ok) throw new Error(data.error);
  return data;
}
const btn = (label, action, id = '') => `<button type="button" data-a="${action}" data-id="${id}">${label}</button>`;
const input = (name, label, type = 'text', value = '') =>
  `<input name="${name}" type="${type}" placeholder="${label}" aria-label="${label}" value="${esc(value)}" required>`;
const area = (name, label, value = '') =>
  `<textarea name="${name}" rows="5" placeholder="${label}" aria-label="${label}" required>${esc(value)}</textarea>`;
const meta = (x) => `<small>${esc(x.author)}, ${new Date(x.created_at).toLocaleDateString()}</small>`;
const mine = (id) => auth?.user.id === id;
function nav() {
  $('#nav').innerHTML = btn('Posts', 'home') +
    (auth ? btn('Write', 'write') + btn('Log out', 'logout') : btn('Log in', 'login'));
}

const views = {
  async home() {
    const posts = await api('/posts');
    return posts.map(p => `<article><h2>${esc(p.title)}</h2>${meta(p)}
      <p>${esc(p.body.slice(0, 160))}${p.body.length > 160 ? '…' : ''}</p>${btn('Read', 'post', p.id)}</article>`).join('')
      || 'No posts yet. Log in and write the first one.';
  },
  async post() {
    post = await api('/posts/' + postId);
    return `<article><h2>${esc(post.title)}</h2>${meta(post)}<p class="text">${esc(post.body)}</p>
      ${mine(post.user_id) ? btn('Edit', 'edit') + btn('Delete', 'delete') : ''}</article><h3>Comments</h3>
      ${post.comments.map(c => `<div class="comment">${meta(c)}<div class="text">${esc(c.body)}</div>
      ${mine(c.user_id) || mine(post.user_id) ? btn('Delete comment', 'uncomment', c.id) : ''}</div>`).join('') || '<p>No comments yet.</p>'}
      ${auth ? `<form data-f="comment">${area('body', 'Your comment')}<button>Post comment</button></form>` : '<p>Log in to comment.</p>'}`;
  },
  write: () => `<form data-f="create">${input('title', 'Title')}${area('body', 'Content')}<button>Publish</button></form>`,
  edit: () => `<form data-f="update">${input('title', 'Title', 'text', post.title)}${area('body', 'Content', post.body)}<button>Save changes</button></form>`,
  login: () => `<h2>Log in</h2><form data-f="login">${input('email', 'Email', 'email')}${input('password', 'Password', 'password')}<button>Log in</button></form>
    <h2>Create account</h2><form data-f="register">${input('name', 'Name')}${input('email', 'Email', 'email')}${input('password', 'Password (8+ characters)', 'password')}<button>Create account</button></form>`
};
async function show(name = page) {
  page = name;
  $('#msg').textContent = '';
  nav();
  try { $('#view').innerHTML = await views[name](); }
  catch (e) { $('#msg').textContent = e.message; }
}

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  const { a, id } = el.dataset;
  try {
    if (a === 'logout') { setAuth(null); return show('home'); }
    if (a === 'post') postId = id;
    if (a === 'delete') {
      if (!confirm('Delete this post?')) return;
      await api('/posts/' + postId, 'DELETE');
      return show('home');
    }
    if (a === 'uncomment') {
      await api(`/posts/${postId}/comments/${id}`, 'DELETE');
      return show('post');
    }
    show(a);
  } catch (err) { $('#msg').textContent = err.message; }
});

document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const type = e.target.dataset.f, data = Object.fromEntries(new FormData(e.target));
  try {
    if (type === 'login' || type === 'register') {
      setAuth(await api('/auth/' + type, 'POST', data));
      return show('home');
    }
    if (type === 'create') postId = (await api('/posts', 'POST', data)).id;
    if (type === 'update') await api('/posts/' + postId, 'PUT', data);
    if (type === 'comment') await api(`/posts/${postId}/comments`, 'POST', data);
    show('post');
  } catch (err) { $('#msg').textContent = err.message; }
});
show();
