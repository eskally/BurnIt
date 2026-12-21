FROM python:3.11-slim

WORKDIR /app
RUN pip install --no-cache-dir "paho-mqtt>=2.0,<3" "requests>=2.31,<3"
COPY mqtt_listener.py .

CMD ["python", "-u", "mqtt_listener.py"]
