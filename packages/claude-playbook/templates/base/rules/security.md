---
paths:
  - 'src/app/_shared/api/**'
  - 'src/packages/core/integrations/**'
  - 'src/**/*.ts'
---

# Security

## Credentials & Tokens

- Never hardcode tokens, passwords, or API keys in source code
- Read from environment: `import.meta.env.VITE_*`
- Store tokens in `localStorage`, never store sensitive data there
- Send JWT as `Authorization: Bearer <token>` header

## Input Validation

- Validate all user input with Zod schemas
- Validate API responses at trust boundaries (do not assume shape)
- File uploads: check MIME type + file extension + max size

## XSS Prevention

- Never use `dangerouslySetInnerHTML`
- React JSX auto-escapes — this is sufficient for text content
- External links must have `rel="noopener noreferrer"`

## API Calls

- All HTTP calls through the axios-based `ClientService`, never raw `fetch`
- On 401: refresh token, then retry
- Never expose backend stack traces or internal error details to the user

## Logging

- Never `console.log` objects that may contain tokens or sensitive fields
- Production builds strip `console.*` via Vite config

## Code Review Checklist

- [ ] No `dangerouslySetInnerHTML`
- [ ] No hardcoded secrets
- [ ] `import.meta.env.*` used correctly
- [ ] File upload validation present
- [ ] API errors do not leak internals to the UI
- [ ] `rel="noopener noreferrer"` on all external links
