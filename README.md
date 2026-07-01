# Blog Platform

A simple full-stack blogging platform where users can register, log in, create blog posts, edit or delete their posts, and add comments to posts.

## Features

- User registration and login
- Authentication with JWT
- Create, edit, and delete blog posts
- Comment on posts
- RESTful APIs with persistent storage

## Tech Stack

- Node.js
- Express.js
- JSON Web Token (JWT)
- bcryptjs
- HTML/CSS/JavaScript

## Project Structure

- `server/` - Backend API and data handling
- `public/` - Frontend UI
- `tests/` - API test cases

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

## Run the Application

Start the server:

```bash
npm start
```

Then open:

```text
http://127.0.0.1:3001/
```

## Run Tests

```bash
npm test
```

## Notes

- The app stores data locally in the `data/` folder.
- If port `3000` is busy, use a different port by setting `PORT`.
