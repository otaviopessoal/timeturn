<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Rules

- Keep the app fully usable with no backend (free/local mode): every feature must work from browser storage, and nothing may contact the server unless the user asked for it. Why: the workspace is on the Free plan and the user wants the site to cost nothing.
- Never add always-on server work (cron, per-minute checks, polling endpoints) that keeps the database awake. Why: an awake compute instance bills every hour and already drained the workspace's Cloud credits once.
