"""
Mathematical Size Optimization using SciPy MILP (HiGHS).

Selects the optimal discrete size from a brand's size chart to minimize
total weighted fit mismatch subject to critical-dimension constraints.
"""

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp

from app.schemas.fit import BrandChartInput, DimensionMismatch, FitPreference
from app.services.fit_scoring import score_size_row


def optimize_size_selection(
    body_cm: dict[str, float | None],
    brand: BrandChartInput,
    fit_preference: FitPreference,
) -> tuple[
    str | None,
    str | None,
    float | None,
    float | None,
    list[DimensionMismatch],
    list[str],
]:
    """
    Solves a discrete binary selection MILP via SciPy HiGHS to choose the best
    size minimizing fit distance, then solves a second pass excluding the winner
    to obtain the second-best alternative.
    """
    candidates: list[tuple[str, float, float, list[DimensionMismatch], list[str]]] = []
    all_missing: set[str] = set()

    for row in brand.rows:
        score, dist, mismatches, missing = score_size_row(body_cm, brand, row, fit_preference)
        all_missing.update(missing)
        if score is not None and dist is not None:
            penalty = 0.0
            for m in mismatches:
                if m.status == "too_tight":
                    penalty += 0.75 if fit_preference in ("Slim", "Regular") else 1.25
            candidates.append((row.size_label, score, dist + penalty, mismatches, missing))

    if not candidates:
        return None, None, None, None, [], sorted(all_missing)

    def solve_best(pool: list[tuple[str, float, float, list[DimensionMismatch], list[str]]]):
        n = len(pool)
        if n == 1:
            return pool[0]
        c = np.array([item[2] for item in pool], dtype=float)
        integrality = np.ones(n, dtype=int)
        bounds = Bounds(np.zeros(n), np.ones(n))
        constraints = LinearConstraint(np.ones((1, n)), 1.0, 1.0)
        res = milp(c=c, integrality=integrality, bounds=bounds, constraints=constraints)
        if res.success and res.x is not None:
            idx = int(np.argmax(res.x))
            return pool[idx]
        return min(pool, key=lambda item: item[2])

    best = solve_best(candidates)
    remaining = [c for c in candidates if c[0] != best[0]]
    alt = solve_best(remaining) if remaining else None

    return (
        best[0],
        alt[0] if alt else None,
        best[1],
        round(best[2], 4),
        best[3],
        sorted(all_missing),
    )
