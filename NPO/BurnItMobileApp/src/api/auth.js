import { LOCAL_IP } from '@env';

const API_BASE_URL = `http://${LOCAL_IP}:5001`; 

// Prijava uporabnika z email + geslom
export const loginUser = async (email, password) => {
  console.log('API Call: Logging in user:', email);

  try { 
    const response = await fetch(`${API_BASE_URL}/api/users/login`, {  // Endpoint za prijavo
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Prijava ni uspela.');
    }

    const data = await response.json(); // Preveri, če je odgovor uspešen
    console.log('API Response: Login Success');
    return data;

  } catch (error) {
    console.error('API Response: Login Failed', error.message);
    console.error('Error object:', error);

    throw error;
  }
};

// Registracija uporabnika (ime = username)
export const registerUser = async (name, email, password) => {
  console.log('API Call: Registering user:', name, email);

  try {
    const response = await fetch(`${API_BASE_URL}/api/users/register`, { // Endpoint za registracijo
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ name, email, password }) 
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Registracija ni uspela.');
    }

    const data = await response.json();
    console.log('API Response: Registration Success');
    return data;

  } catch (error) {
    console.error('API Response: Registration Failed', error.message);
    throw error;
  }
};

// Prepoznavo obraza - simulacija API klica ni več potrebna
export const faceRecognitionCheck = async (imageData) => {
  console.log('API Call: Performing face recognition...');
  // Simulacija API klica
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const success = Math.random() > 0.3;
      if (success) {
        console.log('API Response: Face Recognition Success');
        resolve({ success: true });
      } else {
        console.log('API Response: Face Recognition Failed');
        reject(new Error('Prepoznava obraza neuspešna'));
      }
    }, 2500);
  });
};