import axios from 'axios';

// Initial Mock Databases
const LIMA_DISTRICTS = {
  "MIRAFLORES": { name: "Miraflores", coords: [-12.1229, -77.0282] },
  "SAN_ISIDRO": { name: "San Isidro", coords: [-12.0976, -77.0350] },
  "SURCO": { name: "Santiago de Surco", coords: [-12.1416, -76.9786] },
  "LINCE": { name: "Lince", coords: [-12.0858, -77.0300] },
  "BARRANCO": { name: "Barranco", coords: [-12.1489, -77.0211] },
  "CERCADO": { name: "Lima Cercado", coords: [-12.0463, -77.0427] },
  "LA_VICTORIA": { name: "La Victoria", coords: [-12.0651, -77.0178] },
  "SAN_BORJA": { name: "San Borja", coords: [-12.1065, -76.9961] }
};

let MOCK_NODES = [
  {
    id: "RIAD-NODE-101",
    district: "Miraflores",
    coords: [-12.1215, -77.0290],
    address: "Av. José Pardo / Ca. Diagonal",
    mic1: "OK",
    mic2: "OK",
    mic3: "OK",
    camera: "OK",
    certStatus: "Active",
    connection: "Online"
  },
  {
    id: "RIAD-NODE-102",
    district: "San Isidro",
    coords: [-12.0958, -77.0335],
    address: "Av. Javier Prado / Av. Arequipa",
    mic1: "OK",
    mic2: "FAIL",
    mic3: "OK",
    camera: "OK",
    certStatus: "Active",
    connection: "Online"
  },
  {
    id: "RIAD-NODE-103",
    district: "Santiago de Surco",
    coords: [-12.1350, -76.9830],
    address: "Av. Primavera / Av. Encalada",
    mic1: "OK",
    mic2: "OK",
    mic3: "OK",
    camera: "OK",
    certStatus: "Active",
    connection: "Online"
  },
  {
    id: "RIAD-NODE-104",
    district: "Barranco",
    coords: [-12.1465, -77.0218],
    address: "Av. Pedro de Osma / Jr. 28 de Julio",
    mic1: "OK",
    mic2: "OK",
    mic3: "OK",
    camera: "FAIL",
    certStatus: "Active",
    connection: "Online"
  },
  {
    id: "RIAD-NODE-105",
    district: "Lima Cercado",
    coords: [-12.0485, -77.0410],
    address: "Jr. de la Unión / Av. Emancipación",
    mic1: "FAIL",
    mic2: "FAIL",
    mic3: "FAIL",
    camera: "FAIL",
    certStatus: "Revoked",
    connection: "Rechazado (mTLS Fail)"
  },
  {
    id: "RIAD-NODE-106",
    district: "Lince",
    coords: [-12.0835, -77.0290],
    address: "Av. Petit Thouars / Jr. Risso",
    mic1: "OK",
    mic2: "OK",
    mic3: "OK",
    camera: "OK",
    certStatus: "Active",
    connection: "Online"
  },
  {
    id: "RIAD-NODE-107",
    district: "La Victoria",
    coords: [-12.0620, -77.0160],
    address: "Av. Manco Cápac / Av. 28 de Julio",
    mic1: "OK",
    mic2: "OK",
    mic3: "OK",
    camera: "OK",
    certStatus: "Active",
    connection: "Offline"
  }
];

