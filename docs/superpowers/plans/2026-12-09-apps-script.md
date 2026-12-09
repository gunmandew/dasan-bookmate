# Personal Gmail Apps Script implementation plan

Goal: preserve current 3D UI and local demo while adding an Apps Script remote mode with password accounts, Sheets records, private Drive photos, operator settings/reports.
Architecture: typed RPC bridge selected only in Apps Script HTML shell; adapters preserve existing component contracts and local fallback. Server enforces roles and ownership independently of all browser fields. Existing HTTPS build assets remain static; deployable Apps Script shell is generated from dist.

- [x] Server authentication, lock/atomic record persistence, record/photo/report RPC and adversarial unit tests.
- [x] Remote client adapter, password entry/profile, private photo lazy loading, queued versioned saves and reload-based shared refresh.
- [x] Report contents: no operations/completion table, notices then weekly reading/comments and missions/comments, selected book memo appendix.
- [x] Generate Apps Script deployment files and account-private setup guide; do not commit passwords/email.
- [x] Test local mode, mocked remote multi-user mode, uploads/auth/reports, both builds, review.
- [ ] Connect the user's Google account and deploy only once the concrete build is ready; report actual cloud verification separately.
