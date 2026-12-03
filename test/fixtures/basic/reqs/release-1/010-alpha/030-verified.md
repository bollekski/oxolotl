---
type: story
built: 2222222
verified: 2222222 verifier-agent
---
# Verified story

```markdown
- [ ] a checkbox inside a fence is no criterion
```

~~~markdown
```
- [ ] nor inside a tilde fence that holds a backtick line
~~~

## Acceptance criteria
- [x] Token expires
  - evidence: `auth/token_test.go` TestExpiredToken
- [X] Audit entry
  - n/a: audit log dropped
