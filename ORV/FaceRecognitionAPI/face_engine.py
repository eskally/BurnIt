"""
BurnIt Face ID engine.

Namesto klasifikatorja, ki je poznal samo vnaprej določene osebe, uporabljamo
pristop z vektorji značilk (embeddings):

  1. YuNet (OpenCV) zazna obraz in 5 ključnih točk (oči, nos, kotička ust).
  2. Obraz poravnamo (alignCrop) in ga SFace pretvori v 128-dimenzionalni vektor.
  3. Ob registraciji shranimo več vektorjev (različni koti glave).
  4. Ob prijavi primerjamo nov vektor s shranjenimi (kosinusna podobnost).

Tako se lahko vsak uporabnik registrira sam, brez ponovnega učenja modela.
"""
from __future__ import annotations

import os
from dataclasses import dataclass, field

import cv2
import numpy as np

MODEL_DIR = os.environ.get("MODEL_DIR", os.path.join(os.path.dirname(__file__), "models"))
DETECTOR_PATH = os.path.join(MODEL_DIR, "face_detection_yunet_2023mar.onnx")
RECOGNIZER_PATH = os.path.join(MODEL_DIR, "face_recognition_sface_2021dec.onnx")

# Priporočen prag za SFace je 0.363, a testi na naših slikah so pokazali, da
# podobni obrazi (isti prostor, ista kamera) dosežejo do ~0.45. Pravi zadetki so 0.7–0.9,
# zato uporabimo varnejši prag 0.55.
MATCH_THRESHOLD = float(os.environ.get("FACE_MATCH_THRESHOLD", "0.55"))

# Kontrole kakovosti slike
MIN_FACE_RATIO = 0.12      # obraz mora zavzemati vsaj 12 % širine slike
MIN_SHARPNESS = 25.0       # varianca Laplaciana (zamegljenost)
MIN_BRIGHTNESS = 45.0
MAX_BRIGHTNESS = 220.0
MAX_YAW = 0.95             # bolj obrnjena glava (profil) ni zanesljiva
MAX_SIDE = 960             # večje slike pomanjšamo zaradi hitrosti


@dataclass
class FaceResult:
    ok: bool
    code: str = "ok"
    message: str = ""
    embedding: np.ndarray | None = None
    yaw: float = 0.0
    pitch: float = 0.0
    score: float = 0.0
    quality: dict = field(default_factory=dict)

    def public(self) -> dict:
        return {
            "ok": self.ok,
            "code": self.code,
            "message": self.message,
            "yaw": round(self.yaw, 3),
            "pitch": round(self.pitch, 3),
            "detectionScore": round(self.score, 3),
            "quality": self.quality,
        }


