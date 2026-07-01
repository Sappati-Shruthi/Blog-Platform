const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('node:path');
const {
  createUser,
  getUserByUsername,
  getUserById,
  createPost,
  listPosts,
  getPostById,
  updatePost,
  deletePost,
  listComments,
  createComment
} = require('./db');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Authentication token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
}

function serializePost(post, user) {
  return {
    id: post.id,
    title: post.title,
    content: post.content,
    created_at: post.created_at,
    updated_at: post.updated_at,
    user_id: post.user_id,
    username: user ? user.username : null
  };
}

function serializeComment(comment, user) {
  return {
    id: comment.id,
    content: comment.content,
    created_at: comment.created_at,
    user_id: comment.user_id,
    username: user ? user.username : null
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/register', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  if (getUserByUsername(username)) {
    return res.status(409).json({ error: 'Username or email already exists' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const user = createUser({ username, email, passwordHash });
    res.status(201).json({ id: user.id, username: user.username, email: user.email });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const user = getUserByUsername(username);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const passwordMatch = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatch) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '1h' });
  res.json({ token, user: { id: user.id, username: user.username, email: user.email } });
});

app.get('/api/posts', (_req, res) => {
  const posts = listPosts().map((post) => serializePost(post, getUserById(post.user_id)));
  res.json(posts);
});

app.post('/api/posts', authenticateToken, (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required' });
  }

  const post = createPost({ userId: req.user.id, title, content });
  res.status(201).json(serializePost(post, getUserById(req.user.id)));
});

app.put('/api/posts/:id', authenticateToken, (req, res) => {
  const { title, content } = req.body;
  const post = getPostById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.user_id !== req.user.id) return res.status(403).json({ error: 'You can only edit your own posts' });

  const updated = updatePost(req.params.id, { title, content });
  res.json(serializePost(updated, getUserById(req.user.id)));
});

app.delete('/api/posts/:id', authenticateToken, (req, res) => {
  const post = getPostById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.user_id !== req.user.id) return res.status(403).json({ error: 'You can only delete your own posts' });

  deletePost(req.params.id);
  res.json({ success: true });
});

app.get('/api/posts/:id/comments', (req, res) => {
  const comments = listComments(req.params.id).map((comment) => serializeComment(comment, getUserById(comment.user_id)));
  res.json(comments);
});

app.post('/api/posts/:id/comments', authenticateToken, (req, res) => {
  const { content } = req.body;
  if (!content) {
    return res.status(400).json({ error: 'Comment content is required' });
  }

  const post = getPostById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const comment = createComment({ postId: req.params.id, userId: req.user.id, content });
  res.status(201).json(serializeComment(comment, getUserById(req.user.id)));
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

const server = app.listen(PORT, () => {
  console.log(`Blog platform listening on port ${PORT}`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Please stop the existing process or set PORT to another value.`);
    process.exit(1);
  }
  throw error;
});
