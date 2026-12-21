"""
BurnIt ORV – Face ID API (Flask)

Ta storitev je "brez stanja": ne hrani nobenih podatkov o uporabnikih.
Vektorje obraza (embeddings) hrani backend v MongoDB; ORV API jih samo
izračuna (vpis) oziroma primerja (prijava).

Endpointi
---------
GET  /health                 – stanje storitve
POST /api/orv/analyze        – hitra kontrola ene slike (za sprotni feedback v aplikaciji)
POST /api/orv/enroll         – vpis Face ID: 3–8 slik → seznam vektorjev
POST /api/orv/verify         – prijava: 2 sliki (naravnost + obrat glave) + shranjeni vektorji
"""
import json
import os
from functools import wraps

from itertools import combinations

import numpy as np
from flask import Flask, jsonify, request

from face_engine import MATCH_THRESHOLD, FaceEngine

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 25 * 1024 * 1024  # 25 MB

engine = FaceEngine()

INTERNAL_KEY = os.environ.get("ORV_INTERNAL_KEY", "")

# Pragovi za preverjanje "živosti" (liveness) z obratom glave
FRONTAL_MAX_YAW = 0.28
TURN_MIN_YAW = 0.30
TURN_MIN_DELTA = 0.25
TURNED_MARGIN = 0.08
SAME_PERSON_MARGIN = 0.17
ENROLL_TURNED_MARGIN = 0.20

MIN_ENROLL_IMAGES = 3


def internal_only(fn):
    """Če je nastavljen ORV_INTERNAL_KEY, sprejmemo samo klice backenda."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if INTERNAL_KEY and request.headers.get("X-Internal-Key") != INTERNAL_KEY:
            return jsonify({"success": False, "message": "Dostop zavrnjen."}), 401
        return fn(*args, **kwargs)
    return wrapper


def _images():
    files = request.files.getlist("images") or request.files.getlist("image")
    return [f.read() for f in files if f]


@app.get("/")
def index():
    return "BurnIt ORV Face ID API"


@app.get("/health")
def health():
    return jsonify({"status": "OK", "engine": "YuNet + SFace", "threshold": MATCH_THRESHOLD})


@app.post("/api/orv/analyze")
@internal_only
def analyze():
    images = _images()
    if not images:
        return jsonify({"success": False, "message": "Manjka slika."}), 400
    res = engine.analyze(images[0])
    return jsonify({"success": res.ok, **res.public()})


@app.post("/api/orv/enroll")
@internal_only
def enroll():
    images = _images()
    if len(images) < MIN_ENROLL_IMAGES:
        return jsonify({
            "success": False,
            "message": f"Za vpis potrebujemo vsaj {MIN_ENROLL_IMAGES} slike.",
        }), 400

    results = [engine.analyze(b) for b in images]
    good = [r for r in results if r.ok]

    if len(good) < MIN_ENROLL_IMAGES:
        first_err = next((r for r in results if not r.ok), None)
        return jsonify({
            "success": False,
            "message": f"Uporabnih je bilo le {len(good)} slik. " + (first_err.message if first_err else ""),
            "frames": [r.public() for r in results],
        }), 422

    # Vse slike morajo pripadati isti osebi. Pari, kjer sta obe glavi obrnjeni
    # naravnost, morajo biti zelo podobni; pri obrnjeni glavi dovolimo nekaj več razlike.
    embs = [r.embedding for r in good]
    consistency = []
    for (i, a), (j, b) in combinations(enumerate(good), 2):
        sim = float(a.embedding @ b.embedding)
        both_frontal = abs(a.yaw) < FRONTAL_MAX_YAW and abs(b.yaw) < FRONTAL_MAX_YAW
        required = MATCH_THRESHOLD - (0.05 if both_frontal else ENROLL_TURNED_MARGIN)
        consistency.append(sim)
        if sim < required:
            return jsonify({
                "success": False,
                "message": "Slike ne pripadajo isti osebi. Poskusi znova – v kadru naj bo samo tvoj obraz.",
                "frames": [r.public() for r in results],
            }), 422

    # Raznolikost kotov (ne želimo 5 enakih slik)
    yaws = [r.yaw for r in good]
    return jsonify({
        "success": True,
        "message": "Face ID uspešno nastavljen.",
        "embeddings": [e.round(6).tolist() for e in embs],
        "consistency": round(float(np.mean(consistency)), 3),
        "yawRange": round(max(yaws) - min(yaws), 3),
        "frames": [r.public() for r in results],
    })


@app.post("/api/orv/verify")
@internal_only
def verify():
    images = _images()
    try:
        references = json.loads(request.form.get("references", "[]"))
    except json.JSONDecodeError:
        references = []

    if not references:
        return jsonify({"success": False, "code": "not_enrolled", "message": "Uporabnik nima nastavljenega Face ID."}), 400
    if len(images) < 1:
        return jsonify({"success": False, "message": "Manjka slika."}), 400

    require_liveness = request.form.get("liveness", "true").lower() != "false"
    if require_liveness and len(images) < 2:
        return jsonify({"success": False, "code": "liveness", "message": "Za preverjanje živosti potrebujemo 2 sliki."}), 400

    results = [engine.analyze(b) for b in images[:2]]
    bad = next((r for r in results if not r.ok), None)
    if bad:
        return jsonify({"success": False, "code": bad.code, "message": bad.message,
                        "frames": [r.public() for r in results]}), 422

    scores = [engine.similarity(r.embedding, references) for r in results]
    best = [s[0] for s in scores]
    avg = [s[1] for s in scores]
    # Frontalni posnetek mora doseči polni prag. Obrnjena glava ima naravno nižjo
    # podobnost, zato zanjo velja malce blažji prag (identiteto že potrdi frontalni).
    thresholds = [MATCH_THRESHOLD] + [MATCH_THRESHOLD - TURNED_MARGIN] * (len(best) - 1)
    match = all(b >= t for b, t in zip(best, thresholds))

    liveness = {"passed": True}
    if require_liveness:
        front, turned = results[0], results[1]
        same_person = float(front.embedding @ turned.embedding) >= MATCH_THRESHOLD - SAME_PERSON_MARGIN
        frontal_ok = abs(front.yaw) <= FRONTAL_MAX_YAW
        turn_ok = abs(turned.yaw) >= TURN_MIN_YAW and abs(turned.yaw - front.yaw) >= TURN_MIN_DELTA
        liveness = {
            "passed": bool(same_person and frontal_ok and turn_ok),
            "frontal": frontal_ok,
            "turned": turn_ok,
            "samePerson": same_person,
        }

    success = bool(match and liveness["passed"])
    if success:
        message = "Obraz potrjen."
    elif not match:
        message = "Obraz se ne ujema z vpisanim Face ID."
    elif not liveness.get("frontal", True):
        message = "Na prvi sliki glej naravnost v kamero."
    elif not liveness.get("turned", True):
        message = "Na drugi sliki obrni glavo bolj vstran."
    else:
        message = "Preverjanje živosti ni uspelo."

    return jsonify({
        "success": success,
        "code": "ok" if success else ("no_match" if not match else "liveness"),
        "message": message,
        "score": round(min(best), 3),
        "avgScore": round(float(np.mean(avg)), 3),
        "threshold": MATCH_THRESHOLD,
        "liveness": liveness,
        "frames": [r.public() for r in results],
    }), (200 if success else 403)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5001)), debug=False)
