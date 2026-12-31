"""Sube los datos del reloj (Garmin Connect) al Life Planner. Se lanza solo desde el Programador de tareas.

Usa la librería no oficial «garminconnect» y escribe en Firestore CON TU PROPIA SESIÓN (la clave que copias en
Ajustes), así que valen las mismas reglas de seguridad que en la web. Nada secreto vive en el repositorio:
todo se guarda en ~/.life-planner-garmin/.

    python sync.py --configurar   # primera vez: pide la clave y el inicio de sesión de Garmin
    python sync.py                # sincroniza los días que falten
    python sync.py --nube         # prepara la sincronización en la nube (copia los dos secretos para GitHub)
"""
import json
import logging
import os
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from datetime import date, datetime, timedelta, timezone
from getpass import getpass
from pathlib import Path

# Configuración web de Firebase: pública por diseño (la misma que lleva la app en el navegador).
API_KEY = "AIzaSyC3rRsZOfZH0JhKRqIJdV62JjLbC-ccI88"
PROJECT = "trazapp-103"
HOME = Path.home() / ".life-planner-garmin"
KEY_FILE, TOKENS, LOG_FILE = HOME / "clave.txt", HOME / "tokens", HOME / "sync.log"
FIRST_DAYS, MAX_DAYS = 30, 90  # la primera vez baja 30 días; se conservan 90 (el documento tiene límite de 1 MiB)


# ---------------------------------------------------------------- Transformación (funciones puras)

def num(v, digits=0):
    """Garmin usa None o negativos para «sin dato»."""
    if not isinstance(v, (int, float)) or v < 0:
        return None
    return round(v, digits) if digits else round(v)


def sleep_of(raw):
    dto = (raw or {}).get("dailySleepDTO") or {}
    total = dto.get("sleepTimeSeconds")
    if not total:
        return None
    hours = lambda k: round((dto.get(k) or 0) / 3600, 1)
    return {
        "hours": round(total / 3600, 1),
        "score": num(((dto.get("sleepScores") or {}).get("overall") or {}).get("value")),
        "deep": hours("deepSleepSeconds"), "light": hours("lightSleepSeconds"),
        "rem": hours("remSleepSeconds"), "awake": hours("awakeSleepSeconds"),
    }


def spo2_of(raw):
    """Oxígeno en sangre de la noche. Las claves son las que devuelve Garmin; si cambian, el registro lo avisa."""
    raw = raw or {}
    out = {"avg": num(raw.get("averageSpO2")), "low": num(raw.get("lowestSpO2"))}
    out = {k: v for k, v in out.items() if v is not None}
    if not out and raw:
        logging.info("SpO2 sin campos conocidos: %s", sorted(raw)[:12])  # shortcut: claves no verificadas con datos reales
    return out or None


def day_of(day, stats, sleep, hrv, metrics, spo2=None):
    stats = stats or {}
    summary = (hrv or {}).get("hrvSummary") or {}
    generic = next((m.get("generic") for m in metrics or [] if m and m.get("generic")), {})
    moderate, vigorous = stats.get("moderateIntensityMinutes"), stats.get("vigorousIntensityMinutes")
    values = {
        "steps": num(stats.get("totalSteps")), "kcal": num(stats.get("totalKilocalories")),
        "activeKcal": num(stats.get("activeKilocalories")), "restingHr": num(stats.get("restingHeartRate")),
        "stress": num(stats.get("averageStressLevel")), "bbHigh": num(stats.get("bodyBatteryHighestValue")),
        "bbLow": num(stats.get("bodyBatteryLowestValue")),
        # Garmin cuenta doble los minutos de intensidad vigorosa
        "intensityMin": None if moderate is None and vigorous is None else num((moderate or 0) + 2 * (vigorous or 0)),
        "sleep": sleep_of(sleep), "hrv": num(summary.get("lastNightAvg")),
        "hrvStatus": summary.get("status"), "vo2max": num(generic.get("vo2MaxValue"), 1),
        "spo2": spo2_of(spo2),
    }
    return {"date": day, **{k: v for k, v in values.items() if v is not None}}


def series_of(pairs):
    """[[marca de tiempo, …, valor]] -> [(marca, valor)] sin huecos."""
    out = []
    for p in pairs or []:
        value = next((x for x in p[1:] if isinstance(x, (int, float))), None)
        if value is not None and value >= 0:
            out.append((p[0], round(value)))
    return out


