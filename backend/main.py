from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="LYRIC SYNC LAB API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

@app.get("/health")
def health():
    return {"status": "ok", "alignment_model": "not_configured"}

@app.post("/align")
async def align(audio: UploadFile = File(...), lrc: str = Form(...)):
    # Deliberately not returning fake timestamps: connect a validated singing-alignment model here.
    raise HTTPException(status_code=501, detail="Alignment model is not configured yet.")
