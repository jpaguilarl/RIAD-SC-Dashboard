import React from 'react';
import { Volume2, VolumeX, Bell, BellOff, MapPin, Activity, ExternalLink, ShieldAlert } from 'lucide-react';

export default function RealTimeAlerts({ 
  events, 
  selectedAlertId, 
  onSelectAlert, 
  onShowFullDetails, 
  soundEnabled, 
  onToggleSound,
  onQuickDispatch
}) {

  const liveEvents = events
    .filter(e => e.status === "En Proceso" || e.status === "Verificado")
    .slice(0, 10);

  const selectedEvent = events.find(e => e.id === selectedAlertId);

  return (
    <div>
      <div className="page-header">
        <div className="breadcrumbs">
          <a href="#">RIAD-SC</a> &gt; <span>Alertas en Tiempo Real</span>
        </div>
        <div className="page-title-row">
          <h2>Panel de Alertas en Tiempo Real</h2>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button className="btn btn-outline" onClick={onToggleSound}>
              {soundEnabled ? <Volume2 size={16} style={{ marginRight: '6px' }} /> : <VolumeX size={16} style={{ marginRight: '6px' }} />}
              <span>{soundEnabled ? "Sonido Habilitado" : "Sonido Silenciado"}</span>
            </button>
            <div className="websocket-indicator">
              <span className="ws-dot"></span>
              <span>WS Bridge Conectado</span>
            </div>
          </div>
        </div>
      </div>

      <div className="alerts-grid">
        {/* Left Column: Feed List */}
        <div>
          <div className="alert-feed-container">
            <div className="alert-feed-header">
              <h3 style={{ fontSize: '16px', color: 'var(--color-secondary)' }}>Transmisión en Vivo (MQTT)</h3>
              <span className="badge badge-danger">
                {liveEvents.filter(e => e.status === "En Proceso").length} Eventos Activos
              </span>
            </div>
            <div id="alerts-stream-list">
              {liveEvents.length === 0 ? (
                <div className="empty-state">
                  <BellOff size={48} style={{ color: 'var(--color-surface-dim)', marginBottom: '16px' }} />
                  <p>Esperando alertas acústicas de la red de nodos perimetrales...</p>
                </div>
              ) : (
                liveEvents.map(e => {
                  const isSelected = e.id === selectedAlertId ? "selected" : "";
                  const isUnread = e.status === "En Proceso" ? "unread" : "";
                  const dateStr = new Date(e.timestamp).toLocaleTimeString();
                  
                  return (
                    <div 
                      key={e.id}
                      className={`alert-item-card ${isSelected} ${isUnread}`} 
                      onClick={() => onSelectAlert(e.id)}
                    >
                      <div className="alert-card-meta">
                        <span>{e.nodeId}</span>
                        <span>{dateStr}</span>
                      </div>
                      <div className="alert-card-title">
                        <span>{e.type}</span>
                        <span className={`badge ${e.confidence >= 90 ? 'badge-danger' : 'badge-warning'}`} style={{ fontSize: '10px' }}>
                          {e.confidence}% ML
                        </span>
                      </div>
                      <div className="alert-card-location">
                        <MapPin size={12} style={{ color: 'var(--color-primary)', marginRight: '4px' }} />
                        <span>{e.district} - {e.address.split(',')[0]}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Selected Details Panel */}
        <div>
          <div className="card" style={{ minHeight: '500px', display: 'flex', flexDirection: 'column' }}>
            {!selectedEvent ? (
              <div className="empty-state" style={{ margin: 'auto' }}>
                <Activity size={64} style={{ color: 'var(--color-surface-dim)', marginBottom: '16px' }} />
                <h3 style={{ marginTop: '16px', marginBottom: '8px' }}>Ninguna alerta seleccionada</h3>
                <p style={{ fontSize: '14px' }}>
                  Seleccione una alerta entrante de la lista de la izquierda para ver la evidencia acústico-visual emparejada y ejecutar protocolos de respuesta.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', flexGrow: 1 }}>
                <div style={{ borderBottom: '2px solid var(--color-primary)', paddingBottom: '8px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ fontSize: '20px', color: 'var(--color-secondary)' }}>{selectedEvent.type}</h3>
                    <span style={{ fontSize: '12px', color: 'var(--color-text-muted)', fontFamily: 'monospace' }}>
                      ID ALERTA: {selectedEvent.id}
                    </span>
                  </div>
                  <span className={`badge ${selectedEvent.status === 'Verificado' ? 'badge-success' : (selectedEvent.status === 'Falsa Alarma' ? 'badge-info' : 'badge-warning')}`}>
                    {selectedEvent.status}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px', flex: 1 }}>
                  {/* Photo evidence */}
                  <div className="fusion-viewer">
                    <div style={{ backgroundColor: 'var(--color-secondary)', color: 'white', padding: '4px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
                      <span>EVIDENCIA FOTO (REST API)</span>
                      <span>NODO: {selectedEvent.nodeId}</span>
                    </div>
                    <div className="fusion-image-container" style={{ height: '220px' }}>
                      <img src={selectedEvent.image} alt="Fusión visual" />
                      <div className="crosshair-overlay">
                        <div className="crosshair-target" style={{ width: '50px', height: '50px' }}></div>
                      </div>
                    </div>
                  </div>

                  {/* Telemetry info */}
                  <div>
                    <h4 style={{ fontSize: '14px', marginBottom: '4px' }}>Información del Evento</h4>
                    <div className="incident-meta-list" style={{ marginTop: '4px' }}>
                      <div className="incident-meta-item">
                        <strong>Distrito / Dirección</strong>
                        <span>{selectedEvent.district} - {selectedEvent.address}</span>
                      </div>
                      <div className="incident-meta-item">
                        <strong>Energía Acústica</strong>
                        <span>{selectedEvent.dbLevel} dB (Crítico)</span>
                      </div>
                      <div className="incident-meta-item">
                        <strong>Estampa Temporal</strong>
                        <span>{new Date(selectedEvent.timestamp).toLocaleString()}</span>
                      </div>
                    </div>

                    <h4 style={{ fontSize: '14px', marginTop: '16px', marginBottom: '4px' }}>Clasificador TinyML</h4>
                    <div style={{ backgroundColor: 'var(--color-surface-muted)', padding: '8px', borderRadius: '4px' }}>
                      {selectedEvent.classifications.map((c, idx) => (
                        <div className="classification-bar-row" key={idx}>
                          <div className="classification-label">
                            <span>{c.label}</span>
                            <strong>{c.score}%</strong>
                          </div>
                          <div className="classification-bar-bg">
                            <div className="classification-bar-fill" style={{ width: `${c.score}%` }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: '24px', display: 'flex', gap: '8px' }}>
                  <button className="btn btn-primary" onClick={() => onShowFullDetails(selectedEvent.id)} style={{ flex: 1 }}>
                    <ExternalLink size={14} style={{ marginRight: '6px' }} />
                    Ver Pantalla Completa
                  </button>
                  <button 
                    className="btn btn-outline" 
                    title="Despachar PNP" 
                    onClick={() => onQuickDispatch(selectedEvent.id, 'policia')}
                  >
                    <ShieldAlert size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
