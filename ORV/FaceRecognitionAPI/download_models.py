"""Prenese ONNX modela (OpenCV Zoo) v mapo ./models."""
import os
import urllib.request

BASE = "https://github.com/opencv/opencv_zoo/raw/main/models"
MODELS = {
    "face_detection_yunet_2023mar.onnx": f"{BASE}/face_detection_yunet/face_detection_yunet_2023mar.onnx",
    "face_recognition_sface_2021dec.onnx": f"{BASE}/face_recognition_sface/face_recognition_sface_2021dec.onnx",
}

out_dir = os.environ.get("MODEL_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "models"))
os.makedirs(out_dir, exist_ok=True)
for name, url in MODELS.items():
    path = os.path.join(out_dir, name)
    if os.path.exists(path) and os.path.getsize(path) > 100_000:
        print(f"✓ {name} že obstaja")
        continue
    print(f"↓ {name}")
    urllib.request.urlretrieve(url, path)
    print(f"✓ {name} ({os.path.getsize(path) // 1024} KB)")
