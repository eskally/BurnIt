FROM python:3.10-slim

# Nastavi delovno mapo znotraj kontejnerja
WORKDIR /app

# Kopiraj requirements.txt in namesti odvisnosti
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Kopira preostanek aplikacijske kode v delovno mapo
COPY . .

# Kopira SavedModel mapo v kontejner
COPY model_tf ./model_tf

# Izpostavi port, na katerem Flask aplikacija posluša
EXPOSE 5001

# Definira okoljske spremenljivke 
ENV FLASK_APP=app.py

CMD ["python", "app.py"]