let MOCK_EVENTS = [
  {
    id: "EV-2026-0001",
    nodeId: "RIAD-NODE-101",
    timestamp: "2026-07-05T21:10:15Z",
    type: "Disparo de Arma de Fuego",
    district: "Miraflores",
    coords: [-12.1215, -77.0290],
    address: "Av. José Pardo 130, Miraflores",
    confidence: 96.8,
    dbLevel: 118,
    status: "Verificado",
    image: "assets/gunshot.png",
    classifications: [
      { label: "Disparo de Arma de Fuego", score: 96.8 },
      { label: "Pirotecnia / Cohete", score: 2.1 },
      { label: "Escape de Vehículo (Backfire)", score: 1.1 }
    ],
    details: "Doble impulso acústico transitorio característico de onda de choque por deflagración supersónica. La cámara PTZ orientada mecánicamente capturó evidencia visual a los +0.8s en la zona peatonal frente a farmacia."
  },
  {
    id: "EV-2026-0002",
    nodeId: "RIAD-NODE-106",
    timestamp: "2026-07-05T20:45:32Z",
    type: "Rotura de Vidrios",
    district: "Lince",
    coords: [-12.0835, -77.0290],
    address: "Jr. Risso 240, Lince",
    confidence: 88.5,
    dbLevel: 94,
    status: "En Proceso",
    image: "assets/glass_break.png",
    classifications: [
      { label: "Rotura de Vidrios", score: 88.5 },
      { label: "Colisión Vehicular", score: 7.2 },
      { label: "Ruido Metálico", score: 4.3 }
    ],
    details: "Señal de alta frecuencia con espectro amplio persistente compatible con cizallamiento y fractura de vidrio templado. Confirmado visualmente por la cámara en local comercial de venta de libros y periódicos."
  },
  {
    id: "EV-2026-0003",
    nodeId: "RIAD-NODE-103",
    timestamp: "2026-07-05T19:22:10Z",
    type: "Explosión",
    district: "Santiago de Surco",
    coords: [-12.1350, -76.9830],
    address: "Av. Primavera 680, Surco",
    confidence: 91.2,
    dbLevel: 125,
    status: "Verificado",
    image: "assets/gunshot.png",
    classifications: [
      { label: "Explosión", score: 91.2 },
      { label: "Disparo de Arma de Fuego", score: 6.4 },
      { label: "Escape de Vehículo", score: 2.4 }
    ],
    details: "Onda de presión de baja frecuencia detectada en los tres micrófonos perimetrales. Evidencia de destello visual y humo registrada por el nodo. Central de emergencias despachó unidad de bomberos."
  },
  {
    id: "EV-2026-0004",
    nodeId: "RIAD-NODE-102",
    timestamp: "2026-07-05T17:05:45Z",
    type: "Disparo de Arma de Fuego",
    district: "San Isidro",
    coords: [-12.0958, -77.0335],
    address: "Av. Javier Prado Este / Av. Arequipa, San Isidro",
    confidence: 94.5,
    dbLevel: 115,
    status: "Falsa Alarma",
    image: "assets/gunshot.png",
    classifications: [
      { label: "Escape de Vehículo (Backfire)", score: 48.9 },
      { label: "Disparo de Arma de Fuego", score: 45.6 },
      { label: "Pirotecnia", score: 5.5 }
    ],
    details: "Evento acústico descartado por operador tras inspección visual de la vía rápida. Corresponde a escape deficiente de un bus de transporte público."
  },
  {
    id: "EV-2026-0005",
    nodeId: "RIAD-NODE-104",
    timestamp: "2026-07-05T15:30:12Z",
    type: "Rotura de Vidrios",
    district: "Barranco",
    coords: [-12.1465, -77.0218],
    address: "Av. Pedro de Osma 180, Barranco",
    confidence: 79.4,
    dbLevel: 89,
    status: "Verificado",
    image: "assets/glass_break.png",
    classifications: [
      { label: "Rotura de Vidrios", score: 79.4 },
      { label: "Alarma Residencial", score: 12.1 },
      { label: "Ruido de Obra", score: 8.5 }
    ],
    details: "Alerta confirmada. El sensor óptico reporta ventana vandalizada en la planta baja del centro cultural. Se despachó patrullaje municipal integrado."
  },
  {
    id: "EV-2026-0006",
    nodeId: "RIAD-NODE-103",
    timestamp: "2026-07-05T11:15:00Z",
    type: "Gritos de Auxilio / Alboroto",
    district: "Santiago de Surco",
    coords: [-12.1360, -76.9810],
    address: "Ca. Monte Real / Av. Encalada, Surco",
    confidence: 82.1,
    dbLevel: 92,
    status: "Verificado",
    image: "assets/gunshot.png",
    classifications: [
      { label: "Gritos / Alboroto", score: 82.1 },
      { label: "Ladrido de Canes", score: 10.5 },
      { label: "Ruido Social", score: 7.4 }
    ],
    details: "Inferencia acústica de voz humana en tono de auxilio (alto pitch e inestabilidad armónica). Evidencia visual muestra altercado físico en la vía pública."
  }
];

