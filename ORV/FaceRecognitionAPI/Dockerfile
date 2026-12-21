FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Prenesi ONNX modela (YuNet za zaznavo, SFace za prepoznavo) med gradnjo slike
COPY download_models.py .
RUN python download_models.py

COPY app.py face_engine.py ./

EXPOSE 5001
ENV PORT=5001

CMD ["gunicorn", "-b", "0.0.0.0:5001", "-w", "2", "--timeout", "60", "app:app"]
