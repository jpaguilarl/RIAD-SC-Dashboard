import React, { useState, useEffect, useRef } from 'react';
import { Radio, LogOut, Bell, History, Settings, Share2 } from 'lucide-react';
import axios from './services/api';
import { websocketService } from './services/websocket';

// Component imports
import Login from './components/Login';
import RealTimeAlerts from './components/RealTimeAlerts';
import EventHistory from './components/EventHistory';
import NodeManagement from './components/NodeManagement';
import FederatedLearning from './components/FederatedLearning';
import IncidentDetail from './components/IncidentDetail';
import ToastContainer from './components/ToastContainer';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [userRole, setUserRole] = useState('operador');
  const [activeTab, setActiveTab] = useState('alerts'); // 'alerts', 'history', 'nodes', 'federated', 'detail'
  
  const [events, setEvents] = useState([]);
  const [selectedAlertId, setSelectedAlertId] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toasts, setToasts] = useState([]);
  
  const [flLogs, setFlLogs] = useState([
    { text: `[${new Date().toLocaleTimeString()}] [MQTT CONNECT] Servidor de agregación conectado al broker MQTT MQTTS://localhost:8883`, type: "system" },
    { text: `[${new Date().toLocaleTimeString()}] [CRL LOAD] Cargando Lista de Revocación de Certificados X.509 (1 cert cargado: RIAD-NODE-105)`, type: "system" },
    { text: `[${new Date().toLocaleTimeString()}] [mTLS INFERENCE] Alerta acústica verificada por nodo RIAD-NODE-101 en Miraflores`, type: "success" },
    { text: `[${new Date().toLocaleTimeString()}] [mTLS INFERENCE] Alerta acústica verificada por nodo RIAD-NODE-102 en San Isidro`, type: "success" }
  ]);

  // Load user session and initial data
  useEffect(() => {
    const savedToken = localStorage.getItem("riad_jwt_token");
    const savedUser = localStorage.getItem("riad_username");
    const savedRole = localStorage.getItem("riad_role");
    
    if (savedToken && savedUser && savedRole) {
      setUsername(savedUser);
      setUserRole(savedRole);
      setIsLoggedIn(true);
    }

    // Load initial events list via Axios
    const loadEvents = async () => {
      try {
        const response = await axios.get('/api/events');
        setEvents(response.data);
      } catch (err) {
        console.error(err);
      }
    };
    loadEvents();
  }, []);

  // Web Audio chime alarm for new incoming alerts
  const playAlertChime = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const startTime = audioCtx.currentTime;
      
      // High-pitched warning beep melody
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      const gain2 = audioCtx.createGain();
      
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(659.25, startTime); // E5
      osc1.frequency.setValueAtTime(880.00, startTime + 0.12); // A5
      gain1.gain.setValueAtTime(0.12, startTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, startTime + 0.45);
      
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.start(startTime);
      osc1.stop(startTime + 0.5);

      // Harmonized sub-beep
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(523.25, startTime); // C5
      osc2.frequency.setValueAtTime(698.46, startTime + 0.12); // F5
      gain2.gain.setValueAtTime(0.08, startTime);
      gain2.gain.exponentialRampToValueAtTime(0.001, startTime + 0.45);
      
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);
      osc2.start(startTime);
      osc2.stop(startTime + 0.5);
    } catch (e) {
      console.warn("AudioContext chime failed:", e);
    }
  };

  // Subscribe to live WebSocket alerts stream
  useEffect(() => {
    if (!isLoggedIn) return;

    const handleNewAlert = (alert) => {
      // Add new alert to events list
      setEvents(prev => [alert, ...prev]);
      
      // Play acoustic notification
      playAlertChime();
      
      // Show toast
      showToast(
        `ALERTA: ${alert.type.toUpperCase()}`,
        `Detección acústica en ${alert.district} (Conf: ${alert.confidence}%). Evidencia visual asociada.`,
        "danger",
        () => {
          setSelectedAlertId(alert.id);
          setActiveTab('detail');
        }
      );

      // Append logs to Federated dashboard
      setFlLogs(prev => [
        { text: `[${new Date().toLocaleTimeString()}] [mTLS INFERENCE] Alerta acústica verificada por nodo ${alert.nodeId} en ${alert.district}`, type: "success" },
        ...prev
      ]);
    };

    websocketService.subscribe(handleNewAlert);

    return () => {
      websocketService.unsubscribe(handleNewAlert);
    };
  }, [isLoggedIn, soundEnabled]);

  // Utility to push toasts
  const showToast = (title, description, type = 'danger', onClick = null) => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, title, description, type, onClick }]);
    
    // Automatically clear toast after 8 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 8000);
  };

  const handleCloseToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Handle manual logout
  const handleLogout = () => {
    localStorage.removeItem("riad_jwt_token");
    localStorage.removeItem("riad_username");
    localStorage.removeItem("riad_role");
    setIsLoggedIn(false);
    showToast("Sesión Cerrada", "Credenciales JWT revocadas localmente.", "info");
  };

  // Select alert and view its detail page
  const handleSelectEventDetails = (id) => {
    setSelectedAlertId(id);
    setActiveTab('detail');
  };

  // Handler for node certificate revocation callback (logs CRL event)
  const handleCertRevoked = (nodeId, reason) => {
    const timestamp = new Date().toLocaleTimeString();
    setFlLogs(prev => [
      { text: `[${timestamp}] [CRL UPDATE] Certificado X.509 del nodo ${nodeId} REVOCADO. Razón: ${reason}`, type: "system" },
      ...prev
    ]);
  };

  // Add custom log line from federated aggregation
  const handleAddFlLog = (text, logType) => {
    setFlLogs(prev => [{ text, type: logType }, ...prev]);
  };

  // Quick Dispatch helper
  const handleQuickDispatch = async (eventId, dispatchType) => {
    try {
      const response = await axios.post(`/api/events/${eventId}/dispatch`, { status: "Verificado" });
      setEvents(prev => prev.map(e => e.id === eventId ? response.data : e));
      showToast(
        "Patrulla Despachada (CENOPOL)", 
        "Despacho prioritario transmitido a las unidades de la Policía Nacional (105).", 
        "success"
      );
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <>

      {isLoggedIn && (
        <>
          {/* Main Navigation Header */}
          <header className="main-header" id="system-header">
            <div className="container">
              <h1>
                <Radio size={20} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                RIAD-SC 
                <span>Red de Inteligencia Acústica Distribuida</span>
              </h1>
              <div className="user-profile">
                <span>Conexión: <strong style={{ color: '#4ADE80', fontFamily: 'monospace' }}>MQTTS / mTLS 1.2</strong></span>
                <span className="role-tag" style={{ textTransform: 'capitalize' }}>{userRole}</span>
                <span>{username}</span>
                <button className="logout-btn" onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <LogOut size={12} />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            </div>
          </header>

          {/* Navigation Tabs Bar */}
          <nav className="nav-tabs-bar">
            <div className="container">
              <button 
                className={`tab-btn ${activeTab === 'alerts' || activeTab === 'detail' ? 'active' : ''}`}
                onClick={() => setActiveTab('alerts')}
              >
                <span className="live-indicator"></span>
                <Bell size={16} />
                <span>Alertas en Tiempo Real</span>
              </button>
              
              <button 
                className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
                onClick={() => setActiveTab('history')}
              >
                <History size={16} />
                <span>Historial de Eventos</span>
              </button>
              
              <button 
                className={`tab-btn ${activeTab === 'nodes' ? 'active' : ''}`}
                onClick={() => setActiveTab('nodes')}
              >
                <Settings size={16} />
                <span>Gestión de Nodos</span>
              </button>
              
              <button 
                className={`tab-btn ${activeTab === 'federated' ? 'active' : ''}`}
                onClick={() => setActiveTab('federated')}
              >
                <Share2 size={16} />
                <span>Aprendizaje Federado</span>
              </button>
            </div>
          </nav>
        </>
      )}

      {/* Main Workspace content */}
      <main className="app-content">
        <div className="container">
          {!isLoggedIn ? (
            <Login 
              onLoginSuccess={(user, role) => {
                setUsername(user);
                setUserRole(role);
                setIsLoggedIn(true);
              }}
              showToast={showToast}
            />
          ) : (
            <>
              {activeTab === 'alerts' && (
                <RealTimeAlerts 
                  events={events}
                  selectedAlertId={selectedAlertId}
                  onSelectAlert={setSelectedAlertId}
                  onShowFullDetails={handleSelectEventDetails}
                  soundEnabled={soundEnabled}
                  onToggleSound={() => setSoundEnabled(prev => !prev)}
                  onQuickDispatch={handleQuickDispatch}
                />
              )}

              {activeTab === 'history' && (
                <EventHistory 
                  events={events}
                  onSelectEvent={handleSelectEventDetails}
                />
              )}

              {activeTab === 'nodes' && (
                <NodeManagement 
                  userRole={userRole}
                  showToast={showToast}
                  onCertRevoked={handleCertRevoked}
                />
              )}

              {activeTab === 'federated' && (
                <FederatedLearning 
                  logs={flLogs}
                  onAddLog={handleAddFlLog}
                  showToast={showToast}
                />
              )}

              {activeTab === 'detail' && (
                <IncidentDetail 
                  eventId={selectedAlertId}
                  onBack={() => setActiveTab('alerts')}
                  showToast={showToast}
                />
              )}
            </>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer>
        <div className="container">
          <p>© 2026 Red de Inteligencia Acústica Distribuida - Sistema de Control (RIAD-SC)</p>
          <p style={{ fontSize: '11px', opacity: 0.8 }}>
            Desarrollado para la Policía Nacional del Perú y Gobiernos Locales de Lima Metropolitana. Conexiones cifradas TLS 1.2+.
          </p>
        </div>
      </footer>

      {/* Toast notifications */}
      <ToastContainer toasts={toasts} onCloseToast={handleCloseToast} />
    </>
  );
}
