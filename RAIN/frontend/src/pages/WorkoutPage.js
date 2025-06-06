import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Container, Card, ListGroup, Row, Col } from 'react-bootstrap';
import { MapContainer, TileLayer, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const WorkoutMap = ({ route }) => {
  if (!route || route.length === 0) return <div>Ni GPS poti.</div>;
  const positions = route.map(p => [p.lat, p.lon]);
  return (
    <MapContainer
      center={positions[0]}
      zoom={16}
      style={{ height: 200, width: '100%' }}
      scrollWheelZoom={false}
      dragging={false}
      doubleClickZoom={false}
      zoomControl={false}
      attributionControl={false}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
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
                    GPS: {(w.gps && typeof w.gps.lat !== 'undefined' && typeof w.gps.lon !== 'undefined')
                      ? `${w.gps.lat}, ${w.gps.lon}`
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