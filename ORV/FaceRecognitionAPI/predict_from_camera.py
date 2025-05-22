import cv2
import numpy as np
import tensorflow as tf
from tensorflow.keras.models import load_model
import os

# Parametri
IMG_SIZE = 128
MODEL_PATH = "custom_face_recognition_model.h5"
CLASS_NAMES = ['ela', 'katja']  # vrstni red kot v augmented/ mapi!

# Naloži model
model = load_model(MODEL_PATH)

# Odpri kamero
cap = cv2.VideoCapture(0)

print("[INFO] Pritisni 'q' za izhod.")

while True:
    ret, frame = cap.read()
    if not ret:
        break

    # Zmanjšaj velikost in pripravi sliko za model
    img_resized = cv2.resize(frame, (IMG_SIZE, IMG_SIZE))
    img_array = np.expand_dims(img_resized, axis=0) / 255.0  # normalizacija

    # Napoved
    predictions = model.predict(img_array)
    predicted_class = CLASS_NAMES[np.argmax(predictions)]

    # Prikaži napoved na sliki
    cv2.putText(frame, f"Prepoznano: {predicted_class}", (10, 30), 
                cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)

    cv2.imshow("Prepoznavanje osebe", frame)

    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()
