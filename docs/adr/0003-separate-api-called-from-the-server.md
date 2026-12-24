# A separate API, called only from the Next.js server

Next.js could query Postgres itself, but the assignment asks for an API, and a separate one keeps the rules in one tested place that another client could use. The browser talks only to Next.js, which calls the API from the server. That avoids CORS setup, sends pages with their data already in them, and keeps the API address in one setting.

## Consequences

- This is for simplicity, not security. The API is public and has no login, so anyone can call it directly and change the shared watchlist. The fix is login, with a watchlist per user.
- It costs one more network call per page and one more deployment.
