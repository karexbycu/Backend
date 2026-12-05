# Backend setup

The API uses Express, Prisma, and PostgreSQL. Use Node.js 20+ and npm. For a local isolated development database:

1. Copy `.env.dev.example` to `.env.dev`. Replace the local database password and `JWT_SECRET` with local values; configure LINE channel credentials only when needed. Do not commit `.env.dev`.
2. Start PostgreSQL with `docker compose -f docker-compose.dev.yml up -d postgres`.
3. Run `npm install`, then `npm run db:generate`, `npm run db:migrate:dev`, and `npm run db:seed`.
4. Start the API with `npm run dev`. The example listens on `http://localhost:4100`.
5. Set `WEB_ORIGIN` to the frontend origin so CORS allows the frontend. The frontend repository is https://github.com/karexbycu/Frontend.

The frontend uses the API through `/api/*`; its development proxy target is selected with `API_PORT`. Configure the LINE Messaging API webhook as `https://<public-api-host>/api/v1/webhooks/line` when exposing the API directly. Keep access tokens, channel secrets, database credentials, and JWT secrets out of source control and logs.

To stop only the development database, run `docker compose -f docker-compose.dev.yml down`. The named volume persists; add `-v` only when intentionally deleting local development data.
