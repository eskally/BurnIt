import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Form, Button, Container, Row, Col, Alert, Card, Spinner } from 'react-bootstrap';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

function LoginPage({ setToken }) {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [awaiting2FA, setAwaiting2FA] = useState(false);
  const [sessionToken, setSessionToken] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      // Cleanup: prekliči 2FA sejo če še čaka
      if (awaiting2FA && sessionToken) {
        axios.post(`${API_BASE_URL}/api/2fa/cancel`, { token: sessionToken })
          .then(() => console.log('2FA seja preklicana.'))
          .catch(err => console.error('Napaka pri preklicu 2FA:', err));
      }
    };
  }, [awaiting2FA, sessionToken]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const loginRes = await axios.post(`${API_BASE_URL}/api/users/login`, formData);
      const { token, user } = loginRes.data;
      const userId = user?.id;

      if (!token || !userId) throw new Error('Manjka token ali userId v odgovoru.');

      const startRes = await axios.post(
        `${API_BASE_URL}/api/2fa/start`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const sessionToken = startRes.data.token;
      setSessionToken(sessionToken);
      setAwaiting2FA(true);

      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await axios.get(`${API_BASE_URL}/api/2fa/status?token=${sessionToken}`);
          const { status } = statusRes.data;

          if (status === 'verified') {
            clearInterval(pollInterval);
            localStorage.setItem('token', token);
            setToken(token);
            setAwaiting2FA(false);
            navigate('/home');
          } else if (status === 'rejected') {
            clearInterval(pollInterval);
            setAwaiting2FA(false);
            setError('2FA potrjevanje je bilo zavrnjeno.');

            await axios.post(`${API_BASE_URL}/api/2fa/cancel`, {
              token: sessionToken
            });
          }
        } catch (pollErr) {
          clearInterval(pollInterval);
          setAwaiting2FA(false);
          console.error("2FA status error:", pollErr?.response?.data || pollErr);
          setError('Napaka pri preverjanju 2FA statusa.');
        }
      }, 2000);

    } catch (err) {
      console.error("Napaka pri prijavi:", err);
      setError(
        err.response?.data?.message ||
        err.message ||
        'Napaka pri prijavi ali zagonu 2FA.'
      );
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

              {awaiting2FA ? (
                <>
                  <h2 className="text-center mb-4">2FA preverjanje</h2>
                  <div className="text-center">
                    <Spinner animation="border" role="status" />
                    <p className="mt-3">Prosimo, potrdite prijavo v mobilni aplikaciji...</p>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="text-center mb-4">Prijava</h2>
                  {error && <Alert variant="danger">{error}</Alert>}

                  <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-3" controlId="formLoginEmail">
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

                    <Form.Group className="mb-3" controlId="formLoginPassword">
                      <Form.Label>Geslo</Form.Label>
                      <Form.Control
                        type="password"
                        placeholder="Geslo"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                        disabled={loading}
                      />
                    </Form.Group>

                    <div className="d-grid">
                      <Button variant="primary" type="submit" disabled={loading} size="lg">
                        {loading ? (
                          <>
                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                            {' '}Prijavljanje...
                          </>
                        ) : (
                          'Prijava'
                        )}
                      </Button>
                    </div>
                  </Form>

                  <div className="text-center mt-3">
                    Nimate računa? <a href="/register">Registrirajte se</a>
                  </div>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default LoginPage;