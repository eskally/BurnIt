import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Container, Card, ListGroup } from 'react-bootstrap';

const WorkoutsPage = () => {
  const [workouts, setWorkouts] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
  const token = localStorage.getItem('token');
  console.log("📦 Frontend token:", token);

  if (!token) {
    console.error("❌ Ni JWT tokena v localStorage!");
    return;
  }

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
          </Card.Body>
        </Card>
      ))}
    </Container>
  );
};

export default WorkoutsPage;