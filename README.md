# LINE OA Registration Backend

Standalone Express API and Prisma/PostgreSQL service for the LINE OA registration application. The Next.js frontend is maintained separately at https://github.com/karexbycu/Frontend.

## Requirements

Node.js 20+, npm, and Docker Compose (for local PostgreSQL).

## Local development

```sh
cp .env.dev.example .env.dev
# Edit .env.dev and replace the development password and JWT secret.
docker compose -f docker-compose.dev.yml up -d postgres
npm install
npm run db:generate
npm run db:migrate:dev
npm run db:seed
npm run dev
```

The API listens on `API_PORT` (4100 in `.env.dev.example`). Set `WEB_ORIGIN` to the frontend origin. Never commit real credentials, tokens, or database URLs. `.env.example` documents the regular local environment; `.env.dev` is dedicated to the isolated development database.

For test-account safety checks and fixtures, see [data testing](docs/DATA_TEST.md). For LINE channel, webhook, and database setup details, see [backend setup](docs/SETUP.md).

ER Diagram V3 resources and their authenticated REST endpoints are documented in [ER API](docs/ER_API.md).

## Scripts

- `npm run build` / `npm start`: compile and run the API.
- `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`: Prisma setup.
- `npm run test:domain-api`: verify authentication across ER routes and category CRUD against the configured dev API/database.
- `npm run db:test-users[:verify|:delete]`: manage the dedicated development fixtures; read the safety guide first.
- `npm run dev:switch-role -- <LINE_USER_ID> CUSTOMER|PROVIDER`: change a test account's primary role after configuring the dev database.
