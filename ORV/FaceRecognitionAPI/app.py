from flask import Flask, request, jsonify
import tensorflow as tf
import numpy as np
from PIL import Image
import io
from keras.layers import TFSMLayer
import requests

app = Flask(__name__)

# Naloži treniran model
model = TFSMLayer("model_tf", call_endpoint="serving_default")

# Razredi
CLASS_NAMES = ['ela', 'katja']

# URL backend API-ja (2FA)
BACKEND_VERIFY_URL = "http://backend:5000/api/2fa/verify"

def preprocess_image(image_bytes):
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img = img.resize((128, 128))  
    img_array = np.array(img) / 255.0  # normalizacija
    return np.expand_dims(img_array, axis=0)

@app.route('/') # Glavna stran API-ja
def index():
    return "Hello from the ORV Face Recognition API!"

@app.route('/health', methods=['GET']) # Preverjanje zdravja API-ja
def health_check():
    return jsonify({"status": "OK", "message": "ORV API is running"}), 200

@app.route('/api/orv/verify', methods=['POST']) # Endpoint za preverjanje obraza
def verify_face():
    print(">>> ZAČETEK verify_face() <<<", flush=True)
    print("request.files pred pogojem:", request.files, flush=True)
    print("request.form pred pogojem:", request.form, flush=True)
    if 'image' not in request.files or 'sessionToken' not in request.form: # Preveri, če so prisotni potrebni podatki
        return jsonify({ "success": False, "message": "Slika ali sessionToken manjka." }), 400

    image_file = request.files['image']
    session_token = request.form['sessionToken']

    try:
        print("Prejem slike in sessionToken:", image_file, session_token)
        print("Content-Type:", image_file.content_type)
        image_data = image_file.read()
        print("Velikost slike (bytes):", len(image_data))
        input_tensor = preprocess_image(image_data) # Predprocesiranje slike
        print("Oblika input_tensor:", input_tensor.shape)
        predictions = model(input_tensor) # Napovedi modela
        print("Predictions:", predictions)
        output = predictions['output_0'].numpy() # Pridobi izhod iz modela
        predicted_index = np.argmax(output[0]) # Najdi indeks najbolj verjetnega razreda
        confidence = output[0][predicted_index] # Zaupanje za napoved
        label = CLASS_NAMES[predicted_index] # Pridobi ime razreda

        print(f"Prepoznan obraz: {label} (zaupanje: {confidence:.2f})")
        print(f"Confidence: {confidence}, pogoj za 2FA: {confidence >= 0.8}")

        if confidence >= 0.8: # Če je zaupanje dovolj visoko
            # Pridobi ime uporabnika iz sessionToken
            session_info_url = f"http://backend:5000/api/2fa/session-info?token={session_token}"
            session_info_resp = requests.get(session_info_url)
            if session_info_resp.status_code != 200:
                return jsonify({
                    "success": False,
                    "message": "2FA seja ne obstaja ali je potekla."
                }), 400

            user_info = session_info_resp.json()
            user_name = user_info.get("name")

            print(f"Prepoznan label: {label}, uporabnik iz seje: {user_name}")

            if label != user_name: # Če prepoznani obraz ne ustreza uporabniku v 2FA seji
                return jsonify({
                    "success": False,
                    "label": label,
                    "confidence": float(confidence),
                    "message": "Prepoznani obraz ne ustreza uporabniku s to 2FA sejo."
                }), 403

            # Pošlji potrditveni zahtevek na 2FA backend
            response = requests.post(BACKEND_VERIFY_URL, json={
                "token": session_token,
                "success": True
            })
            print("2FA backend response:", response.status_code, response.text)
            if response.status_code == 200:
                return jsonify({
                    "success": True,
                    "label": label,
                    "confidence": float(confidence),
                    "message": "2FA uspešno potrjen."
                })
            else:
                return jsonify({
                    "success": False,
                    "label": label,
                    "confidence": float(confidence),
                    "message": "Prepoznava uspešna, a 2FA ni bil potrjen."
                }), 400
        else:
            return jsonify({
                "success": False,
                "label": label,
                "confidence": float(confidence),
                "message": "Nizka stopnja zaupanja."
            }), 403

    except Exception as e:
        print("Napaka pri obdelavi slike:", e)
        print("request.files:", request.files)
        print("request.form:", request.form)
        return jsonify({ "success": False, "message": "Napaka pri obdelavi slike." }), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)