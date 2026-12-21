import tensorflow as tf

# Naloži .h5 model
model = tf.keras.models.load_model("custom_face_recognition_model.h5")

# Exportiraj v SavedModel format (ustvari mapo "model_tf/")
model.export("model_tf")

print("✅ Model uspešno exportan v 'model_tf/'")