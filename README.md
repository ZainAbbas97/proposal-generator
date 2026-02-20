# Internal Proposal Generator Frontend

Frontend for internal proposal generation with Vercel-style `/api/*` proxy routes and n8n webhook orchestration.

## Implemented pages
- `/proposals/recent`
- `/proposals/quick`
- `/proposals/advanced`
- `/proposals/[proposalId]/versions/[version]`
- `/settings`

## Implemented API routes
- `POST /api/proposals/generate`
- `POST /api/proposals/regenerate-section`
- `GET /api/proposals/recent?limit=20`
- `GET /api/proposals/{proposalId}/versions/{version}`
- `GET /api/proposals/{proposalId}/versions/{version}/pdf`
- `PATCH /api/proposals/{proposalId}/versions/{version}/status`
- `GET /api/settings`
- `PUT /api/settings`
- `POST /api/settings/test-connection`

## Run locally
```bash
npm install
cp .env.example .env.local
npm run dev
```

If port 3000 is busy:
```bash
npm run dev -- -p 3001
```

## Notes
- Files are transient in request flow and never persisted by frontend.
- Generate endpoint accepts multipart files under any field name (`files`, `files0`, `files1`, etc.).
- Supported attachment MIME types: `image/png`, `text/plain`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `application/pdf`.
- Shared secret is stored in session memory only (not localStorage).
- Recent page is capped at 20 items in-app.
- If helper webhook URLs are not configured, some read/status endpoints gracefully degrade.
