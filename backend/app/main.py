import os
from pathlib import Path
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from fastapi.responses import FileResponse, Response
from .database import Base, engine, get_db
from . import models, schemas, security

Base.metadata.create_all(bind=engine)
app = FastAPI(title="AutoCheck AI API", version="0.1.0", description="Used-car inspection and evidence management API")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","), allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads")); UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

@app.get("/health")
def health(): return {"status": "ok", "service": "autocheck-ai-api", "demo_mode": providers.DEMO_MODE}

@app.post("/auth/register", response_model=schemas.Token)
def register(data: schemas.UserCreate, db: Session = Depends(get_db)):
    if db.query(models.User).filter_by(email=data.email.lower()).first(): raise HTTPException(409, "Email already registered")
    user = models.User(email=data.email.lower(), password_hash=security.hash_password(data.password)); db.add(user); db.commit(); db.refresh(user)
    return {"access_token": security.create_token(user.id)}

@app.post("/auth/login", response_model=schemas.Token)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter_by(email=form.username.lower()).first()
    if not user or not security.verify_password(form.password, user.password_hash): raise HTTPException(401, "Incorrect email or password")
    return {"access_token": security.create_token(user.id)}

@app.get("/vehicles", response_model=list[schemas.VehicleOut])
def list_vehicles(user=Depends(security.current_user), db: Session = Depends(get_db)):
    return db.query(models.Vehicle).filter_by(owner_id=user.id).order_by(models.Vehicle.created_at.desc()).all()

def owned_vehicle(vehicle_id: int, user, db):
    v = db.query(models.Vehicle).filter_by(id=vehicle_id, owner_id=user.id).first()
    if not v: raise HTTPException(404, "Vehicle not found")
    return v

@app.delete("/vehicles/{vehicle_id}")
def delete_vehicle(vehicle_id: int, user=Depends(security.current_user), db: Session = Depends(get_db)):
    v = owned_vehicle(vehicle_id, user, db)
    stored_files = [UPLOAD_DIR / Path(p.filename).name for p in v.photos]
    stored_files.extend(UPLOAD_DIR / f"report-{v.id}-{i.id}.pdf" for i in v.inspections)
    db.delete(v)
    db.commit()
    for path in stored_files:
        try:
            path.unlink(missing_ok=True)
        except OSError:
            pass  # The database record has already been removed.
    return {"deleted": True}

@app.get("/vehicles/{vehicle_id}")
def vehicle_detail(vehicle_id: int, user=Depends(security.current_user), db: Session = Depends(get_db)):
    v = owned_vehicle(vehicle_id, user, db)
    return {"id": v.id, "registration_number": v.registration_number, "manufacturer": v.manufacturer, "model": v.model, "variant": v.variant, "year": v.year, "fuel_type": v.fuel_type, "transmission": v.transmission, "odometer_km": v.odometer_km, "asking_price": v.asking_price, "previous_owners": v.previous_owners, "city": v.city, "state": v.state, "photos": [{"id": p.id, "category": p.category, "filename": p.filename} for p in v.photos]}

@app.get("/vehicles/{vehicle_id}/photos/{photo_id}")
def get_vehicle_photo(vehicle_id: int, photo_id: int, user=Depends(security.current_user), db: Session = Depends(get_db)):
    v = owned_vehicle(vehicle_id, user, db)
    photo = db.query(models.VehiclePhoto).filter_by(id=photo_id, vehicle_id=v.id).first()
    if not photo:
        raise HTTPException(404, "Photo not found")
    if photo.content is not None:
        return Response(content=photo.content.data, media_type=photo.content_type)
    path = UPLOAD_DIR / Path(photo.filename).name
    if not path.is_file():
        raise HTTPException(404, "Photo file not found")
    return FileResponse(path, media_type=photo.content_type)
