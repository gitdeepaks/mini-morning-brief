# Express over NestJS

The assignment prefers NestJS and accepts Express. We chose Express because it is small and easy to explain and change, and because an API with a handful of routes gains little from modules and dependency injection.

## Consequences

- We give up the shared structure that keeps a larger team consistent. If the API or the team grows, moving to NestJS is the expected next step.
- The business rules don't depend on the framework. A move would change the routes, error handling, startup code, wiring of the database queries and API test setup. The brief engine, import rules, database schema, shared contracts and web app would stay the same.
