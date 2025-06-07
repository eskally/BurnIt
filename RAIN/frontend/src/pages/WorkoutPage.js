import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Container, Card, ListGroup, Row, Col } from 'react-bootstrap';
import { MapContainer, TileLayer, Polyline, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Marker ikone (popravi za leaflet 1.7+)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const WorkoutMap = ({ route }) => {
  // Če ni podatkov, prikaži privzeto lokacijo (npr. Maribor)
  const defaultPos = [46.5547, 15.6459];

  if (!route || route.length === 0) {
    return (
      <MapContainer center={defaultPos} zoom={7} style={{ height: 200, width: '100%' }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      </MapContainer>
    );
  }

  // Filtriraj unikatne točke
  const uniquePoints = route.filter(
    (p, i, arr) =>
      arr.findIndex(q => q.lat === p.lat && q.lon === p.lon) === i
  );

  if (uniquePoints.length === 1) {
    const pos = [uniquePoints[0].lat, uniquePoints[0].lon];
    return (
      <MapContainer center={pos} zoom={16} style={{ height: 200, width: '100%' }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <Marker position={pos}>
          <Popup>Začetna/Končna lokacija</Popup>
        </Marker>
      </MapContainer>
    );
  }

  // Če sta vsaj dve različni točki, nariši črto med prvo in zadnjo
  const start = [uniquePoints[0].lat, uniquePoints[0].lon];
  const end = [uniquePoints[uniquePoints.length - 1].lat, uniquePoints[uniquePoints.length - 1].lon];
  const positions = [start, end];

  return (
    <MapContainer center={start} zoom={16} style={{ height: 200, width: '100%' }}>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Marker position={start}>
        <Popup>Začetek</Popup>
      </Marker>
      <Marker position={end}>
        <Popup>Konec</Popup>
      </Marker>
      <Polyline positions={positions} color="red" />
    </MapContainer>
  );
};

const WorkoutsPage = () => {
  const [workouts, setWorkouts] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
        const response = await axios.get('http://localhost:5001/api/workouts', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setWorkouts(response.data);
      } catch (err) {
        console.error("❌ Napaka pri pridobivanju workoutov:", err);
      }
    };
    fetchData();
  }, []);

  return (
    <Container className="mt-4">
      <h2>Moje vadbe</h2>
      {workouts.map((w, i) => (
        <Card key={i} className="mb-3">
          <Card.Body>
            <Row>
              <Col md={7}>
                <Card.Title>{new Date(w.timestamp).toLocaleString()}</Card.Title>
                <ListGroup variant="flush">
                  <ListGroup.Item>Trajanje: {w.duration} s</ListGroup.Item>
                  <ListGroup.Item>Koraki: {w.steps}</ListGroup.Item>
                  <ListGroup.Item>Razdalja: {w.distance} km</ListGroup.Item>
                  <ListGroup.Item>Kalorije: {w.calories}</ListGroup.Item>
                  <ListGroup.Item>
                    GPS: {(w.route && w.route.length > 0)
                      ? `${w.route[0].lat}, ${w.route[0].lon}`
                      : 'Ni podatka'}
                  </ListGroup.Item>
                </ListGroup>
              </Col>
              <Col md={5}>
                <WorkoutMap route={w.route} />
              </Col>
            </Row>
          </Card.Body>
        </Card>
      ))}
    </Container>
  );
};

export default WorkoutsPage;