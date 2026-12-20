# LYRIC SYNC LAB

Standalone Vite/React frontend for experimenting with song lyric alignment. Deploy this directory as its own Vercel project by setting the Root Directory to `sync-lab`.

## Local frontend
```bash
cd sync-lab
npm install
npm run dev
```

## Backend scaffold
A separate FastAPI service lives in `backend/`. It intentionally returns HTTP 501 until a singing-aware alignment model is integrated and tested. Do not treat placeholder responses as aligned lyrics.

```bash
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
```
