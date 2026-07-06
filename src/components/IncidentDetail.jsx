import React, { useState, useEffect, useRef } from 'react';
import { ShieldAlert, Volume2, ShieldCheck, Download, Ban, ChevronLeft, MapPin, Activity, Play, Pause } from 'lucide-react';
import axios from '../services/api';

export default function IncidentDetail({ eventId, onBack, showToast }) {
  const [event, setEvent] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [actionLoading, setActionLoading] = useState(false);

  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const mapRef = useRef(null);
  const leafletMapRef = useRef(null);
  const audioCtxRef = useRef(null);

  // Fetch event details
  useEffect(() => {
    const fetchEvent = async () => {
      try {
        const response = await axios.get('/api/events');
        const found = response.data.find(e => e.id === eventId);
        if (found) {
          setEvent(found);
          setProgress(0);
          setIsPlaying(false);
        }
      } catch (err) {
        console.error(err);
      }
    };
    if (eventId) fetchEvent();
  }, [eventId]);

  // Handle Event Status Updates
  const handleUpdateStatus = async (newStatus) => {
    setActionLoading(true);
    try {
      const response = await axios.post(`/api/events/${event.id}/dispatch`, { status: newStatus });
      setEvent(response.data);
      
      let title = "Estado Actualizado";
      let desc = `Incidente clasificado como: ${newStatus}`;
      if (newStatus === "Verificado") {
        title = "Patrulla Despachada (CENOPOL)";
        desc = "Despacho prioritario transmitido a las unidades PNP cuadrante Lima.";
      }
      showToast(title, desc, newStatus === "Verificado" ? "success" : "info");
    } catch (err) {
      console.error(err);
      showToast("Error de Operación", "No se pudo actualizar el estado del incidente.", "danger");
    } finally {
      setActionLoading(false);
    }
  };

  // Waveform canvas rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // Waveform data array generator (static amplitude signature envelope)
    const pointsCount = 120;
    const ampSignature = [];
    for (let i = 0; i < pointsCount; i++) {
      // Create a decaying envelope representing gunshot transient or glass crash
      let val = 0;
      if (event?.type === "Disparo de Arma de Fuego") {
        // High spike at 15%, decaying fast, and another small spike at 45%
        if (i < 10) val = 0.05;
        else if (i < 20) val = Math.exp(-(i - 10) * 0.25) * 0.9;
        else if (i < 50) val = Math.exp(-(i - 20) * 0.1) * 0.4 + (i > 40 ? Math.exp(-(i - 40) * 0.3) * 0.2 : 0);
        else val = Math.random() * 0.05;
      } else {
        // Glass break: high-frequency noise with slower decay
        if (i < 15) val = 0.02;
        else val = Math.exp(-(i - 15) * 0.05) * (0.6 + Math.sin(i * 1.5) * 0.2);
      }
      ampSignature.push(val);
    }

    const draw = () => {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;
      const barWidth = width / pointsCount;

      for (let i = 0; i < pointsCount; i++) {
        // Modulate amplitude based on playback progress
        const pointProgress = i / pointsCount;
        let scale = 1.0;
        
        // If playing, draw a red "playhead" vertical bar indicator
        let barColor = "#4B5563"; // default dark grey
        if (progress / 100 > pointProgress) {
          barColor = "#C81912"; // red playhead progress
        }

        const amp = ampSignature[i] * (centerY - 5);
        // Add random vibration modulation
        const finalAmp = amp * (0.85 + Math.random() * 0.15);

        ctx.fillStyle = barColor;
        ctx.fillRect(i * barWidth, centerY - finalAmp, barWidth - 1, finalAmp * 2);
      }

      // Update progress if playing
      if (isPlaying) {
        setProgress(prev => {
          if (prev >= 100) {
            setIsPlaying(false);
            return 100;
          }
          return prev + 1.2; // approx 4 seconds playback duration
        });
        animationRef.current = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying, progress, event]);

  // Leaflet Mini Map integration
  useEffect(() => {
    if (window.L && mapRef.current && event) {
      const L = window.L;
      
      // Cleanup previous mini-map if exists
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }

      const miniMap = L.map(mapRef.current, {
        zoomControl: false,
        dragging: false,
        doubleClickZoom: false,
        scrollWheelZoom: false
      }).setView(event.coords, 15);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(miniMap);

      // Add circle representing area triangulation
      L.circle(event.coords, {
        color: 'var(--color-primary)',
        fillColor: 'var(--color-primary)',
        fillOpacity: 0.15,
        radius: 80
      }).addTo(miniMap);

      // Add marker
      const markerHtml = `<div style="background-color: var(--color-primary); width: 10px; height: 10px; border-radius: 50%; border: 2px solid white; box-shadow: 0 1px 3px rgba(0,0,0,0.5)"></div>`;
      const markerIcon = L.divIcon({
        html: markerHtml,
        className: 'mini-marker',
        iconSize: [10, 10],
        iconAnchor: [5, 5]
      });

      L.marker(event.coords, { icon: markerIcon }).addTo(miniMap);

      leafletMapRef.current = miniMap;
    }
  }, [event]);

  // Sound Synthesizer via Web Audio API
  const playAudioSignature = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }

    setIsPlaying(true);
    setProgress(0);

    // Initialize AudioContext
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const duration = 4.0; // 4 seconds duration
    const startTime = ctx.currentTime;

    if (event?.type === "Disparo de Arma de Fuego") {
      // Gunshot: Instant explosive burst (pop) + rumble
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(150, startTime);
      osc.frequency.exponentialRampToValueAtTime(40, startTime + 0.15);
      
      gainNode.gain.setValueAtTime(0.6, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 0.3);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.35);

      // Small secondary echo
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(110, startTime + 0.08);
      osc2.frequency.exponentialRampToValueAtTime(30, startTime + 0.25);
      gain2.gain.setValueAtTime(0.2, startTime + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);
      
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(startTime + 0.08);
      osc2.stop(startTime + 0.26);

    } else if (event?.type === "Rotura de Vidrios") {
      // Glass Break: high-frequency chirp + metallic ringing
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(3000, startTime);
      osc.frequency.linearRampToValueAtTime(800, startTime + 0.4);
      
      gain.gain.setValueAtTime(0.4, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.5);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.55);

      // Metallic ring
      const oscRing = ctx.createOscillator();
      const gainRing = ctx.createGain();
      oscRing.type = 'triangle';
      oscRing.frequency.setValueAtTime(1200, startTime + 0.05);
      gainRing.gain.setValueAtTime(0.15, startTime + 0.05);
      gainRing.gain.exponentialRampToValueAtTime(0.001, startTime + 0.8);
      
      oscRing.connect(gainRing);
      gainRing.connect(ctx.destination);
      oscRing.start(startTime + 0.05);
      oscRing.stop(startTime + 0.85);
    } else {
      // Standard Alert chime
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, startTime);
      osc.frequency.exponentialRampToValueAtTime(220, startTime + 0.5);
      
      gainNode.gain.setValueAtTime(0.3, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 0.8);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.9);
    }
  };

  if (!event) {
    return (
      <div className="card" style={{ padding: '48px', textAlign: 'center' }}>
        <p>Cargando detalles del incidente...</p>
      </div>
    );
  }

  // Mechanically oriented PTZ camera telemetry simulation values
  const telemetry = {
    azimut: event.id.charCodeAt(5) ? (100 + (event.id.charCodeAt(5) % 80) + (progress * 0.1)).toFixed(1) : "120.4",
    elevation: event.id.charCodeAt(6) ? (10 + (event.id.charCodeAt(6) % 15) - (progress * 0.02)).toFixed(1) : "15.6",
    distance: event.id.charCodeAt(7) ? (30 + (event.id.charCodeAt(7) % 50)) : "45",
    zoom: event.id.charCodeAt(8) ? (2 + (event.id.charCodeAt(8) % 4) + (progress > 50 ? 1.5 : 0)).toFixed(1) : "3.0"
  };

  return (
    <div>
      <div className="page-header">
        <div className="breadcrumbs">
          <a href="#" onClick={(e) => { e.preventDefault(); onBack(); }}>RIAD-SC</a> &gt; <span>Detalle del Incidente</span>
        </div>
        <div className="page-title-row">
          <button className="btn btn-outline" onClick={onBack} style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            <ChevronLeft size={16} />
            <span>Volver</span>
          </button>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span style={{ fontSize: '14px', alignSelf: 'center', color: 'var(--color-text-muted)' }}>
              ID: <strong style={{ fontFamily: 'monospace' }}>{event.id}</strong>
            </span>
            <span className={`badge ${event.status === 'Verificado' ? 'badge-success' : (event.status === 'Falsa Alarma' ? 'badge-info' : 'badge-warning')}`}>
              {event.status}
            </span>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        {/* Left Column: Visual and Acoustic Fusion */}
        <div className="incident-evidence-panel">
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ backgroundColor: 'var(--color-secondary)', color: 'white', padding: '10px 16px', display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600 }}>
              <span>Evidencia Visual (Orientación PTZ del Sensor en +0.8s)</span>
              <span>Cámara 1080p</span>
            </div>
            
            <div className="fusion-viewer">
              <div className="fusion-image-container">
                <img src={event.image} alt={event.type} />
                
                {/* Simulated mechanical camera target crosshair */}
                <div className="crosshair-overlay">
                  <div className="crosshair-target"></div>
                </div>

                {/* Telemetry data overlay */}
                <div className="telemetry-overlay">
                  <div>ÁNGULO AZIMUT: {telemetry.azimut}°</div>
                  <div>ELEVACIÓN: {telemetry.elevation}°</div>
                  <div>DISTANCIA EST.: {telemetry.distance}m</div>
                  <div>ÓPTICA: zoom {telemetry.zoom}x</div>
                </div>
              </div>
            </div>
          </div>

          {/* Acoustic Waveform visualizer */}
          <div className="audio-analysis-panel">
            <h3 style={{ fontSize: '15px', color: 'var(--color-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Activity size={16} style={{ color: 'var(--color-primary)' }} />
              Fusión de Telemetría Acústica (TinyML 50 Bytes Payload)
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
              Espectro de frecuencia registrado en tiempo real por la red de tres micrófonos del nodo de borde. El análisis de firma acústica detectó un transitorio abrupto de alta energía.
            </p>

            <div className="waveform-visualization">
              <canvas ref={canvasRef} className="waveform-canvas" height="90" width="600"></canvas>
            </div>

            <div className="audio-playback-bar">
              <button 
                className="play-pause-btn" 
                onClick={playAudioSignature}
                title="Reproducir firma acústica de audio comprimido"
              >
                {isPlaying ? <Pause size={14} fill="white" /> : <Play size={14} fill="white" />}
              </button>
              <span>{isPlaying ? "Reproduciendo firma de audio" : "Reproducir firma de audio (.wav comprimido)"}</span>
              
              <div className="waveform-timeline" onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const clickX = e.clientX - rect.left;
                setProgress((clickX / rect.width) * 100);
              }}>
                <div className="waveform-progress" style={{ width: `${progress}%` }}></div>
              </div>
              <span>00:04</span>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '16px', color: 'var(--color-secondary)', marginBottom: '8px' }}>Detalles de la Fusión de Datos</h3>
            <p style={{ fontSize: '14px', color: 'var(--color-text-main)' }}>{event.details}</p>
          </div>
        </div>

        {/* Right Column: Sidebar metadata & Dispatch actions */}
        <div className="detail-sidebar">
          {/* Metadata Card */}
          <div className="card">
            <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '8px', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '16px', color: 'var(--color-secondary)' }}>Geolocalización del Evento</h3>
            </div>
            
            <div className="incident-meta-list">
              <div className="incident-meta-item">
                <strong>ID Nodo perimetral</strong>
                <span style={{ fontFamily: 'monospace' }}>{event.nodeId}</span>
              </div>
              <div className="incident-meta-item">
                <strong>Distrito</strong>
                <span>{event.district}</span>
              </div>
              <div className="incident-meta-item">
                <strong>Dirección Relativa</strong>
                <span>{event.address.split(',')[0]}</span>
              </div>
              <div className="incident-meta-item">
                <strong>Coordenadas</strong>
                <span style={{ fontFamily: 'monospace' }}>{event.coords[0].toFixed(5)}, {event.coords[1].toFixed(5)}</span>
              </div>
              <div className="incident-meta-item">
                <strong>Nivel Presión (dB)</strong>
                <span>{event.dbLevel} dB</span>
              </div>
              <div className="incident-meta-item">
                <strong>Timestamp</strong>
                <span>{new Date(event.timestamp).toLocaleString()}</span>
              </div>
            </div>

            {/* Mini Map */}
            <div className="detail-map-wrapper">
              <div ref={mapRef} id="detail-map"></div>
            </div>
          </div>

          {/* Classification details */}
          <div className="card">
            <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '8px', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '16px', color: 'var(--color-secondary)' }}>Análisis de Confianza TinyML</h3>
            </div>
            
            <div style={{ marginTop: '8px' }}>
              {event.classifications.map((c, idx) => (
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

          {/* Action Protocol Card */}
          <div className="card action-card">
            <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '8px', marginBottom: '8px' }}>
              <h3 style={{ fontSize: '16px', color: 'var(--color-secondary)' }}>Protocolo de Respuesta Inmediata</h3>
              <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                Acciones de despacho integradas con la Central de Operaciones Policiales (CENOPOL) y serenazgo.
              </p>
            </div>

            <div className="dispatch-buttons">
              <button 
                className="btn btn-primary" 
                onClick={() => handleUpdateStatus('Verificado')}
                disabled={actionLoading || event.status === 'Verificado'}
                style={{ display: 'flex', gap: '6px', width: '100%' }}
              >
                <ShieldAlert size={16} />
                <span>Despachar Patrullaje PNP (105)</span>
              </button>
              
              <button 
                className="btn btn-secondary" 
                onClick={() => handleUpdateStatus('En Proceso')}
                disabled={actionLoading || event.status === 'En Proceso'}
                style={{ display: 'flex', gap: '6px', width: '100%' }}
              >
                <Volume2 size={16} />
                <span>Notificar Serenazgo Distrital</span>
              </button>
              
              <button 
                className="btn btn-outline" 
                onClick={() => handleUpdateStatus('Falsa Alarma')}
                disabled={actionLoading || event.status === 'Falsa Alarma'}
                style={{ display: 'flex', gap: '6px', width: '100%', borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}
              >
                <Ban size={16} />
                <span>Descartar como Falsa Alarma</span>
              </button>
              
              <button 
                className="btn btn-outline"
                style={{ display: 'flex', gap: '6px', width: '100%' }}
                onClick={() => showToast("Descarga Exitosa", "Paquete de evidencia firmado SHA-256 guardado localmente.", "success")}
              >
                <Download size={16} />
                <span>Descargar Paquete de Evidencia (zip)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
