FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY izvoz.py uvoz.py demo.py ./

ENTRYPOINT ["python"]
CMD ["izvoz.py"]
