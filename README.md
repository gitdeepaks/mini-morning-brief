# Mini Morning Brief

A fact-only daily summary of the stocks you follow. What it does and why is in [DESIGN.md](DESIGN.md).

## Docker

`docker compose up` starts everything: the database, the sample prices, the API on <http://localhost:4000> and the web app on <http://localhost:3000>.

- **For development,** start only the database: `docker compose up -d --wait postgres`, then `npm run dev`.
- **Every full start imports the sample file again,** so it restores the sample's values for any stock and date it contains.
