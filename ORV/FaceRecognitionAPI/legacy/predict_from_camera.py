import cv2
import numpy as np
from keras.layers import TFSMLayer

# Parametri
IMG_SIZE = 128
MODEL_PATH = "model_tf"
CLASS_NAMES = ['ela', 'katja']

# Naloži SavedModel kot TFSMLayer
model = TFSMLayer(MODEL_PATH, call_endpoint="serving_default")

# Odpri kamero
cap = cv2.VideoCapture(0)

print("[INFO] Pritisni 'q' za izhod.")

while True:
    ret, frame = cap.read()
    if not ret:
        break

    # Pripravi sliko
    img_resized = cv2.resize(frame, (IMG_SIZE, IMG_SIZE))
    img_array = np.expand_dims(img_resized, axis=0) / 255.0

    # Napoved (TFSMLayer je klicljiv kot funkcija)
    predictions = model(img_array)
    print("Napovedi (verjetnosti):", predictions)
    predicted_class = CLASS_NAMES[np.argmax(predictions)]

    # Prikaži napoved na sliki
    cv2.putText(frame, f"Prepoznano: {predicted_class}", (10, 30),
                cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)

    cv2.imshow("Prepoznavanje osebe", frame)

    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()
