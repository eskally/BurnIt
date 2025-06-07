// src/App.js
import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import Container from 'react-bootstrap/Container';
import Nav from 'react-bootstrap/Nav';
import Navbar from 'react-bootstrap/Navbar';
import RegistrationPage from './pages/RegistrationPage';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage'; 
import WorkoutsPage from './pages/WorkoutPage';
import ProfilePage from './pages/ProfilePage';

function App() {
  // Osnovno upravljanje stanja prijave 
  const [token, setToken] = useState(localStorage.getItem('token'));

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  return (
    <Router>
      <Navbar bg="light" variant="light" expand="lg" className="mb-5">
        <Container>
          <Navbar.Brand as={Link} to="/">BurnIt</Navbar.Brand>
          <Navbar.Toggle aria-controls="basic-navbar-nav" />
          <Navbar.Collapse id="basic-navbar-nav">
            <Nav className="ms-auto">
              {token ? (
                <>
                  <Nav.Link as={Link} to="/home">Domov</Nav.Link>
                  <Nav.Link as={Link} to="/workouts">Moje vadbe</Nav.Link>
                  <Nav.Link as={Link} to="/profile">Progress</Nav.Link>
                  <Nav.Link onClick={handleLogout}>Odjava</Nav.Link>
                </>
              ) : (
                <>
                  <Nav.Link as={Link} to="/login">Prijava</Nav.Link>
                  <Nav.Link as={Link} to="/register">Registracija</Nav.Link>
                </>
              )}
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      <Container>
        <Routes>
          {/* Če uporabnik ni prijavljen, preusmeri iz korena na prijavo */}
          <Route path="/" element={!token ? <Navigate to="/login" /> : <Navigate to="/home" />} />

          {/* Strani dostopne samo prijavljenim */}
          <Route path="/home" element={token ? <HomePage /> : <Navigate to="/login" />} />
          <Route path="/workouts" element={token ? <WorkoutsPage /> : <Navigate to="/login" />} />
          <Route path="/profile" element={token ? <ProfilePage /> : <Navigate to="/login" />} />

          {/* Strani za prijavo in registracijo */}
          <Route path="/login" element={!token ? <LoginPage setToken={setToken} /> : <Navigate to="/home" />} />
          <Route path="/register" element={!token ? <RegistrationPage /> : <Navigate to="/home" />} />

          {/* pot za nenajdene strani */}
          <Route path="*" element={<p>Stran ne obstaja!</p>} />
        </Routes>
      </Container>
    </Router>
  );
}




export default App;