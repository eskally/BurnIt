FROM python:3.10-slim

# 2. Nastavi delovno mapo znotraj kontejnerja
WORKDIR /app

# 3. Kopiraj requirements.txt in namesti odvisnosti
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 4. Kopiraj preostanek aplikacijske kode v delovno mapo
COPY . .

# 5. (Ko bo pripravljeno) Kopiraj naučen model in druge potrebne datoteke
# Primer, če imate model shranjen kot 'face_model.h5' v mapi 'model_files'
# znotraj ORV direktorija:
# COPY model_files/face_model.h5 ./model_files/face_model.h5

# 6. Izpostavi port, na katerem Flask aplikacija posluša
EXPOSE 5001

# 7. Definiraj okoljske spremenljivke 
# Primer:
ENV FLASK_APP=app.py
#ENV FLASK_RUN_HOST=0.0.0.0
#ENV FLASK_RUN_PORT=5001
#ENV FLASK_ENV=production  # Za produkcijo, debug=False

# 8. Definiraj ukaz za zagon aplikacije, ko se kontejner zažene
CMD ["python", "app.py"]

# CMD ["gunicorn", "--bind", "0.0.0.0:5001", "app:app"]