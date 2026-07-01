const fs = require('node:fs');
const path = require('node:path');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'blog.json');
const defaultState = {
  users: [],
  posts: [],
  comments: [],
  counters: {
    users: 0,
    posts: 0,
    comments: 0
  }
};

let state;

function loadState() {
  if (state) {
    return state;
  }

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  if (!fs.existsSync(dbPath)) {
    state = JSON.parse(JSON.stringify(defaultState));
    saveState();
    return state;
  }

  const raw = fs.readFileSync(dbPath, 'utf8');
  state = JSON.parse(raw);
  state.users = state.users || [];
  state.posts = state.posts || [];
  state.comments = state.comments || [];
  state.counters = state.counters || defaultState.counters;
  return state;
}

function saveState() {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.writeFileSync(dbPath, JSON.stringify(state, null, 2));
}

function initializeDatabase() {
  return loadState();
}

function nextId(type) {
  const current = state.counters[type] || 0;
  state.counters[type] = current + 1;
  saveState();
  return state.counters[type];
}

function createUser({ username, email, passwordHash }) {
  const user = {
    id: nextId('users'),
    username,
    email,
    password_hash: passwordHash,
    created_at: new Date().toISOString()
  };
  state.users.push(user);
  saveState();
  return user;
}

function getUserByUsername(username) {
  return state.users.find((user) => user.username === username);
}

function getUserById(id) {
  return state.users.find((user) => user.id === Number(id));
}

function createPost({ userId, title, content }) {
  const post = {
    id: nextId('posts'),
    user_id: userId,
    title,
    content,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  state.posts.push(post);
  saveState();
  return post;
}

function listPosts() {
  return [...state.posts].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

function getPostById(id) {
  return state.posts.find((post) => post.id === Number(id));
}

function updatePost(id, { title, content }) {
  const post = getPostById(id);
  if (!post) {
    return null;
  }
  post.title = title || post.title;
  post.content = content || post.content;
  post.updated_at = new Date().toISOString();
  saveState();
  return post;
}

function deletePost(id) {
  const numericId = Number(id);
  state.posts = state.posts.filter((post) => post.id !== numericId);
  state.comments = state.comments.filter((comment) => comment.post_id !== numericId);
  saveState();
}

function listComments(postId) {
  return state.comments
    .filter((comment) => comment.post_id === Number(postId))
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
}

function createComment({ postId, userId, content }) {
  const comment = {
    id: nextId('comments'),
    post_id: Number(postId),
    user_id: userId,
    content,
    created_at: new Date().toISOString()
  };
  state.comments.push(comment);
  saveState();
  return comment;
}

initializeDatabase();

module.exports = {
  createUser,
  getUserByUsername,
  getUserById,
  createPost,
  listPosts,
  getPostById,
  updatePost,
  deletePost,
  listComments,
  createComment,
  initializeDatabase
};
