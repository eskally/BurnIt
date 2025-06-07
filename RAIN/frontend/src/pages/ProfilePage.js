import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Container, Card, Row, Col } from 'react-bootstrap';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar
} from 'recharts';

// Pomaga ustvariti array za zadnjih 7 dni
function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

const ProfilePage = () => {
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;
      try {
        const response = await axios.get('http://localhost:5001/api/workouts', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const workouts = response.data;
        const days = getLast7Days();
        // Pripravi podatke za graf
        const data = days.map(day => {
          const dayWorkouts = workouts.filter(w => w.timestamp.slice(0, 10) === day);
          return {
            date: day.slice(5), // MM-DD
            calories: dayWorkouts.reduce((sum, w) => sum + (w.calories || 0), 0),
            steps: dayWorkouts.reduce((sum, w) => sum + (w.steps || 0), 0)
          };
        });
        setChartData(data);
      } catch (err) {
        console.error("Napaka pri pridobivanju workoutov:", err);
      }
    };
    fetchData();
  }, []);

  return (
    <Container className="mt-4">
      <h2>Profil</h2>
      <Row>
        <Col md={12} lg={6}>
          <Card className="mb-4">
            <Card.Body>
              <Card.Title>Pokurjene kalorije (zadnjih 7 dni)</Card.Title>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="calories" fill="#FF6F61" name="Kalorije" />
                </BarChart>
              </ResponsiveContainer>
            </Card.Body>
          </Card>
        </Col>
        <Col md={12} lg={6}>
          <Card className="mb-4">
            <Card.Body>
              <Card.Title>Koraki (zadnjih 7 dni)</Card.Title>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="steps" stroke="#06D6A0" name="Koraki" />
                </LineChart>
              </ResponsiveContainer>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default ProfilePage;