WEIGHTS = {
    "mechanical": 0.30,
    "exterior_structural": 0.20,
    "maintenance_history": 0.15,
    "mileage_consistency": 0.15,
    "tyres_brakes_suspension": 0.10,
    "electrical_diagnostics": 0.10,
}

# Only explicitly assessed categories contribute. Unknown values are excluded.
def calculate_score(category_scores: dict):
    usable = {k: float(v) for k, v in category_scores.items() if k in WEIGHTS and v is not None}
    if not usable:
        return {"score": None, "completeness": 0, "confidence": 0}
    total_weight = sum(WEIGHTS[k] for k in usable)
    normalized = sum(WEIGHTS[k] * max(0, min(100, v)) for k, v in usable.items()) / total_weight
    completeness = total_weight * 100
    confidence = min(95, completeness * 0.85)
    return {"score": round(normalized, 1), "completeness": round(completeness, 1), "confidence": round(confidence, 1)}

def estimate_costs(year: int, odometer_km: int, fuel_type: str, city: str):
    # Illustrative India-market planning ranges; replace with live local labour/parts catalogues.
    base = 1.0 if odometer_km < 50000 else 1.35 if odometer_km < 100000 else 1.8
    estimates = {
        "engine_oil_filters": (3500, 7000), "brake_pads": (3500, 8500),
        "tyres_set": (18000, 42000), "battery": (5000, 11000),
        "coolant_and_fluids": (1800, 4500), "suspension_allowance": (5000, 16000),
        "scheduled_service": (4000, 9000),
    }
    scaled = {k: [round(v[0]*base), round(v[1]*base)] for k, v in estimates.items()}
    low = sum(v[0] for v in scaled.values()); high = sum(v[1] for v in scaled.values())
    return {"currency": "INR", "basis": "illustrative_demo_range_not_a_quote", "city": city,
            "next_3_months": [scaled["engine_oil_filters"][0], scaled["engine_oil_filters"][1] + scaled["coolant_and_fluids"][1]],
            "next_6_months": [round(low*.45), round(high*.60)], "next_12_months": [low, high],
            "expected_repair_budget": [round(low*.5), round(high*.8)], "total_estimated_ownership_cost": [low, high],
            "line_items": scaled}

def recommendation(score, mechanical):
    if mechanical.get("safety_critical"):
        return "Not recommended", "A safety-critical issue was manually flagged. Obtain a qualified inspection before considering purchase."
    if score is None:
        return "Requires professional inspection", "Insufficient assessed data to produce a reliable health score."
    if score < 45:
        return "Not recommended", "The available assessment indicates substantial concerns; obtain an independent inspection."
    if score < 65:
        return "Requires professional inspection", "The available evidence is inconclusive or indicates material concerns."
    if score < 80:
        return "Recommended after repairs", "Proceed only after repair estimates and completion are independently verified."
    return "Recommended", "Available submitted information is favourable, but this is not a substitute for a road test and professional inspection."
