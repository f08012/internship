from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
import requests
import os
import traceback
from io import BytesIO

app = FastAPI()

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

HF_API_TOKEN = os.getenv("HF_API_TOKEN")

if not HF_API_TOKEN or HF_API_TOKEN == "your_huggingface_token_here":
    print("WARNING: HF_API_TOKEN is not set or is default value")
else:
    print(f"HF_API_TOKEN configured: {HF_API_TOKEN[:20]}...")

# Hugging Face API endpoint for RMBG model
API_URL = "https://router.huggingface.co/hf-inference/models/briaai/RMBG-1.4"


@app.get("/")
async def root():
    token_status = "✅ Set" if HF_API_TOKEN and HF_API_TOKEN != "your_huggingface_token_here" else "❌ Not Set or Invalid"
    return {
        "status": "running",
        "api": "RMBG-1.4",
        "hf_token_status": token_status
    }


@app.post("/remove-bg")
async def remove_bg(file: UploadFile = File(...)):
    try:
        if not HF_API_TOKEN or HF_API_TOKEN == "your_huggingface_token_here":
            raise HTTPException(
                status_code=500,
                detail="HF_API_TOKEN is not configured. Please set a valid Hugging Face API token in docker-compose.yml"
            )
        
        image_bytes = await file.read()
        
        print(f"[INFO] Processing image: {file.filename} ({len(image_bytes)} bytes)")
        
        headers = {
            "Authorization": f"Bearer {HF_API_TOKEN}",
            "Content-Type": "application/octet-stream"
        }
        
        print(f"[DEBUG] Calling API: {API_URL}")
        
        response = requests.post(
            API_URL,
            headers=headers,
            data=image_bytes,
            timeout=120
        )
        
        print(f"[DEBUG] Response status: {response.status_code}")
        
        if response.status_code == 401:
            print("❌ 401 Unauthorized - Invalid or expired HF API Token")
            raise HTTPException(
                status_code=500,
                detail="Invalid or expired Hugging Face API token."
            )
        
        if response.status_code == 404:
            print(f"❌ 404 Not Found")
            raise HTTPException(
                status_code=500,
                detail="Model endpoint not found."
            )
        
        if response.status_code == 410:
            print("❌ 410 Gone - API endpoint deprecated")
            raise HTTPException(
                status_code=500,
                detail="Hugging Face API endpoint has been deprecated."
            )
        
        if response.status_code != 200:
            error_text = response.text[:200] if response.text else "Unknown"
            print(f"[ERROR] API returned {response.status_code}: {error_text}")
            raise HTTPException(
                status_code=500,
                detail=f"Hugging Face API error: {response.status_code}"
            )
        
        print(f"[SUCCESS] Image processed, returning {len(response.content)} bytes")
        
        return Response(
            content=response.content,
            media_type="image/png"
        )

    except HTTPException:
        raise
    except Exception as e:
        print("=== REMOVE BG ERROR ===")
        print(str(e))
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail=f"Error: {str(e)}"
        )
