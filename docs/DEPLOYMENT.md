# Deployment Guide

## Local

Start the API with `uvicorn main:app --reload --port 8000` from `backend/`, then start the website with `npm run dev` from the project root.

## Hosted options

- Render or Railway: deploy the `backend` folder as a Python service and configure environment variables.
- Vercel: deploy the `website` folder after setting `VITE_API_BASE` to the deployed API URL.
- MySQL: apply `database/schema.sql` before switching from the in-memory demo storage.

Do not deploy real data without access controls, encryption, logging, review and legal authorization.
