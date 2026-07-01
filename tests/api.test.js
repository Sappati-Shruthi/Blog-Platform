const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

const projectRoot = path.join(__dirname, '..');
const dbPath = path.join(projectRoot, 'data', 'test-blog.db');

function waitForServer(url, timeoutMs = 10000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      fetch(url)
        .then(() => resolve())
        .catch(() => {
          if (Date.now() - startedAt > timeoutMs) {
            reject(new Error(`Server did not become ready at ${url}`));
            return;
          }
          setTimeout(tryOnce, 200);
        });
    };
    tryOnce();
  });
}

test('register, login, create post, and add comment flow', async () => {
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
  }

  const child = spawn(process.execPath, ['server/server.js'], {
    cwd: projectRoot,
    env: { ...process.env, PORT: '3101', DATABASE_PATH: dbPath },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let output = '';
  child.stdout.on('data', (chunk) => {
    output += chunk.toString();
  });
  child.stderr.on('data', (chunk) => {
    output += chunk.toString();
  });

  try {
    await waitForServer('http://127.0.0.1:3101/api/health');

    const registerRes = await fetch('http://127.0.0.1:3101/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'demo', email: 'demo@example.com', password: 'password123' })
    });
    assert.equal(registerRes.status, 201);

    const loginRes = await fetch('http://127.0.0.1:3101/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'demo', password: 'password123' })
    });
    assert.equal(loginRes.status, 200);
    const loginBody = await loginRes.json();
    assert.ok(loginBody.token);

    const postRes = await fetch('http://127.0.0.1:3101/api/posts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginBody.token}`
      },
      body: JSON.stringify({ title: 'Hello world', content: 'This is my first post' })
    });
    assert.equal(postRes.status, 201);
    const postBody = await postRes.json();
    assert.equal(postBody.title, 'Hello world');

    const commentRes = await fetch(`http://127.0.0.1:3101/api/posts/${postBody.id}/comments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${loginBody.token}`
      },
      body: JSON.stringify({ content: 'Nice post!' })
    });
    assert.equal(commentRes.status, 201);
    const commentBody = await commentRes.json();
    assert.equal(commentBody.content, 'Nice post!');
  } finally {
    child.kill('SIGTERM');
    await new Promise((resolve) => child.once('exit', resolve));
  }
});
