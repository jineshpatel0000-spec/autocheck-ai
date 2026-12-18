"""Provider boundaries. Replace these demo adapters with authorized services.
Never convert unavailable history into a clean-history assertion.
"""
import os

DEMO_MODE = os.getenv("DEMO_MODE", "true").lower() == "true"

def vehicle_history(registration_number: str) -> dict:
    if DEMO_MODE:
        return {"status": "unavailable", "source": "demo_adapter", "records": [],
                "message": "No authorized vehicle-history provider is configured. No history has been verified."}
    raise NotImplementedError("Connect a contracted, authorized vehicle-history provider")

def visual_assessment(photo_paths: list[str]) -> dict:
    if DEMO_MODE:
        return {"status": "demo", "findings": [], "message": "AI vision provider not configured. Uploads are stored; no defects were inferred."}
    raise NotImplementedError("Connect a vision model and validated automotive inspection prompt")

def odometer_ocr(photo_paths: list[str]) -> dict:
    if DEMO_MODE:
        return {"status": "not_performed", "reading_km": None, "message": "OCR provider not configured. Entered mileage is not independently verified."}
    raise NotImplementedError("Connect OCR provider; retain original image and confidence metadata")

def obd_analysis(report_text: str | None) -> dict:
    return {"status": "not_provided" if not report_text else "pending_adapter", "codes": [],
            "message": "OBD-II decoding requires a validated parser/provider; no diagnostic conclusion generated."}
