"""Vercel entry point for the API service."""
import os

from fastapi import FastAPI

os.environ.setdefault("UPLOAD_DIR", "/tmp/autocheck-uploads")
os.environ.setdefault("PHOTO_STORAGE", "database")

from app.main import app as inspection_api

app = FastAPI()
app.mount("/api", inspection_api)
