# Trip Tales

Use the current checkout. Each cloud task is isolated. Create a worktree only on explicit request.
Keep routes thin. Place feature logic, validation and unit tests together in apps/web/src/features and import through each feature's public index from routes.
Keep browser-safe UI separate from server clients. Verify users server-side at each protected operation. Use the Supabase user ID for ownership.
Keep hosted credentials out of the repo, logs and CI. Update both OTP templates together.
Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. Run pnpm e2e against local Supabase for auth changes.
