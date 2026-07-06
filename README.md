# RIAD-SC — Red de Inteligencia Acústica Distribuida

Sistema de Control para la red de nodos perimetrales de *Edge Computing* con *TinyML* desplegados en Lima Metropolitana. Detecta en tiempo real eventos acústicos anómalos (disparos, rotura de vidrios, explosiones), los valida mediante evidencia visual orientada mecánicamente y notifica a las autoridades.

## Arquitectura

```
┌─────────────────┐      ┌────────────────────────────────────────────┐
│  Nodos IoT      │      │              RIAD-SC Frontend              │
│  (TinyML +      │─────▶│  React + Vite · WebSocket · Leaflet       │
│   Cámara)       │      │  Panel de monitoreo, histórico, nodos,     │
└─────────────────┘      │  aprendizaje federado                      │
                         └────────────────┬───────────────────────────┘
                                          │ HTTP / WS
                         ┌────────────────▼───────────────────────────┐
                         │         Backend (Express.js)               │
                         │  API REST · Puente MQTT→WS · JWT Auth     │
                         └────────────────┬───────────────────────────┘
                                          │
         ┌────────────────────────────────┼────────────────────────────┐
         │              │                             │                │
   ┌─────▼─────┐  ┌──────▼──────┐  ┌────────────────▼──────┐  ┌──────▼──────┐
   │  Mosquitto │  │ PostgreSQL  │  │  S3 (Objetos)         │  │  Nginx      │
   │ (MQTTS)    │  │ + PostGIS   │  │  Imágenes / Video     │  │ TLS 1.2+    │
   └────────────┘  └─────────────┘  └───────────────────────┘  └─────────────┘
```

## Funcionalidades

- **Alertas en Tiempo Real** — Visualización de eventos acústicos entrantes vía WebSocket con notificaciones sonoras y toasts interactivos
- **Historial de Eventos** — Lista completa de incidentes con búsqueda y filtrado
- **Gestión de Nodos** — CRUD de nodos perimetrales, revocación de certificados X.509 (CRL), control de acceso por rol
- **Aprendizaje Federado** — Dashboard con logs en vivo del pipeline de agregación de pesos neuronales y distribución de cabecera clasificatoria actualizada vía MQTT
- **Detalle de Incidente** — Vista completa con mapa Leaflet, evidencia visual asociada y despacho de patrulla (CENOPOL)
- **Autenticación JWT** — Roles: nodo, operador, administrador
- **Diseño Institucional** — Sistema de diseño minimalista con paleta de colores patrios (rojo/blanco/azul), tipografía Public Sans

## Stack

| Capa          | Tecnología                           |
|---------------|--------------------------------------|
| Frontend      | React 19, Vite 8, React DOM 19       |
| Mapas         | Leaflet 1.9                          |
| Íconos        | Lucide React                         |
| HTTP Client   | Axios                                |
| Linter        | Oxlint                               |
| Timepo real   | WebSocket nativo (puente MQTT→WS)    |
| Diseño        | Public Sans, sistema de diseño propio |

## Requisitos

- Node.js >= 20
- npm >= 10

## Instalación

```bash
npm install
```

## Scripts disponibles

```bash
npm run dev       # Inicia servidor de desarrollo Vite (HMR)
npm run build     # Compila para producción
npm run preview   # Previsualiza el build de producción localmente
npm run lint      # Ejecuta Oxlint
```

## Variables de entorno

Copia el archivo de ejemplo y ajústalo:

```env
VITE_API_BASE_URL=http://localhost:3000/api
VITE_WS_URL=wss://localhost:3000/ws
```

## Estructura del proyecto

```
src/
├── App.jsx                 # Componente raíz con lógica de estado global
├── main.jsx                # Punto de entrada
├── App.css / index.css     # Estilos
├── assets/                 # Recursos estáticos
├── components/             # Componentes de la interfaz
│   ├── Login.jsx
│   ├── RealTimeAlerts.jsx
│   ├── EventHistory.jsx
│   ├── NodeManagement.jsx
│   ├── FederatedLearning.jsx
│   ├── IncidentDetail.jsx
│   └── ToastContainer.jsx
└── services/               # Conectividad
    ├── api.js              # Cliente Axios con interceptores JWT
    └── websocket.js        # Cliente WebSocket con suscripción/pub
```

## Licencia

Desarrollado para la Policía Nacional del Perú y Gobiernos Locales de Lima Metropolitana.