class FaceEngine:
    def __init__(self) -> None:
        missing = [p for p in (DETECTOR_PATH, RECOGNIZER_PATH) if not os.path.exists(p)]
        if missing:
            raise FileNotFoundError(
                "Manjkajo ONNX modeli: " + ", ".join(missing)
                + ". Zaženi `python download_models.py`."
            )
        self.detector = cv2.FaceDetectorYN.create(DETECTOR_PATH, "", (320, 320), 0.8, 0.3, 5000)
        self.recognizer = cv2.FaceRecognizerSF.create(RECOGNIZER_PATH, "")

    # ------------------------------------------------------------------ utils
    @staticmethod
    def decode(image_bytes: bytes) -> np.ndarray | None:
        arr = np.frombuffer(image_bytes, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is None:
            return None
        h, w = img.shape[:2]
        scale = MAX_SIDE / max(h, w)
        if scale < 1:
            img = cv2.resize(img, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
        return img

    @staticmethod
    def _pose(face: np.ndarray) -> tuple[float, float]:
        """Groba ocena zasuka glave iz 5 ključnih točk.

        yaw  < 0 / > 0  → glava obrnjena v eno / drugo stran (0 = naravnost)
        pitch < 0 / > 0 → glava nagnjena gor / dol
        """
        re = face[4:6]; le = face[6:8]; nose = face[8:10]; rm = face[10:12]; lm = face[12:14]
        eye_mid = (re + le) / 2
        mouth_mid = (rm + lm) / 2
        eye_dist = np.linalg.norm(le - re) + 1e-6
        yaw = float((nose[0] - eye_mid[0]) / eye_dist)
        # razmerje oči→nos proti nos→usta; pri pogledu naravnost je ~1
        up = np.linalg.norm(nose - eye_mid) + 1e-6
        down = np.linalg.norm(mouth_mid - nose) + 1e-6
        pitch = float(np.log(up / down))
        return yaw, pitch

    # --------------------------------------------------------------- analyze
    def analyze(self, image_bytes: bytes) -> FaceResult:
        img = self.decode(image_bytes)
        if img is None:
            return FaceResult(False, "bad_image", "Slike ni mogoče prebrati.")

        h, w = img.shape[:2]
        self.detector.setInputSize((w, h))
        _, faces = self.detector.detect(img)

        if faces is None or len(faces) == 0:
            return FaceResult(False, "no_face", "Obraza ni bilo mogoče zaznati.")
        if len(faces) > 1:
            # dovolimo drugi obraz v ozadju, če je bistveno manjši
            areas = sorted((f[2] * f[3] for f in faces), reverse=True)
            if areas[1] > areas[0] * 0.35:
                return FaceResult(False, "multiple_faces", "Na sliki je več obrazov.")

        face = max(faces, key=lambda f: f[2] * f[3])
        fx, fy, fw, fh = (int(v) for v in face[:4])
        score = float(face[14])

        # --- kakovost
        face_ratio = fw / w
        x0, y0 = max(fx, 0), max(fy, 0)
        crop = img[y0:y0 + max(fh, 1), x0:x0 + max(fw, 1)]
        gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY) if crop.size else None
        sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var()) if gray is not None else 0.0
        brightness = float(gray.mean()) if gray is not None else 0.0
        yaw, pitch = self._pose(face)
        quality = {
            "faceRatio": round(face_ratio, 3),
            "sharpness": round(sharpness, 1),
            "brightness": round(brightness, 1),
        }

        if face_ratio < MIN_FACE_RATIO:
            return FaceResult(False, "too_far", "Približaj obraz kameri.", yaw=yaw, pitch=pitch, score=score, quality=quality)
        if brightness < MIN_BRIGHTNESS:
            return FaceResult(False, "too_dark", "Pretemno – poišči več svetlobe.", yaw=yaw, pitch=pitch, score=score, quality=quality)
        if brightness > MAX_BRIGHTNESS:
            return FaceResult(False, "too_bright", "Preveč svetlobe – izogni se direktnemu soncu.", yaw=yaw, pitch=pitch, score=score, quality=quality)
        if abs(yaw) > MAX_YAW:
            return FaceResult(False, "too_turned", "Glava je preveč obrnjena – obrni jo malo manj.", yaw=yaw, pitch=pitch, score=score, quality=quality)
        if sharpness < MIN_SHARPNESS:
            return FaceResult(False, "blurry", "Slika je zamegljena – drži telefon pri miru.", yaw=yaw, pitch=pitch, score=score, quality=quality)

        aligned = self.recognizer.alignCrop(img, face)
        feat = self.recognizer.feature(aligned).flatten().astype(np.float32)
        feat /= np.linalg.norm(feat) + 1e-9
        return FaceResult(True, "ok", "", embedding=feat, yaw=yaw, pitch=pitch, score=score, quality=quality)

    # --------------------------------------------------------------- compare
    @staticmethod
    def similarity(embedding: np.ndarray, references: list[list[float]]) -> tuple[float, float]:
        """Vrne (najboljša podobnost, povprečje top-3 podobnosti)."""
        refs = np.asarray(references, dtype=np.float32)
        refs /= np.linalg.norm(refs, axis=1, keepdims=True) + 1e-9
        sims = refs @ embedding
        top = np.sort(sims)[::-1][:3]
        return float(top[0]), float(top.mean())
