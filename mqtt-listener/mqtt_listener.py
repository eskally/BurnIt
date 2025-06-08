print("=== MQTT LISTENER ZAČENJA ===")
import paho.mqtt.client as mqtt
import json
import requests
import sys

# Mosquitto settings
BROKER = "mosquitto" 
PORT = 1883
TOPIC = "burnit/workout/data"
PRESENCE_TOPIC = "burnit/presence"

# JWT token uporabnice
TOKEN = "TVOJ_JWT_TOKEN_TUKAJ"

# Backend API URL
API_URL = "http://backend:5001/api/workouts"

active_users = set()

def on_connect(client, userdata, flags, rc):
    print("Povezan z MQTT brokerjem z rezultatom:", rc)
    client.subscribe(TOPIC)
    client.subscribe(PRESENCE_TOPIC)

def on_message(client, userdata, msg):
    print("on_message klican!", file=sys.stderr)
    sys.stderr.flush()
    
    try:
        if msg.topic == PRESENCE_TOPIC:
            payload = json.loads(msg.payload.decode())
            user_id = payload.get("userId")
            status = payload.get("status")
            if user_id:
                if status == "online":
                    active_users.add(user_id)
                elif status == "offline":
                    active_users.discard(user_id)
                print(f"Aktivni uporabniki ({len(active_users)}): {active_users}")
            return

        # Obdelava workout podatkov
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

print("Začenjam mqtt-listener ...")

client.loop_forever()