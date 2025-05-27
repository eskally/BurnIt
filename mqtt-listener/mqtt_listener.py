import paho.mqtt.client as mqtt
import json
import requests

# Mosquitto settings
BROKER = "mosquitto"  # če teče v docker-compose z imenom 'mosquitto'
PORT = 1883
TOPIC = "burnit/workout/data"

# JWT token uporabnice
TOKEN = "TVOJ_JWT_TOKEN_TUKAJ"

# Backend API URL
API_URL = "http://backend:5001/api/workouts"

def on_connect(client, userdata, flags, rc):
    print("Povezan z MQTT brokerjem z rezultatom:", rc)
    client.subscribe(TOPIC)

def on_message(client, userdata, msg):
    try:
        payload = json.loads(msg.payload.decode())
        print("Prejeto MQTT sporočilo:", payload)

        token = payload.pop("token", None)
        if not token:
            print("❌ Manjka JWT token!")
            return

        headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }

        response = requests.post(API_URL, json=payload, headers=headers)
        print("✅ Status:", response.status_code)
        print("🔁 Odziv:", response.text)
    except Exception as e:
        print("💥 Napaka pri obdelavi sporočila:", e)
        
client = mqtt.Client(client_id="burnit-mqtt-listener", protocol=mqtt.MQTTv311)
client.on_connect = on_connect
client.on_message = on_message

client.connect(BROKER, PORT, 60)
client.loop_forever()