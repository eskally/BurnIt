# mqtt-listener/Dockerfile
FROM python:3.11-slim

WORKDIR /app
COPY mqtt_listener.py .
RUN pip install paho-mqtt requests

CMD ["python", "mqtt_listener.py"]