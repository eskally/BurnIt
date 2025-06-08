import { LOCAL_IP } from '@env';


export const sendWorkoutData = async (token, workout) => { // Funkcija za pošiljanje podatkov o vadbi na backend
  try {
    const response = await fetch(`http://${LOCAL_IP}:5001/api/workouts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(workout)
    });
    if (!response.ok) throw new Error('Napaka pri pošiljanju vadbe');
    return await response.json();
  } catch (err) {
    console.error('sendWorkoutData error:', err);
    throw err;
  }
};

const ORV_API = "http://localhost:5003";  // Docker ORV API
const RAIN_API = "http://localhost:5001"; // Backend API

export const verifyFaceWithORV = async (imagePickerResult) => { // Funkcija za pošiljanje slike na ORV API za verifikacijo
  const formData = new FormData();
  formData.append("image", {
    uri: imagePickerResult.uri,
    name: "photo.jpg",
    type: "image/jpeg"
  });

  const res = await fetch(`${ORV_API}/api/orv/verify`, {
    method: 'POST',
    body: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  return res.json();
};

export const confirm2FASession = async (sessionToken, success) => { // Funkcija za potrditev 2FA seje
  const res = await fetch(`${RAIN_API}/api/2fa/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: sessionToken, success }),
  });

  return res.json();
};