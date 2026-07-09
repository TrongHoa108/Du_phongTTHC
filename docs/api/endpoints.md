# API Endpoints

Base URL: `/api/v1`

## Auth — `/auth`
- POST `/register` — Register user
- POST `/login` — Login
- POST `/refresh` — Refresh token
- POST `/logout` — Logout
- GET `/me` — Current user

## Users — `/users`
- GET `/` — List users (Admin)
- GET `/:id` — Get user
- POST `/` — Create user
- PUT `/:id` — Update user

## Forms — `/forms`
- GET `/` — List form templates
- GET `/:id` — Get form template
- POST `/` — Create form (Admin)
- GET `/submissions` — List submissions
- POST `/submissions` — Create submission
- POST `/submissions/:id/submit` — Submit form

## Workflows — `/workflows`
- GET `/pending` — Pending tasks
- POST `/:submissionId/approve` — Approve step
- POST `/:submissionId/reject` — Reject
- POST `/:submissionId/return` — Return to student

## Signatures — `/signatures`
- POST `/:submissionId/sign` — Sign document
- POST `/:id/verify` — Verify signature

## Notifications — `/notifications`
- GET `/` — List notifications
- PATCH `/:id/read` — Mark as read

## Dashboard — `/dashboard`
- GET `/stats` — Dashboard KPIs

## Reports — `/reports`
- GET `/submissions` — Submission statistics
- GET `/export` — Export report

## Audit Logs — `/audit-logs`
- GET `/` — List audit logs (Admin)
