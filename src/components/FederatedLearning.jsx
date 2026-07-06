import React, { useState } from 'react';
import { Cpu, RefreshCw, Terminal, CheckCircle } from 'lucide-react';

export default function FederatedLearning({ logs, onAddLog, showToast }) {
  const [epoch, setEpoch] = useState(42);
  const [precision, setPrecision] = useState(94.8);
  const [loading, setLoading] = useState(false);

  const handleForceAggregation = () => {
    setLoading(true);
    
    // Add start log
    const startTimestamp = new Date().toLocaleTimeString();
    onAddLog(`[${startTimestamp}] [MQTT TOPIC: riad/federated/weights] Iniciando agregación centralizada para la ronda ${epoch + 1}...`, "system");
    
    setTimeout(() => {
      const nextEpoch = epoch + 1;
      const nextPrecision = parseFloat((precision + (Math.random() * 0.4 - 0.1)).toFixed(1));
      
      setEpoch(nextEpoch);
      setPrecision(nextPrecision);
      setLoading(false);
      
      const endTimestamp = new Date().toLocaleTimeString();
      onAddLog(`[${endTimestamp}] [AGGREGATOR] Pesos consolidados con éxito en modelo global v2.${nextEpoch}. Precisión de clasificación: ${nextPrecision}%`, "success");
      onAddLog(`[${endTimestamp}] [MQTT PUBLISH] Modelo global optimizado distribuido a los nodos (riad/federated/global, retained: true)`, "success");
      
      showToast(
        "Agregación Completada",
        `Ronda federada ${nextEpoch} consolidada. Precisión actual: ${nextPrecision}%. Modelo redistribuido.`,
        "success"
      );
    }, 2000);
  };

  return (
    <div>
      <div className="page-header">
        <div className="breadcrumbs">
          <a href="#">RIAD-SC</a> &gt; <span>Aprendizaje Federado</span>
        </div>
        <div className="page-title-row">
          <h2>Pipeline de Aprendizaje Federado</h2>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span className="badge badge-success" style={{ padding: '6px 12px', borderRadius: '4px', textTransform: 'none', display: 'flex', gap: '4px', alignItems: 'center' }}>
              <CheckCircle size={12} />
              <span>Activo (MQTT Retained)</span>
            </span>
          </div>
        </div>
      </div>

      <div className="fl-grid">
        {/* Left Column: Stats & Control */}
        <div className="card">
          <h3 style={{ fontSize: '18px', color: 'var(--color-secondary)', marginBottom: '8px' }}>
            Monitoreo de Entrenamiento Distribuido
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--color-text-muted)', marginBottom: '24px' }}>
            Los nodos perimetrales entrenan localmente su capa clasificatoria TinyML sobre falsos positivos acústicos (por ejemplo, petardos o escapes de motor) y envían los pesos (weights) actualizados a la nube. El agregador central consolida los pesos y redistribuye la cabecera optimizada.
          </p>

          <div className="stats-grid" style={{ marginBottom: '24px' }}>
            <div className="stat-item">
              <div className="stat-label">Iteración Global</div>
              <div className="stat-number">Round {epoch}</div>
            </div>
            <div className="stat-item">
              <div className="stat-label">Nodos Contribuyentes</div>
              <div className="stat-number">4 / 5</div>
            </div>
            <div className="stat-item" style={{ marginTop: '16px' }}>
              <div className="stat-label">Precisión Global ML</div>
              <div className="stat-number">{precision}%</div>
            </div>
            <div className="stat-item" style={{ marginTop: '16px' }}>
              <div className="stat-label">Último Despliegue</div>
              <div className="stat-number" style={{ fontSize: '18px', padding: '10px 0' }}>Hace 2 horas</div>
            </div>
          </div>

          <button 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '12px', fontSize: '15px', display: 'flex', gap: '8px' }}
            disabled={loading}
            onClick={handleForceAggregation}
          >
            <RefreshCw size={16} className={loading ? 'spin-animation' : ''} />
            <span>{loading ? "Calculando Promedio de Pesos..." : "Forzar Agregación de Pesos Centralizada"}</span>
          </button>
        </div>

        {/* Right Column: Console logs */}
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <Terminal size={18} style={{ color: 'var(--color-secondary)' }} />
            <h3 style={{ fontSize: '18px', color: 'var(--color-secondary)' }}>Logs del Servidor de Agregación</h3>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--color-text-muted)', marginBottom: '12px' }}>
            Eventos en tiempo real del broker MQTT y la federación de pesos TinyML.
          </p>

          <div className="fl-log-container">
            {logs.map((log, idx) => {
              let logClass = "";
              if (log.type === "system") logClass = "system";
              if (log.type === "success") logClass = "success";
              
              return (
                <div key={idx} className={`fl-log-line ${logClass}`}>
                  {log.text}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <style>{`
        .spin-animation {
          animation: spin 1.5s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
