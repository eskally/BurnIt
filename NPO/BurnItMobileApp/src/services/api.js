import { LOCAL_IP } from '@env';


export const sendWorkoutData = async (token, workout) => {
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