from app.assessment import calculate_score, recommendation

def test_missing_categories_are_not_scored_as_good():
    result = calculate_score({})
    assert result == {"score": None, "completeness": 0, "confidence": 0}

def test_partial_data_reports_partial_completeness():
    result = calculate_score({"mechanical": 80})
    assert result["score"] == 80
    assert result["completeness"] == 30

def test_safety_critical_overrides_score():
    label, _ = recommendation(95, {"safety_critical": True})
    assert label == "Not recommended"
