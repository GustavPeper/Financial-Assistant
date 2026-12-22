# Optional private hosting

The local demo needs no cloud accounts. The target is personal, non-commercial use on [Vercel Hobby](https://vercel.com/docs/plans/hobby) and [Supabase Free](https://supabase.com/pricing). Check current quotas and access controls before connecting. Model APIs and third-party design services have separate billing.

1. Complete local checks. Review the dependency lockfile and commit it with the source. Never commit credentials or local MCP paths.
2. In an isolated Supabase project follow the [Prisma connection guide](https://supabase.com/docs/guides/database/prisma). Use a migration role and a separate read-only runtime role. The migration enables RLS with no public policies. Grant only the runtime role schema usage, SELECT on the two demo tables and matching SELECT policies. Keep anonymous and authenticated Data API clients denied. Test both outcomes.
3. For an authorized migration set `DIRECT_URL` in a trusted migration shell to the TLS session pooler on port 5432 or the reachable direct endpoint. Check the target project and run `npm run db:deploy`. Never use the transaction pooler for migrations. The local seed is intentionally local-only. A new hosted database will be empty until a separate reviewed synthetic import.
4. If deploying later, import the repository with [Vercel's Next.js preset](https://vercel.com/docs/frameworks/full-stack/nextjs). Use Node 24 and `npm run build` so Prisma Client is generated. Configure server-only `DATABASE_URL` for the runtime role using the transaction pooler on 6543 with the current Prisma-compatible pooler settings. Use separate preview and production databases. Keep migration credentials out of the web runtime.
5. The app has no authentication. Restrict access before exposing a deployment. Verify access controls, profile isolation, database connection limits and secret redaction. Never run migrations or seeding as part of a preview build.

Leaving DATABASE_URL unset uses the bundled fixtures. A configured but unreachable database must fail visibly. No external model requests or bank connections are required.
