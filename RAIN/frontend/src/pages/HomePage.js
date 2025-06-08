import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Spinner } from 'react-bootstrap';
import Image from 'react-bootstrap/Image'
import homepageImage from '../assets/images/homePage-running.svg';
import axios from 'axios';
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

function HomePage() {
  const [userData, setUserData] = useState(null);
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const response = await axios.get('http://localhost:5001/api/workouts', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setWorkouts(response.data);

        // Pripravi podatke za grafa
        const days = getLast7Days();
        const data = days.map(day => {
          const dayWorkouts = response.data.filter(w => w.timestamp.slice(0, 10) === day);
          return {
            date: day.slice(5), // MM-DD
            calories: dayWorkouts.reduce((sum, w) => sum + (w.calories || 0), 0),
            steps: dayWorkouts.reduce((sum, w) => sum + (w.steps || 0), 0)
          };
        });
        setChartData(data);

      } catch (err) {
        console.error("Error fetching data:", err);
        setError('Napaka pri nalaganju podatkov.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <Container className="text-center mt-5">
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Nalaganje...</span>
        </Spinner>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="text-center mt-5">
        <p className="text-danger">{error}</p>
      </Container>
    );
  }

  return (
    <Container>
      <Card className='p-4 mb-4 bg-light rounded-3 shadow-sm'>
        <Card.Body>
          <Row className="align-items-center">
            <Col md={7} lg={8}>
              <Card.Title as="h2" className="mb-3">
                Dobrodošli na BurnIt!
              </Card.Title>
              <Card.Text className="lead">
                Tukaj lahko pregledate svoje vadbe, ki ste jih opravili z mobilno aplikacijo BurnIt.
              </Card.Text>
              <Button variant="primary" href="/workouts" className="mt-3">
                Preglej vadbe
              </Button>
            </Col>
            <Col md={5} lg={4} className="d-none d-md-block text-center text-md-end">
              <Image
                src={homepageImage}
                alt="Ilustracija vadbe"
                fluid
                rounded
                style={{ maxHeight: '400px' }}
              />
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* GRAFI */}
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
}

export default HomePage;