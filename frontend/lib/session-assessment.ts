export const categories = [
  ['mechanical', 'Mechanical condition', 0.30],
  ['exterior_structural', 'Exterior and structural', 0.20],
  ['maintenance_history', 'Maintenance history', 0.15],
  ['mileage_consistency', 'Mileage consistency', 0.15],
  ['tyres_brakes_suspension', 'Tyres, brakes and suspension', 0.10],
  ['electrical_diagnostics', 'Electrical and diagnostics', 0.10],
] as const;

export function calculateSessionAssessment(scores: Record<string, number>, safetyCritical: boolean) {
  const assessed = categories.filter(([key]) => scores[key] !== undefined);
  const weight = assessed.reduce((total, [, , value]) => total + value, 0);
  const weightedSum = assessed.reduce((total, [key, , value]) => total + Math.max(0, Math.min(100, scores[key])) * value, 0);
  const roundedScore = weight ? Math.round(weightedSum / weight * 10) / 10 : null;
  const completeness = Math.round(weight * 1000) / 10;
  const confidence = Math.round(Math.min(95, completeness * 0.85) * 10) / 10;
  let recommendation = 'Requires professional inspection';
  let reason = 'There is insufficient assessed data for a reliable health score.';
  if (safetyCritical) {
    recommendation = 'Not recommended';
    reason = 'A safety-critical issue was flagged. Obtain a qualified inspection.';
  } else if (roundedScore !== null) {
    if (roundedScore < 45) {
      recommendation = 'Not recommended';
      reason = 'The assessment indicates substantial concerns. Obtain an independent inspection.';
    } else if (roundedScore < 65) {
      reason = 'The available evidence is inconclusive or indicates material concerns.';
    } else if (roundedScore < 80) {
      recommendation = 'Recommended after repairs';
      reason = 'Verify repair estimates and completion independently.';
    } else {
      recommendation = 'Recommended';
      reason = 'The submitted information is favourable. A professional inspection is still important.';
    }
  }
  return { score: roundedScore, completeness, confidence, recommendation, reason };
}
