// src/api/auth.js

// Placeholder funkcija za prijavo - ZAMENJAJ S PRAVIM API KLICEM
export const loginUser = async (username, password) => {
    console.log('API Call: Logging in user:', username);
    // Simulacija API klica
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (username === 'test' && password === 'pass') {
          console.log('API Response: Login Success');
          resolve({ token: 'fake-jwt-token', user: { username: 'test', name: 'Test User' } });
        } else {
          console.log('API Response: Login Failed');
          reject(new Error('Napačno uporabniško ime ali geslo'));
        }
      }, 1500); // Simulacija zamika omrežja
    });
  };
  
  // Placeholder funkcija za registracijo - ZAMENJAJ S PRAVIM API KLICEM
  export const registerUser = async (username, email, password) => {
    console.log('API Call: Registering user:', username, email);
    // Simulacija API klica
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log('API Response: Registration Success');
        resolve({ token: 'new-fake-jwt-token', user: { username, name: username } });
      }, 2000);
    });
  };
  
  // Placeholder funkcija za prepoznavo obraza - ZAMENJAJ S PRAVIM API KLICEM
  export const faceRecognitionCheck = async (imageData) => {
    console.log('API Call: Performing face recognition...');
    // Simulacija API klica
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // V realnosti bi tu preverili sliko z API-jem
        const success = Math.random() > 0.3; // Naključni uspeh/neuspeh za testiranje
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