// Helper to generate random street address based on district
function getRandomAddress(district) {
  const streets = {
    "Miraflores": ["Av. Larco 450", "Av. Benavides 1200", "Calle Shell 310", "Malecon de la Reserva 800"],
    "San Isidro": ["Av. Camino Real 390", "Av. Las Palmeras 200", "Calle Miguel Dasso 150", "Av. Coronel Portillo 450"],
    "Santiago de Surco": ["Av. Caminos del Inca 820", "Av. Velasco Astete 1400", "Calle Monte Umbroso 210"],
    "Lince": ["Av. Arequipa 1800", "Jr. Manuel Candamo 400", "Av. Canevaro 850", "Jr. Bernardo Alcedo 320"],
    "Barranco": ["Av. Grau 250", "Jr. Centenario 115", "Av. El Sol 410", "Calle Batalla de Junín 120"],
    "Lima Cercado": ["Jr. Carabaya 550", "Av. Tacna 320", "Jr. Lampa 210", "Av. Nicolás de Piérola 780"],
    "La Victoria": ["Av. Aviación 400", "Jr. Huamanga 900", "Av. Isabel La Católica 1100"],
    "San Borja": ["Av. San Borja Sur 600", "Av. Aviación 2800", "Av. Las Artes Norte 450"]
  };
  
  const list = streets[district] || ["Av. Principal 100"];
  return list[Math.floor(Math.random() * list.length)];
}

