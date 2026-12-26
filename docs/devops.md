# DevOps Route

Repository: own regular public `the-ai-guy-2k/taig_now`, created by Tee Dec 25, 2026. Feature branch and pull request into `main`; no direct-to-main MVP merge, no secrets or private operator data in Git.

Route:
1. Work on short-lived feature branches.
2. Open a pull request with intent, scope, out-of-scope, security effect, test evidence, and rollback.
3. CI runs tests on pull requests and pushes.
4. Deploy to staging and verify health, approval flow, role guards, and audit.
5. Merge to protected main only after review and green CI.
6. Automated deploy from main is the direction. Manual pull-and-rebuild is emergency recovery only, documented after use.
7. Record commit, pull request, CI result, staging result, deploy time, health check, and rollback point.

Local commands:

```bash
npm test
npm start
```

Default local port: 4177.
