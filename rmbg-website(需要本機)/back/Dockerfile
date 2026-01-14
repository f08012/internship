FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
EXPOSE 8000
# --- IGNORE ---
# This is a Dockerfile for the backend service using FastAPI.
# It sets up a Python 3.9 environment, installs dependencies from requirements.txt,
# copies the application code, and runs the app with Uvicorn on port 8000
