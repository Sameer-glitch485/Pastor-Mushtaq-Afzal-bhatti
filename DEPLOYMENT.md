# JUGNOO A RAY OF HOPE — Setup & Google Cloud Run Deployment Guide

## Architecture Note
Because this live preview environment runs a Node.js web server on port 3000 (rather than Python/Django), this working application is built with **Express + TypeScript + React + SQLite (`better-sqlite3`)** with server-injected per-route SEO metadata, real separate URLs, confined local photo uploads, and a private single-admin portal at `/admin/`.

- All 12 public pages, detail pages, `/health`, `/sitemap.xml`, and `/robots.txt` return HTTP 200 on direct visit and browser refresh.
- No passwords, API keys, or secrets are hard-coded in source files.
- Public registration is disabled.

## Local Development
1. Copy `.env.example` to `.env` (leave optional values blank for local testing).
2. Install dependencies: `npm install`
3. Start the full-stack server on port 3000: `npm run dev`
4. Open `http://localhost:3000/` for the public website.
5. Open `http://localhost:3000/admin/` to complete the one-time **First-Time Admin Setup** (suggested username: `pastor.mushtaq.bhatti`, strong password minimum 10 characters with uppercase, lowercase, and a number).

## Important: Persistent Storage on Google Cloud Run
Google Cloud Run containers have an **ephemeral** local filesystem. Files written inside the container (`data/jugnoo_ministry.db` and `uploads/`) are lost when a container restarts or scales.

Before using this site in production on Google Cloud Run:
1. **Persistent Database:** Connect a hosted persistent database (such as PostgreSQL on Cloud SQL, or Cloud Firestore) rather than ephemeral container SQLite.
2. **Persistent Media Storage:** Mount or integrate **Google Cloud Storage** for uploaded ministry photos and (if desired) direct video uploads. Until `PERSISTENT_MEDIA_STORAGE=true` is backed by real object storage, direct video uploads remain disabled and YouTube URL embedding (`youtube-nocookie.com`) should be used.
3. **Secrets Management:** Store `ADMIN_USERNAME`, `ADMIN_PASSWORD` (optional override), and optional `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` in **Google Cloud Secret Manager**—never in source code.

## Deploying to Google Cloud Run
1. Authenticate with your Google Cloud project (`gcloud auth login` and `gcloud config set project YOUR_PROJECT_ID`).
2. Build and deploy using the included `Dockerfile`:
   ```bash
   gcloud run deploy jugnoo-a-ray-of-hope \
     --source . \
     --region YOUR_REGION \
     --allow-unauthenticated
   ```
3. Configure environment variables (`APP_URL` set to your Cloud Run HTTPS URL) and Secret Manager bindings in the Cloud Run service settings.
4. Cloud Run provides automatic managed HTTPS certificates on its `.run.app` URL.
5. Confirm health at `https://YOUR_SERVICE_URL/health`.

## Connecting a Custom Domain (When Purchased)
No custom domain has been purchased or claimed by this setup. After you purchase a domain from a registrar:
1. Open **Google Cloud Console → Cloud Run → Domain Mappings** (or Cloud Load Balancing).
2. Verify ownership of your domain in Google Cloud when prompted.
3. Google Cloud will display the exact DNS records required for your domain.
4. Enter **only the exact DNS records shown by Google Cloud** into your domain registrar's DNS panel.
5. Wait for DNS propagation and Google-managed TLS/HTTPS certificate provisioning.
6. Update `APP_URL` to your `https://` custom domain so canonical URLs and `/sitemap.xml` reflect it.
