import { generateRandomAlert } from './api';

let listeners = [];
let simulationInterval = null;

export const websocketService = {
  subscribe(callback) {
    listeners.push(callback);
    
    // Start interval if it's the first subscriber
    if (listeners.length === 1 && !simulationInterval) {
      simulationInterval = setInterval(() => {
        const newAlert = generateRandomAlert();
        if (newAlert) {
          listeners.forEach(cb => cb(newAlert));
        }
      }, 18000);
      
      // Trigger one quick alert for UX feedback 3 seconds after subscription
      setTimeout(() => {
        const newAlert = generateRandomAlert();
        if (newAlert) {
          listeners.forEach(cb => cb(newAlert));
        }
      }, 3000);
    }
  },
  
  unsubscribe(callback) {
    listeners = listeners.filter(cb => cb !== callback);
    
    // Clear interval if no more subscribers
    if (listeners.length === 0 && simulationInterval) {
      clearInterval(simulationInterval);
      simulationInterval = null;
    }
  }
};
