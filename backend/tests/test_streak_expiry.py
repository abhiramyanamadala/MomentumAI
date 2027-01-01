from datetime import date

import pytest

from app.api.habits import streak_lengths


@pytest.mark.parametrize("today, expected", [
    (date(2026, 9, 8), (2, 2)),   # Tuesday is a rest day
    (date(2026, 9, 14), (2, 2)),  # Monday check-in is still due
    (date(2026, 9, 15), (0, 2)),  # Monday passed without a check-in
])
def test_monday_streak(today, expected):
    completed = {date(2026, 8, 31), date(2026, 9, 7)}
    assert streak_lengths(completed, {0}, today) == expected
