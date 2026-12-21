"""
BurnIt MQTT poslušalec

Posluša teme na Mosquitto brokerju in vadbe, ki jih mobilna aplikacija pošlje
prek MQTT, posreduje backend API-ju. Vsaka vadba ima clientId, zato backend
ne ustvari dvojnika, če je bila ista vadba poslana tudi prek HTTP.
"""
import json
import os
import time

import paho.mqtt.client as mqtt
import requests

BROKER = os.environ.get("MQTT_HOST", "mosquitto")
PORT = int(os.environ.get("MQTT_PORT", "1883"))
API_URL = os.environ.get("API_URL", "http://backend:5000/api/workouts")

TOPIC_WORKOUT = "burnit/workout/data"
TOPIC_PRESENCE = "burnit/presence"

active_users = set()


def log(*args):
    print(time.strftime("%H:%M:%S"), *args, flush=True)


def on_connect(client, userdata, flags, reason_code, properties=None):
    log("Povezan z MQTT brokerjem:", reason_code)
    client.subscribe([(TOPIC_WORKOUT, 1), (TOPIC_PRESENCE, 0)])


def handle_presence(payload):
    user_id, status = payload.get("userId"), payload.get("status")
    if not user_id:
        return
    (active_users.add if status == "online" else active_users.discard)(user_id)
    log(f"Aktivni uporabniki: {len(active_users)}")


def handle_workout(payload):
    # starejši odjemalci so sporočilo dvakrat zakodirali v JSON
    if isinstance(payload, str):
        payload = json.loads(payload)
    token = payload.pop("token", None)
    if not token:
        log("Sporočilo brez JWT žetona – preskočeno.")
        return
    for attempt in range(3):
        try:
            res = requests.post(API_URL, json=payload, headers={"Authorization": f"Bearer {token}"}, timeout=10)
            log(f"Vadba {payload.get('clientId', '?')} → {res.status_code}")
            return
        except requests.RequestException as e:
            log(f"Backend ni dosegljiv ({e}); poskus {attempt + 1}/3")
            time.sleep(2 * (attempt + 1))


def on_message(client, userdata, msg):
    try:
        payload = json.loads(msg.payload.decode())
        if msg.topic == TOPIC_PRESENCE:
            handle_presence(payload)
        elif msg.topic == TOPIC_WORKOUT:
            handle_workout(payload)
    except Exception as e:  # noqa: BLE001
        log("Napaka pri obdelavi sporočila:", e)


def main():
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="burnit-mqtt-listener")
    client.on_connect = on_connect
    client.on_message = on_message
    while True:
        try:
            client.connect(BROKER, PORT, 60)
            break
        except OSError as e:
            log(f"Broker še ni na voljo ({e}), ponovni poskus čez 3 s …")
            time.sleep(3)
    log("MQTT poslušalec teče.")
    client.loop_forever(retry_first_connection=True)


if __name__ == "__main__":
    main()
