import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Form, Button, Container, Row, Col, Alert, Card } from 'react-bootstrap';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

function RegistrationPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/api/users/register`, formData);
      setSuccess(response.data.message || 'Registracija uspešna! Preusmerjanje na prijavo...');
      // Počaka malo, da uporabnik vidi sporočilo, nato preusmeri
      setTimeout(() => {
        navigate('/login');
      }, 2000);

    } catch (err) {
      console.error("Registration error details:", err.response?.data);
      if (err.response && err.response.data && err.response.data.message) {
         let errorMsg = err.response.data.message;
         if (err.response.data.errors) {
             const specificErrors = Object.values(err.response.data.errors).join(' ');
             errorMsg += `: ${specificErrors}`;
         }
        setError(errorMsg);
      } else {
        setError('Registracija ni uspela. Poskusite znova.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="mt-5"> 
      <Row className="justify-content-md-center">
        <Col xs={12} md={6} lg={5}> 
          <Card className="shadow-sm">
            <Card.Body className="p-4">
              <h2 className="text-center mb-4">Registracija</h2> 

              {error && <Alert variant="danger">{error}</Alert>}
              {success && <Alert variant="success">{success}</Alert>}

              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3" controlId="formBasicName">
                  <Form.Label>Ime</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Vnesite ime"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    disabled={loading}
                  />
                </Form.Group>

                <Form.Group className="mb-3" controlId="formBasicEmail">
                  <Form.Label>Email naslov</Form.Label>
                  <Form.Control
                    type="email"
                    placeholder="Vnesite email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    disabled={loading}
                  />
                </Form.Group>

                <Form.Group className="mb-3" controlId="formBasicPassword">
                  <Form.Label>Geslo</Form.Label>
                  <Form.Control
                    type="password"
                    placeholder="Geslo"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    minLength={6}
                    disabled={loading}
                  />
                  <Form.Text className="text-muted">
                    Geslo naj bo dolgo vsaj 6 znakov.
                  </Form.Text>
                </Form.Group>

                <div className="d-grid">
                  <Button variant="primary" type="submit" disabled={loading} size="lg">
                     {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                        {' '}Registriranje...
                      </>
                    ) : (
                      'Registracija'
                    )}
                  </Button>
                </div>
              </Form>

               <div className="text-center mt-3">
                Že imate račun? <a href="/login">Prijavite se</a>
              </div>

            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default RegistrationPage;