def now_of(body_battery, heart):
    bb = series_of(((body_battery or [{}])[0] or {}).get("bodyBatteryValuesArray"))
    hr = series_of((heart or {}).get("heartRateValues"))
    step = max(1, len(bb) // 48)
    picked = bb[::step]
    if bb and picked[-1][1] != bb[-1][1]:
        picked.append(bb[-1])
    out = {"bodyBattery": [v for _, v in picked],
           "bodyBatteryAt": [datetime.fromtimestamp(t / 1000, timezone.utc).isoformat() for t, _ in picked]}
    if hr:
        out["hr"] = hr[-1][1]
        out["hrAt"] = datetime.fromtimestamp(hr[-1][0] / 1000, timezone.utc).isoformat()
    return out


def activity_of(a):
    return {
        "id": str(a.get("activityId")),
        "name": a.get("activityName") or "Actividad",
        "type": (a.get("activityType") or {}).get("typeKey") or "",
        "date": (a.get("startTimeLocal") or "")[:10],
        "km": num((a.get("distance") or 0) / 1000, 2) or 0,
        "minutes": num((a.get("duration") or 0) / 60) or 0,
        "avgHr": num(a.get("averageHR")),
        "kcal": num(a.get("calories")),
    }


# Músculos de Garmin -> los 8 grupos de la app
GROUPS = {"CHEST": "Pecho", "LATS": "Espalda", "TRAPS": "Espalda", "LOWER_BACK": "Espalda", "SHOULDERS": "Hombros",
          "BICEPS": "Bíceps", "FOREARM": "Bíceps", "TRICEPS": "Tríceps", "ABS": "Core", "OBLIQUES": "Core",
          "GLUTES": "Glúteos", "ABDUCTORS": "Glúteos", "HIPS": "Glúteos", "QUADS": "Piernas", "HAMSTRINGS": "Piernas",
          "CALVES": "Piernas", "ADDUCTORS": "Piernas"}


def groups(muscles):
    return list(dict.fromkeys(GROUPS[m] for m in muscles if m in GROUPS))


def muscles_of(category, name, catalog):
    """(principales, secundarios). Si el reloj solo sabe la categoría, los músculos de más de la mitad de sus ejercicios."""
    same = [e for e in catalog if e["category"] == category]
    exact = next((e for e in same if e["exercise"] == name and e["primary_muscles"]), None)
    if exact:
        main = groups(exact["primary_muscles"])
        return main, [m for m in groups(exact["secondary_muscles"]) if m not in main]
    typed = [groups(e["primary_muscles"]) for e in same if e["primary_muscles"]]
    counts = {}
    for muscles in typed:
        for m in muscles:
            counts[m] = counts.get(m, 0) + 1
    return [m for m, n in counts.items() if n * 2 > len(typed)], []


def sets_of(raw, catalog):
    """Series de una actividad de fuerza, agrupadas por ejercicio: sets = [[repeticiones, kg o None]]."""
    out = {}
    for s in (raw or {}).get("exerciseSets") or []:
        if s.get("setType") != "ACTIVE":
            continue
        best = max(s.get("exercises") or [{}], key=lambda e: e.get("probability") or 0)
        category, name = best.get("category") or "UNKNOWN", best.get("name") or ""
        key = f"{category}/{name}"
        if key not in out:
            main, extra = muscles_of(category, name, catalog)
            label = next((e["display_name"] for e in catalog if e["category"] == category and e["exercise"] == name), "")
            out[key] = {"key": key, "name": label, "m": main, "s": extra, "sets": []}
        grams = num(s.get("weight"))
        out[key]["sets"].append([num(s.get("repetitionCount")) or 0, round(grams / 1000, 2) if grams else None])
    return list(out.values())


def add_sets(api, get, old, activities, today):
    """Pide las series de los entrenos de fuerza nuevos y repasa los de la última semana (por si los corriges)."""
    from garminconnect.exercises import EXERCISES

    known = {a["id"] for a in old if "exercises" in a}
    recent = (today - timedelta(days=7)).isoformat()
    for a in activities:
        if not any(w in a["type"] for w in ("strength", "hiit", "cardio")) or (a["id"] in known and a["date"] < recent):
            continue
        raw = get(api.get_activity_exercise_sets, a["id"])
        if raw is not None:  # si falla, se conserva lo que hubiera
            found, rows = sets_of(raw, EXERCISES), raw.get("exerciseSets") or []
            if found or not rows:
                a["exercises"] = found
                logging.info("Fuerza %s: %d ejercicios. Serie de ejemplo: %s", a["date"], len(found), found[0] if found else "-")
            else:  # hay series pero no se entienden: no se guarda vacío, se volverá a pedir
                logging.warning("Series con formato desconocido: %s", sorted(rows[0])[:12])
        time.sleep(0.5)


def merge_days(old, new):
    """Lo nuevo manda, pero un dato que hoy falte no borra el que ya había."""
    by_date = {d["date"]: d for d in old}
    for d in new:
        by_date[d["date"]] = {**by_date.get(d["date"], {}), **d}
    return [by_date[k] for k in sorted(by_date)][-MAX_DAYS:]


def merge_activities(old, new, today):
    """Garmin solo se consulta por las últimas; aquí se acumulan las de los últimos 90 días."""
    by_id = {}
    for a in [*old, *new]:
        by_id[a["id"]] = {**by_id.get(a["id"], {}), **a}
    since = (today - timedelta(days=MAX_DAYS - 1)).isoformat()
    return sorted((a for a in by_id.values() if a["date"] >= since), key=lambda a: (a["date"], a["id"]), reverse=True)


def days_to_fetch(old, today):
    """Desde el último día guardado (se repite, porque estaría a medias) y como poco ayer."""
    if old:
        start = min(date.fromisoformat(old[-1]["date"]), today - timedelta(days=1))
        start = max(start, today - timedelta(days=MAX_DAYS - 1))
    else:
        start = today - timedelta(days=FIRST_DAYS - 1)
    return [(start + timedelta(days=i)).isoformat() for i in range((today - start).days + 1)]


# ---------------------------------------------------------------- Firebase (REST)

def http(url, data=None, headers=None, method=None):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        body = e.read().decode(errors="replace")[:300]
        raise RuntimeError(f"Firebase respondió {e.code}: {body}") from None


def sign_in(refresh_token):
    """Cambia la clave guardada por un permiso de una hora. Devuelve (idToken, uid)."""
    body = urllib.parse.urlencode({"grant_type": "refresh_token", "refresh_token": refresh_token}).encode()
    res = http(f"https://securetoken.googleapis.com/v1/token?key={API_KEY}", body)
    return res["id_token"], res["user_id"]


def doc_url(uid):
    return f"https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents/lifeplanner/{uid}"


def read_remote(token, uid):
    doc = http(doc_url(uid), headers={"Authorization": f"Bearer {token}"})
    try:
        return json.loads(doc["fields"]["keys"]["mapValue"]["fields"]["garmin"]["mapValue"]["fields"]["v"]["stringValue"])
    except (KeyError, TypeError, ValueError):
        return {}


def write_body(data, millis):
    """Mismo formato que usa la app: keys.garmin = {v: JSON, t: milisegundos}."""
    entry = {"v": {"stringValue": json.dumps(data, ensure_ascii=False)}, "t": {"integerValue": str(millis)}}
    return {"fields": {"keys": {"mapValue": {"fields": {"garmin": {"mapValue": {"fields": entry}}}}}}}


def write_remote(token, uid, data):
    body = json.dumps(write_body(data, int(time.time() * 1000))).encode()
    # La máscara limita la escritura a keys.garmin: el resto de tus datos no se toca.
    http(doc_url(uid) + "?updateMask.fieldPaths=keys.garmin", body,
         {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}, "PATCH")


# ---------------------------------------------------------------- Garmin

def connect(interactive):
    from garminconnect import Garmin

    if interactive and not (TOKENS / "garmin_tokens.json").exists():
        email = input("Correo de Garmin Connect: ").strip()
        api = Garmin(email, getpass("Contraseña de Garmin (no se ve al escribir): "),
                     prompt_mfa=lambda: input("Código de verificación que te ha llegado: ").strip())
    else:
        api = Garmin()
    api.login(str(TOKENS))
    return api


def fetch(api, old, today):
    from garminconnect import GarminConnectAuthenticationError, GarminConnectTooManyRequestsError

    def get(fn, *args):
        try:
            return fn(*args)
        except (GarminConnectAuthenticationError, GarminConnectTooManyRequestsError):
            raise  # seguir pidiendo solo empeoraría las cosas
        except Exception as e:  # un dato que falta no debe tirar la sincronización
            logging.warning("%s%s: %s", fn.__name__, args, e)
            return None

    days = []
    for d in days_to_fetch(old.get("days", []), today):
        days.append(day_of(d, get(api.get_stats, d), get(api.get_sleep_data, d),
                           get(api.get_hrv_data, d), get(api.get_max_metrics, d),
                           get(api.get_spo2_data, d)))
        time.sleep(0.5)  # sin prisas: la API no es oficial
    iso = today.isoformat()
    activities = get(api.get_activities, 0, 50)
    if all(len(d) == 1 for d in days) and not activities:
        raise RuntimeError("Garmin no ha devuelto ningún dato.")
    activities = [activity_of(a) for a in activities or []]
    add_sets(api, get, old.get("activities", []), activities, today)
    return {
        "days": merge_days(old.get("days", []), days),
        "now": now_of(get(api.get_body_battery, iso), get(api.get_heart_rates, iso)),
        "activities": merge_activities(old.get("activities", []), activities, today),
    }


# ---------------------------------------------------------------- Programa

def clipboard():
    cmd = ["powershell", "-NoProfile", "-Command", "Get-Clipboard -Raw"]
    return subprocess.run(cmd, capture_output=True, text=True).stdout.strip()


def session(interactive):
    """Entra con la clave guardada; al configurar, la lee del portapapeles y solo la guarda si funciona."""
    if KEY_FILE.exists():
        try:
            return sign_in(KEY_FILE.read_text(encoding="utf-8").strip())
        except RuntimeError:
            if not interactive:
                raise
    if not interactive:
        raise RuntimeError("Falta la clave: vuelve a ejecutar instalar.bat.")
    for _ in range(3):
        input("En la web pulsa Ajustes > Reloj Garmin > «Copiar clave para el PC» y después pulsa Intro aquí: ")
        key = clipboard()
        try:
            result = sign_in(key)
        except RuntimeError:
            print("Lo copiado no es una clave válida. Cópiala otra vez, sin copiar nada después.")
            continue
        KEY_FILE.write_text(key, encoding="utf-8")
        os.chmod(KEY_FILE, 0o600)
        return result
    raise RuntimeError("No se ha podido leer una clave válida.")


def with_network(fn, tries=6, wait=60):
    """Al encender o despertar el PC la red tarda en llegar: se reintenta en vez de esperar a la siguiente hora."""
    for attempt in range(tries):
        try:
            return fn()
        except OSError as e:  # sin conexión (URLError y TimeoutError lo son)
            if attempt == tries - 1:
                raise
            logging.warning("Sin red todavía (%s): reintento en %d s.", e, wait)
            time.sleep(wait)


def run(interactive):
    token, uid = with_network(lambda: session(interactive))
    old = read_remote(token, uid)
    stamp = datetime.now(timezone.utc).isoformat()
    try:
        fresh = fetch(connect(interactive), old, date.today())
    except Exception as e:
        # La app enseña el aviso y conserva los últimos datos buenos
        write_remote(token, uid, {**old, "error": f"{type(e).__name__}: {e}"[:200], "errorAt": stamp})
        raise
    write_remote(token, uid, {**fresh, "updatedAt": stamp})
    logging.info("Sincronizado: %d días, %d actividades.", len(fresh["days"]), len(fresh["activities"]))


SECRETS_URL = "https://github.com/PauMadu/lifeplanner-garmin-sync/settings/secrets/actions/new"


def prepare_cloud():
    """La nube necesita su propia sesión de Garmin: si compartiera la del PC, al renovarla una anularía la otra."""
    from garminconnect import Garmin

    key = KEY_FILE.read_text(encoding="utf-8").strip()
    target = HOME / "tokens-nube"
    shutil.rmtree(target, ignore_errors=True)
    try:
        email = input("Correo de Garmin Connect: ").strip()
        Garmin(email, getpass("Contraseña de Garmin (no se ve al escribir): "),
               prompt_mfa=lambda: input("Código de verificación que te ha llegado: ").strip()).login(str(target))
        tokens = (target / "garmin_tokens.json").read_text(encoding="utf-8")
        webbrowser.open(SECRETS_URL)
        for name, value in (("LP_CLAVE", key), ("GARMIN_TOKENS", tokens)):
            subprocess.run(["clip"], input=value, text=True, check=True)
            input(f"\nSe ha abierto GitHub. En «Name» escribe {name}, en «Secret» pulsa Ctrl+V y «Add secret».\n"
                  f"Si no ves el formulario: {SECRETS_URL}\nCuando esté guardado, pulsa Intro aquí: ")
        print("\nListo. Ahora lanza la primera sincronización desde GitHub (Actions > Sincronizar reloj > Run workflow).")
    finally:  # no dejar copias de la sesión ni en disco ni en el portapapeles
        shutil.rmtree(target, ignore_errors=True)
        subprocess.run(["clip"], input="", text=True, check=False)


def main():
    interactive = "--configurar" in sys.argv
    HOME.mkdir(exist_ok=True)
    handlers = [logging.FileHandler(LOG_FILE, encoding="utf-8")]
    if sys.stderr:  # con pythonw (tarea programada) no hay consola
        handlers.append(logging.StreamHandler())
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s", handlers=handlers)
    try:
        prepare_cloud() if "--nube" in sys.argv else run(interactive)
    except Exception as e:
        logging.error("No se ha podido sincronizar: %s: %s", type(e).__name__, e)
        sys.exit(1)


if __name__ == "__main__":
    main()
