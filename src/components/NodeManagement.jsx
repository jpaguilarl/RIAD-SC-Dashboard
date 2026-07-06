import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck, ShieldAlert, MapPin, X, AlertTriangle } from 'lucide-react';
import axios from '../services/api';

export default function NodeManagement({ userRole, showToast, onCertRevoked }) {
  const [nodes, setNodes] = useState([]);
  const [activeLocateNode, setActiveLocateNode] = useState(null);
  const [activeRevokeNode, setActiveRevokeNode] = useState(null);
  const [revokeReason, setRevokeReason] = useState('sabotaje');
  const [loading, setLoading] = useState(false);

  const modalMapRef = useRef(null);
  const leafletModalMapRef = useRef(null);

  // Fetch nodes
  const fetchNodes = async () => {
    try {
      const response = await axios.get('/api/nodes');
      setNodes(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchNodes();
  }, []);

  // Handle certificate revocation
  const handleRevokeConfirm = async () => {
    if (!activeRevokeNode) return;
    setLoading(true);
    try {
      const response = await axios.post(`/api/nodes/${activeRevokeNode.id}/revoke`, { reason: revokeReason });
      
      // Update local nodes list
      setNodes(prev => prev.map(n => n.id === activeRevokeNode.id ? response.data : n));
      
      showToast(
        "Certificado Revocado",
        `El certificado X.509 del nodo ${activeRevokeNode.id} fue revocado y añadido a la CRL. Conexión rechazada.`,
        "danger"
      );
      
      // Notify parent to log CRL event in Federated Learning console
      onCertRevoked(activeRevokeNode.id, revokeReason);
      
      setActiveRevokeNode(null);
    } catch (err) {
      console.error(err);
      showToast("Error de Operación", "No se pudo revocar el certificado del nodo.", "danger");
    } finally {
      setLoading(false);
    }
  };

  // Initialize Modal Map when activeLocateNode is set
  useEffect(() => {
    if (activeLocateNode && window.L) {
      // Small timeout to allow Modal DOM rendering to complete first
      const timer = setTimeout(() => {
        if (!modalMapRef.current) return;
        const L = window.L;

        if (leafletModalMapRef.current) {
          leafletModalMapRef.current.remove();
          leafletModalMapRef.current = null;
        }

        const map = L.map(modalMapRef.current).setView(activeLocateNode.coords, 16);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap'
        }).addTo(map);

        L.marker(activeLocateNode.coords)
          .bindPopup(`<b>${activeLocateNode.id}</b><br>${activeLocateNode.address}`)
          .addTo(map)
          .openPopup();

        leafletModalMapRef.current = map;
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [activeLocateNode]);

  return (
    <div>
      <div className="page-header">
        <div className="breadcrumbs">
          <a href="#">RIAD-SC</a> &gt; <span>Gestión de Nodos</span>
        </div>
        <div className="page-title-row">
          <h2>Gestión de Nodos Perimetrales (TinyML)</h2>
          <span style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>
            Total Nodos: <strong>{nodes.length}</strong> | Activos: <strong>{nodes.filter(n => n.connection === 'Online').length}</strong>
          </span>
        </div>
      </div>

      <div className="nodes-grid">
        {nodes.map(node => {
          let cardStatusClass = "status-offline";
          if (node.connection === "Online") cardStatusClass = "status-online";
          if (node.certStatus === "Revoked") cardStatusClass = "status-revoked";

          return (
            <div key={node.id} className={`card node-card ${cardStatusClass}`}>
              <div className="node-card-header">
                <div>
                  <h3 className="node-card-title">{node.id}</h3>
                  <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontFamily: 'monospace' }}>
                    {node.district}
                  </span>
                </div>
                <span className={`node-status-badge ${
                  node.connection === 'Online' ? 'status-online-badge' : (node.connection === 'Offline' ? 'status-offline-badge' : 'status-revoked-badge')
                }`}>
                  {node.connection}
                </span>
              </div>

              <div style={{ fontSize: '13px', marginBottom: '12px' }}>
                <MapPin size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle', color: 'var(--color-text-muted)' }} />
                <span style={{ verticalAlign: 'middle' }}>{node.address.split(',')[0]}</span>
              </div>

              {/* Sensor Health Monitoring */}
              <div className="node-sensor-status">
                <div className="sensor-item">
                  <span className={`sensor-dot ${node.certStatus === 'Revoked' ? 'disabled' : (node.mic1 === 'OK' ? 'ok' : 'fail')}`}></span>
                  <span>Micrófono 1</span>
                </div>
                <div className="sensor-item">
                  <span className={`sensor-dot ${node.certStatus === 'Revoked' ? 'disabled' : (node.mic2 === 'OK' ? 'ok' : 'fail')}`}></span>
                  <span>Micrófono 2</span>
                </div>
                <div className="sensor-item">
                  <span className={`sensor-dot ${node.certStatus === 'Revoked' ? 'disabled' : (node.mic3 === 'OK' ? 'ok' : 'fail')}`}></span>
                  <span>Micrófono 3</span>
                </div>
                <div className="sensor-item">
                  <span className={`sensor-dot ${node.certStatus === 'Revoked' ? 'disabled' : (node.camera === 'OK' ? 'ok' : 'fail')}`}></span>
                  <span>Cámara PTZ</span>
                </div>
              </div>

              <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '16px' }}>
                Conexión IoT: <strong style={{ color: node.certStatus === 'Revoked' ? 'var(--color-danger)' : 'var(--color-text-main)' }}>
                  {node.certStatus === 'Revoked' ? 'Rechazada (CRL)' : 'TLS 1.2 / mTLS'}
                </strong>
              </div>

              <div className="node-card-footer">
                <button 
                  className="btn btn-outline" 
                  disabled={node.certStatus === 'Revoked'}
                  onClick={() => setActiveLocateNode(node)}
                >
                  Localizar
                </button>
                <button 
                  className="btn btn-danger"
                  style={{ display: node.certStatus === 'Revoked' ? 'none' : 'block' }}
                  disabled={userRole !== 'administrador'}
                  onClick={() => setActiveRevokeNode(node)}
                  title={userRole !== 'administrador' ? 'Requiere rol Administrador' : 'Revocar certificado'}
                >
                  Revocar Cert
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Locate Map Modal */}
      {activeLocateNode && (
        <div className="modal-overlay active">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Ubicación GPS: {activeLocateNode.id}</h3>
              <button className="modal-close-btn" onClick={() => setActiveLocateNode(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '14px', marginBottom: '8px', color: 'var(--color-text-muted)' }}>
                Dirección Física: {activeLocateNode.address}
              </p>
              <div ref={modalMapRef} id="node-locate-map"></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setActiveLocateNode(null)}>
                Cerrar Mapa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke Certificate Modal */}
      {activeRevokeNode && (
        <div className="modal-overlay active">
          <div className="modal-content modal-content-danger">
            <div className="modal-header">
              <h3 style={{ color: 'var(--color-danger)', display: 'flex', gap: '6px', alignItems: 'center' }}>
                <AlertTriangle size={20} />
                Confirmar Revocación X.509
              </h3>
              <button className="modal-close-btn" onClick={() => setActiveRevokeNode(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body" style={{ fontSize: '14px' }}>
              <p style={{ marginBottom: '12px' }}>
                Está a punto de revocar permanentemente el certificado digital X.509 del nodo de borde <strong>{activeRevokeNode.id}</strong>.
              </p>
              <div style={{ backgroundColor: '#FFF5F5', padding: '12px', borderLeft: '4px solid var(--color-danger)', borderRadius: '4px', marginBottom: '16px' }}>
                <strong>ADVERTENCIA:</strong> Esta acción agregará la clave pública del nodo a la Lista de Revocación de Certificados (CRL). El nodo perderá acceso al Broker MQTT y a las APIs HTTP de manera irreversible.
              </div>

              <div className="form-group">
                <label htmlFor="revoke-reason">Razón de la Revocación</label>
                <select 
                  id="revoke-reason" 
                  className="form-input" 
                  style={{ height: '42px' }}
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                >
                  <option value="Compromiso Físico / Sabotaje Detectado">Compromiso Físico / Sabotaje Detectado</option>
                  <option value="Falla Técnica Recurrente de Hardware">Falla Técnica Recurrente de Hardware</option>
                  <option value="Reemplazo Planificado de Dispositivo">Reemplazo Planificado de Dispositivo</option>
                  <option value="Robo / Pérdida del Nodo">Robo / Pérdida del Nodo</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setActiveRevokeNode(null)} disabled={loading}>
                Cancelar
              </button>
              <button className="btn btn-danger" onClick={handleRevokeConfirm} disabled={loading}>
                {loading ? "Revocando..." : "Revocar Certificado Permanentemente"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