// Generate new random event representing WebSocket stream
export function generateRandomAlert() {
  const eventTypes = [
    { type: "Disparo de Arma de Fuego", image: "assets/gunshot.png", dbMin: 110, dbMax: 125, confMin: 88, confMax: 99 },
    { type: "Rotura de Vidrios", image: "assets/glass_break.png", dbMin: 85, dbMax: 100, confMin: 78, confMax: 95 },
    { type: "Explosión", image: "assets/gunshot.png", dbMin: 120, dbMax: 135, confMin: 90, confMax: 99 }
  ];
  
  const selectedType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
  
  // Pick an active node
  const activeNodes = MOCK_NODES.filter(n => n.certStatus === "Active" && n.connection === "Online");
  if (activeNodes.length === 0) return null;
  
  const node = activeNodes[Math.floor(Math.random() * activeNodes.length)];
  const confidence = parseFloat((Math.random() * (selectedType.confMax - selectedType.confMin) + selectedType.confMin).toFixed(1));
  const dbLevel = Math.floor(Math.random() * (selectedType.dbMax - selectedType.dbMin) + selectedType.dbMin);
  
  const latOffset = (Math.random() - 0.5) * 0.0015;
  const lngOffset = (Math.random() - 0.5) * 0.0015;
  const eventCoords = [node.coords[0] + latOffset, node.coords[1] + lngOffset];
  
  const eventId = `EV-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  
  const scores = [
    { label: selectedType.type, score: confidence },
    { label: selectedType.type === "Disparo de Arma de Fuego" ? "Escape de Vehículo" : "Ruido de Obra", score: parseFloat((Math.random() * (100 - confidence) * 0.6).toFixed(1)) },
    { label: "Pirotecnia", score: 0 }
  ];
  scores[2].score = parseFloat((100 - scores[0].score - scores[1].score).toFixed(1));
  scores.sort((a, b) => b.score - a.score);
  
  const newEvent = {
    id: eventId,
    nodeId: node.id,
    timestamp: new Date().toISOString(),
    type: selectedType.type,
    district: node.district,
    coords: eventCoords,
    address: getRandomAddress(node.district),
    confidence: confidence,
    dbLevel: dbLevel,
    status: "En Proceso",
    image: selectedType.image,
    classifications: scores,
    details: `Alerta en tiempo real generada mediante procesamiento TinyML local en nodo de borde ${node.id}. Fusión de datos completada tras recepción de evidencia de imagen vía HTTP POST. Confirmación de autenticidad mutua mTLS TLS 1.2 exitosa.`
  };
  
  // Prepend to mock local array
  MOCK_EVENTS.unshift(newEvent);
  return newEvent;
}

// Helper to safely parse JSON or return the object if already parsed
const getRequestData = (data) => {
  if (!data) return {};
  if (typeof data === 'object') return data;
  try {
    return JSON.parse(data);
  } catch (e) {
    return {};
  }
};

// Axios Request Interceptor for Mocking API calls
axios.interceptors.request.use((config) => {
  const url = config.url || '';
  
  if (url.startsWith('/api/')) {
    let responseData = null;
    let status = 200;
    
    // 1. POST /api/auth/login
    if (url === '/api/auth/login' && config.method === 'post') {
      const { username, role } = getRequestData(config.data);
      const mockPayload = {
        sub: username,
        role: role,
        iss: "riad-auth-server",
        exp: Math.floor(Date.now() / 1000) + (60 * 60)
      };
      const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." + btoa(JSON.stringify(mockPayload)) + ".signaturePlaceholder";
      
      responseData = {
        token,
        username: username.split('@')[0],
        role
      };
    }
    
    // 2. GET /api/events
    else if (url === '/api/events' && config.method === 'get') {
      responseData = [...MOCK_EVENTS];
    }
    
    // 3. POST /api/events/:id/dispatch
    else if (url.startsWith('/api/events/') && url.endsWith('/dispatch') && config.method === 'post') {
      const match = url.match(/\/api\/events\/(.+)\/dispatch/);
      const eventId = match ? match[1] : null;
      const { status: newStatus } = getRequestData(config.data);
      
      const event = MOCK_EVENTS.find(e => e.id === eventId);
      if (event) {
        event.status = newStatus;
        responseData = { ...event };
      } else {
        status = 404;
        responseData = { error: "Event not found" };
      }
    }
    
    // 4. GET /api/nodes
    else if (url === '/api/nodes' && config.method === 'get') {
      responseData = [...MOCK_NODES];
    }
    
    // 5. POST /api/nodes/:id/revoke
    else if (url.startsWith('/api/nodes/') && url.endsWith('/revoke') && config.method === 'post') {
      const match = url.match(/\/api\/nodes\/(.+)\/revoke/);
      const nodeId = match ? match[1] : null;
      const { reason } = getRequestData(config.data);
      
      const node = MOCK_NODES.find(n => n.id === nodeId);
      if (node) {
        node.certStatus = "Revoked";
        node.connection = "Rechazado (mTLS Fail)";
        node.mic1 = "FAIL";
        node.mic2 = "FAIL";
        node.mic3 = "FAIL";
        node.camera = "FAIL";
        responseData = { ...node, revokeReason: reason };
      } else {
        status = 404;
        responseData = { error: "Node not found" };
      }
    }
    
    // Trigger mock reject to intercept HTTP and return mock data in response block
    return Promise.reject({
      config,
      response: {
        data: responseData,
        status,
        statusText: status === 200 ? 'OK' : 'Error',
        headers: {},
        config
      }
    });
  }
  return config;
});

// Axios Response Interceptor
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    // If it's our mocked request, resolve it as a successful response
    if (error.config && error.config.url && error.config.url.startsWith('/api/') && error.response) {
      if (error.response.status >= 200 && error.response.status < 300) {
        return Promise.resolve(error.response);
      }
    }
    return Promise.reject(error);
  }
);

export default axios;
