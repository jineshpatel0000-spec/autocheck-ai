import os, uuid, mimetypes
from pathlib import Path
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from fastapi.responses import FileResponse, Response
from .database import Base, engine, get_db
from . import models, schemas, security, providers, assessment

Base.metadata.create_all(bind=engine)
app = FastAPI(title="AutoCheck AI API", version="0.1.0", description="Used-car inspection and evidence management API")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","), allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads")); UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
ALLOWED = {"image/jpeg", "image/png", "image/webp"}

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

@app.post("/vehicles", response_model=schemas.VehicleOut)
def create_vehicle(data: schemas.VehicleCreate, user=Depends(security.current_user), db: Session = Depends(get_db)):
    v = models.Vehicle(**data.model_dump(), owner_id=user.id, registration_number=data.registration_number.upper().replace(" ", "")); db.add(v); db.commit(); db.refresh(v); return v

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

@app.post("/vehicles/{vehicle_id}/photos")
async def upload_photos(vehicle_id: int, files: list[UploadFile] = File(...), user=Depends(security.current_user), db: Session = Depends(get_db)):
    v = owned_vehicle(vehicle_id, user, db)
    if len(files) > 20: raise HTTPException(400, "Maximum 20 images per upload request")
    saved=[]
    for f in files:
        if f.content_type not in ALLOWED: raise HTTPException(415, f"Unsupported image type: {f.content_type}")
        content = await f.read()
        if len(content) > 12*1024*1024: raise HTTPException(413, "Each image must be 12 MB or smaller")
        ext = mimetypes.guess_extension(f.content_type) or ".img"; name = f"{uuid.uuid4().hex}{ext}"
        photo = models.VehiclePhoto(vehicle_id=v.id, filename=name, content_type=f.content_type)
        if os.getenv("PHOTO_STORAGE") == "database":
            photo.content = models.VehiclePhotoContent(data=content)
        else:
            (UPLOAD_DIR/name).write_bytes(content)
        db.add(photo); saved.append(name)
    db.commit(); return {"uploaded": len(saved), "filenames": saved, "status": "stored_not_yet_ai_assessed"}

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

@app.post("/vehicles/{vehicle_id}/inspect")
def inspect_vehicle(vehicle_id: int, payload: dict = {}, user=Depends(security.current_user), db: Session = Depends(get_db)):
    v=owned_vehicle(vehicle_id,user,db)
    category_scores = payload.get("category_scores", {})
    mechanical = payload.get("mechanical", {})
    score_data=assessment.calculate_score(category_scores)
    costs=assessment.estimate_costs(v.year,v.odometer_km,v.fuel_type,v.city)
    rec, reason=assessment.recommendation(score_data["score"], mechanical)
    photo_paths=[]
    for photo in v.photos:
        path = UPLOAD_DIR / photo.filename
        if photo.content:
            path.write_bytes(photo.content.data)
        photo_paths.append(str(path))
    visual=providers.visual_assessment(photo_paths); ocr=providers.odometer_ocr(photo_paths)
    history=providers.vehicle_history(v.registration_number)
    findings={"visual_assessment":visual,"odometer_ocr":ocr,"vehicle_history":history,"recommendation_reason":reason,
              "safety_critical":bool(mechanical.get("safety_critical",False)),"data_provenance":"User inputs and demo/unavailable provider responses"}
    report=models.Inspection(vehicle_id=v.id,score=score_data["score"],confidence=score_data["confidence"],completeness=score_data["completeness"],recommendation=rec,findings=findings,mechanical=mechanical,cost_estimates=costs)
    db.add(report); db.commit(); db.refresh(report)
    return {"inspection_id":report.id,"score":report.score,"confidence":report.confidence,"completeness":report.completeness,"recommendation":rec,"findings":findings,"cost_estimates":costs}

@app.get("/vehicles/{vehicle_id}/report.pdf")
def report_pdf(vehicle_id: int, user=Depends(security.current_user), db: Session = Depends(get_db)):
    v=owned_vehicle(vehicle_id,user,db); r=db.query(models.Inspection).filter_by(vehicle_id=v.id).order_by(models.Inspection.created_at.desc()).first()
    if not r: raise HTTPException(404,"Run an inspection before generating a report")
    path=UPLOAD_DIR/f"report-{v.id}-{r.id}.pdf"; c=canvas.Canvas(str(path),pagesize=A4); width,height=A4; y=height-50
    def line(txt, size=10):
        nonlocal y
        if y < 55: c.showPage(); y=height-50
        c.setFont("Helvetica",size); c.drawString(45,y,str(txt)[:115]); y-=18
    c.setTitle("AutoCheck AI Vehicle Inspection Report")
    line("AUTOCHECK AI | VEHICLE INSPECTION REPORT",16); y-=8
    line(f"Vehicle: {v.year} {v.manufacturer} {v.model} {v.variant or ''}",12)
    line(f"Registration: {v.registration_number} | Odometer: {v.odometer_km:,} km")
    line(f"Asking price: INR {v.asking_price:,.0f} | Location: {v.city}, {v.state}")
    y-=8; line(f"Health score: {r.score if r.score is not None else 'Not available'} / 100")
    line(f"Data completeness: {r.completeness}% | Confidence indicator: {r.confidence}%")
    line(f"Recommendation: {r.recommendation}",12)
    line("History status: " + r.findings.get("vehicle_history",{}).get("status","unavailable"))
    line("Odometer OCR status: " + r.findings.get("odometer_ocr",{}).get("status","not performed"))
    line("Visual AI status: " + r.findings.get("visual_assessment",{}).get("status","not performed"))
    y-=8; line("MAINTENANCE PLANNING ESTIMATES (illustrative INR ranges)",12)
    for k,val in r.cost_estimates.get("line_items",{}).items(): line(f"{k.replace('_',' ').title()}: INR {val[0]:,} - {val[1]:,}")
    line(f"12-month planning range: INR {r.cost_estimates['next_12_months'][0]:,} - {r.cost_estimates['next_12_months'][1]:,}")
    y-=10; line("IMPORTANT LIMITATIONS",12)
    for t in ["This report is decision support, not a certified vehicle inspection.","No external registration, insurance, accident or service history is verified unless explicitly stated.","Photographs cannot establish internal engine or transmission condition.","Cost ranges are illustrative estimates, not quotations or guarantees.","Arrange an independent physical inspection and road test before purchase."]: line("- "+t)
    c.save(); return FileResponse(path, media_type="application/pdf", filename=f"autocheck-report-{v.id}.pdf")
