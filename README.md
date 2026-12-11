# Margin Notes: full-stack blog

Node.js, Express 5, PostgreSQL, JWT authentication, plain HTML/CSS/JS frontend.

## Run
Needs Node 20.6+ and either Docker or a local PostgreSQL.

    docker compose up -d      # or create your own database
    cp .env.example .env      # set JWT_SECRET
    npm install
    npm run setup
    npm start                 # http://localhost:3000

If port 5432 is already in use (for example by another project's database), change it in
docker-compose.yml and .env.

## API
| Method | Path | Access |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Public |
| GET | /api/posts, /api/posts/:id (with comments) | Public |
| POST | /api/posts | Logged in |
| PUT, DELETE | /api/posts/:id | Post author |
| POST | /api/posts/:id/comments | Logged in |
| DELETE | /api/posts/:id/comments/:commentId | Comment or post author |

Send `Authorization: Bearer <token>` on protected routes.
