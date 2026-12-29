import json
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

import sync


class SyncTest(unittest.TestCase):
    def test_day_skips_missing_values(self):
        d = sync.day_of("2027-01-02", {"totalSteps": 8000, "averageStressLevel": -1, "moderateIntensityMinutes": 10,
                                       "vigorousIntensityMinutes": 5},
                        {"dailySleepDTO": {"sleepTimeSeconds": 27000, "deepSleepSeconds": 3600,
                                           "sleepScores": {"overall": {"value": 80}}}},
                        {"hrvSummary": {"lastNightAvg": 61, "status": "BALANCED"}},
                        [{"generic": {"vo2MaxValue": 49.4}}])
        self.assertEqual(d["steps"], 8000)
        self.assertNotIn("stress", d)
        self.assertEqual(d["intensityMin"], 20)
        self.assertEqual((d["sleep"]["hours"], d["sleep"]["score"], d["sleep"]["deep"]), (7.5, 80, 1.0))
        self.assertEqual((d["hrv"], d["vo2max"]), (61, 49.4))
        self.assertEqual(sync.day_of("2027-01-03", None, None, None, None), {"date": "2027-01-03"})

    def test_spo2_keeps_known_fields(self):
        self.assertEqual(sync.spo2_of({"averageSpO2": 95.2, "lowestSpO2": 88, "otra": 1}), {"avg": 95, "low": 88})
        self.assertIsNone(sync.spo2_of({"otra": 1}))

    def test_backfill_and_merge(self):
        today = date(2027, 1, 10)
        self.assertEqual(len(sync.days_to_fetch([], today)), 30)
        self.assertEqual(sync.days_to_fetch([{"date": "2027-01-07"}], today), ["2027-01-07", "2027-01-08", "2027-01-09", "2027-01-10"])
        self.assertEqual(sync.days_to_fetch([{"date": "2027-01-10"}], today), ["2027-01-09", "2027-01-10"])
        merged = sync.merge_days([{"date": "2027-01-09", "steps": 5, "hrv": 60}], [{"date": "2027-01-09", "steps": 9}])
        self.assertEqual(merged, [{"date": "2027-01-09", "steps": 9, "hrv": 60}])

    def test_activities_accumulate(self):
        old = [{"id": "1", "date": "2027-01-01"}, {"id": "0", "date": "2026-01-01"}]
        new = [{"id": "1", "date": "2027-01-01", "km": 5}, {"id": "2", "date": "2027-01-05"}]
        self.assertEqual(sync.merge_activities(old, new, date(2027, 1, 10)), [new[1], new[0]])

    def test_strength_sets(self):
        catalog = [
            {"category": "CURL", "exercise": "HAMMER", "display_name": "Hammer Curl", "primary_muscles": ["BICEPS"], "secondary_muscles": ["FOREARM"]},
            {"category": "ROW", "exercise": "A", "display_name": "A", "primary_muscles": ["LATS"], "secondary_muscles": []},
        ]
        one = lambda cat, name, reps, grams, kind="ACTIVE": {"setType": kind, "repetitionCount": reps, "weight": grams,
                                                             "exercises": [{"category": cat, "name": name, "probability": 90}]}
        out = sync.sets_of({"exerciseSets": [one("CURL", "HAMMER", 10, 12500), one("CURL", "HAMMER", 8, -1),
                                             one("ROW", None, 12, None), one("CURL", "HAMMER", None, None, "REST")]}, catalog)
        self.assertEqual(out[0], {"key": "CURL/HAMMER", "name": "Hammer Curl", "m": ["Bíceps"], "s": [], "sets": [[10, 12.5], [8, None]]})
        self.assertEqual((out[1]["m"], out[1]["sets"]), (["Espalda"], [[12, None]]))
        self.assertEqual(sync.sets_of(None, catalog), [])

    def test_unknown_set_format_is_not_saved_as_empty(self):
        api = mock.Mock()
        activities = [{"id": "1", "type": "strength_training", "date": "2027-01-10"}]
        with mock.patch.object(sync.time, "sleep"):
            sync.add_sets(api, lambda fn, *a: {"exerciseSets": [{"otra": 1}]}, [], activities, date(2027, 1, 10))
            self.assertNotIn("exercises", activities[0])
            sync.add_sets(api, lambda fn, *a: {"exerciseSets": []}, [], activities, date(2027, 1, 10))
        self.assertEqual(activities[0]["exercises"], [])

    def test_current_values_and_write_format(self):
        now = sync.now_of([{"bodyBatteryValuesArray": [[0, 40], [1, None], [2, 55]]}],
                          {"heartRateValues": [[0, 60], [60000, 72], [120000, None]]})
        self.assertEqual((now["bodyBattery"], now["hr"]), ([40, 55], 72))
        entry = sync.write_body({"days": []}, 5)["fields"]["keys"]["mapValue"]["fields"]["garmin"]["mapValue"]["fields"]
        self.assertEqual(json.loads(entry["v"]["stringValue"]), {"days": []})
        self.assertEqual(entry["t"], {"integerValue": "5"})

    def test_bad_key_is_not_saved(self):
        def sign_in(key):
            if key != "buena":
                raise RuntimeError("400")
            return "t", "u"

        with tempfile.TemporaryDirectory() as tmp:
            key_file = Path(tmp) / "clave.txt"
            key_file.write_text("mala", encoding="utf-8")
            with mock.patch.object(sync, "KEY_FILE", key_file), mock.patch.object(sync, "sign_in", sign_in), \
                    mock.patch.object(sync, "clipboard", side_effect=["otra", "buena"]), mock.patch("builtins.input"), mock.patch("builtins.print"):
                self.assertEqual(sync.session(True), ("t", "u"))
            self.assertEqual(key_file.read_text(encoding="utf-8"), "buena")


    def test_waits_for_the_network(self):
        calls = []

        def flaky():
            calls.append(1)
            if len(calls) < 3:
                raise OSError("sin red")
            return "ok"

        self.assertEqual(sync.with_network(flaky, wait=0), "ok")
        with self.assertRaises(OSError):
            sync.with_network(lambda: (_ for _ in ()).throw(OSError()), tries=2, wait=0)


if __name__ == "__main__":
    unittest.main()
