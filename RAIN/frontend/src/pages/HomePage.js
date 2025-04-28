import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Spinner } from 'react-bootstrap';
import Image from 'react-bootstrap/Image'
import homepageImage from '../assets/images/homePage-running.svg';

function HomePage() {
  // Stanje za shranjevanje podatkov, ki jih mby dobive iz API-ja
  const [userData, setUserData] = useState(null); //  podatki o uporabniku
  const [workouts, setWorkouts] = useState([]); // seznam vadb
  const [loading, setLoading] = useState(false); // Stanje za prikaz nalaganja
  const [error, setError] = useState(''); // Stanje za prikaz napak

  // useEffect kavelj se lahko uporabi za nalaganje podatkov ob prvem prikazu komponente
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        // Za zdaj samo simuliramo nalaganje
        await new Promise(resolve => setTimeout(resolve, 500)); // Počakaj pol sekunde


      } catch (err) {
        console.error("Error fetching data:", err);
        setError('Napaka pri nalaganju podatkov.');
      } finally {
        setLoading(false);
      }
    };

    // Zaženi nalaganje podatkov
    // fetchData(); // Odkomentiraj, ko boš mela API klice

  }, []); // Prazen seznam odvisnosti pomeni, da se useEffect zažene samo enkrat ob montiranju

  // Prikaz nalaganja
  if (loading) {
    return (
      <Container className="text-center mt-5">
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Nalaganje...</span>
        </Spinner>
      </Container>
    );
  }

  // Prikaz napake
  if (error) {
    return (
      <Container className="text-center mt-5">
        <p className="text-danger">{error}</p>
      </Container>
    );
  }

  // Glavni prikaz strani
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

    </Container>
  );
}

export default HomePage;