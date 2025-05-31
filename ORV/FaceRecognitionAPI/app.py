from flask import Flask, request, jsonify
import tensorflow as tf
import numpy as np
from PIL import Image
import io
from keras.layers import TFSMLayer


app = Flask(__name__)

# Naloži treniran model

model = TFSMLayer("model_tf", call_endpoint="serving_default")

# Razredi (mora ustrezati razporeditvi map v processed/)
CLASS_NAMES = ['ela', 'katja']

def preprocess_image(image_bytes):
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img = img.resize((224, 224))  # ali druga velikost, odvisno od modela
    img_array = np.array(img) / 255.0  # normalizacija
    return np.expand_dims(img_array, axis=0)

@app.route('/')
def index():
    return "Hello from the ORV Face Recognition API!"

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "OK", "message": "ORV API is running"}), 200

@app.route('/api/orv/verify', methods=['POST'])
def verify_face():
    if 'image' not in request.files:
        return jsonify({ "success": False, "message": "Slika ni bila poslana." }), 400

    image_file = request.files['image']
    try:
        image_data = image_file.read()
        input_tensor = preprocess_image(image_data)
        predictions = model.predict(input_tensor)
        predicted_index = np.argmax(predictions[0])
        confidence = predictions[0][predicted_index]

        label = CLASS_NAMES[predicted_index]
        print(f"Prepoznan obraz: {label} (zaupanje: {confidence:.2f})")

        # prag za uspešno verifikacijo (npr. 80%)
        return jsonify({
            "success": confidence >= 0.8,
            "label": label,
            "confidence": float(confidence)
        })

    except Exception as e:
        print("Napaka pri obdelavi slike:", e)
        return jsonify({ "success": False, "message": "Napaka pri obdelavi slike." }), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5003, debug=True)