import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, SlidersHorizontal, Eye } from 'lucide-react';

export default function EventHistory({ events, onSelectEvent }) {
  const [districtFilter, setDistrictFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [minConfidence, setMinConfidence] = useState(0);

  const mapRef = useRef(null);
  const leafletMapRef = useRef(null);
  const markersLayerRef = useRef(null);

  // Filter events
  const filteredEvents = events.filter(event => {
    const matchesDistrict = districtFilter === '' || event.district.toLowerCase() === districtFilter.toLowerCase();
    const matchesType = typeFilter === '' || event.type.toLowerCase().includes(typeFilter.toLowerCase());
    const matchesConfidence = event.confidence >= minConfidence;
    return matchesDistrict && matchesType && matchesConfidence;
  });

  // Initialize Map
  useEffect(() => {
    if (window.L && mapRef.current && !leafletMapRef.current) {
      // Centered on Lima Metropolitana
      const L = window.L;
      const map = L.map(mapRef.current).setView([-12.0950, -77.0250], 12.5);
      
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);

      leafletMapRef.current = map;
      markersLayerRef.current = L.layerGroup().addTo(map);
    }

    return () => {
      // No cleanup to keep it simple, or we can keep it alive
    };
  }, []);

  // Update Markers
  useEffect(() => {
    if (window.L && leafletMapRef.current && markersLayerRef.current) {
      const L = window.L;
      markersLayerRef.current.clearLayers();

      filteredEvents.forEach(event => {
        let color = '#F59E0B'; // In Process (Warning)
        if (event.status === 'Verificado') color = '#10B981'; // Verified (Success)
        if (event.status === 'Falsa Alarma') color = '#3B82F6'; // False Alarm (Info)

        const markerHtml = `
          <div style="
            background-color: ${color}; 
            width: 14px; 
            height: 14px; 
            border-radius: 50%; 
            border: 2px solid #fff; 
            box-shadow: 0 2px 5px rgba(0,0,0,0.4);
            animation: pulse-marker 2s infinite;
          "></div>
        `;

        const customIcon = L.divIcon({
          html: markerHtml,
          className: 'custom-map-marker',
          iconSize: [14, 14],
          iconAnchor: [7, 7]
        });

        const marker = L.marker(event.coords, { icon: customIcon })
          .bindPopup(`
            <div style="font-family: 'Public Sans', sans-serif; font-size: 13px; line-height:1.4;">
              <strong style="color:var(--color-secondary);">${event.type}</strong><br>
              <b>Distrito:</b> ${event.district}<br>
              <b>Nivel:</b> ${event.dbLevel} dB | <b>Conf:</b> ${event.confidence}%<br>
              <b>Estado:</b> ${event.status}<br>
              <button 
                onclick="window.dispatchReactEvent('${event.id}')"
                style="
                  margin-top: 8px; 
                  background: var(--color-primary); 
                  color: white; 
                  border: none; 
                  padding: 4px 8px; 
                  font-size: 11px; 
                  font-weight: 600;
                  border-radius: 3px; 
                  cursor: pointer;
                  width: 100%;
                "
              >
                Ver Detalle del Incidente
              </button>
            </div>
          `);
        
        markersLayerRef.current.addLayer(marker);
      });
    }
  }, [filteredEvents]);

  // Set global handler for leaflet popup buttons
  useEffect(() => {
    window.dispatchReactEvent = (id) => {
      onSelectEvent(id);
    };
    return () => {
      delete window.dispatchReactEvent;
    };
  }, [onSelectEvent]);

  return (
    <div>
      <div className="page-header">
        <div className="breadcrumbs">
          <a href="#">RIAD-SC</a> &gt; <span>Historial de Eventos</span>
        </div>
        <div className="page-title-row">
          <h2>Historial y Registro de Eventos</h2>
        </div>
      </div>

      {/* Filter panel */}
      <div className="filter-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', borderBottom: '1px solid var(--color-border)', paddingBottom: '8px' }}>
          <SlidersHorizontal size={16} style={{ color: 'var(--color-secondary)' }} />
          <h3 style={{ fontSize: '14px', margin: 0 }}>Criterios de Filtrado y Búsqueda</h3>
        </div>
        <div className="filter-grid">
          <div className="filter-group">
            <label htmlFor="filter-district">Distrito de Lima</label>
            <select 
              id="filter-district" 
              className="form-input" 
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
            >
              <option value="">-- Todos los distritos --</option>
              <option value="Miraflores">Miraflores</option>
              <option value="San Isidro">San Isidro</option>
              <option value="Santiago de Surco">Santiago de Surco</option>
              <option value="Lince">Lince</option>
              <option value="Barranco">Barranco</option>
              <option value="Lima Cercado">Lima Cercado</option>
              <option value="La Victoria">La Victoria</option>
              <option value="San Borja">San Borja</option>
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="filter-type">Tipo de Anomalía</label>
            <select 
              id="filter-type" 
              className="form-input"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">-- Todos los tipos --</option>
              <option value="Disparo">Disparos de Arma de Fuego</option>
              <option value="Rotura">Rotura de Vidrios</option>
              <option value="Explosión">Explosiones</option>
              <option value="Gritos">Gritos de Auxilio</option>
            </select>
          </div>
          <div className="filter-group">
            <label htmlFor="filter-confidence">Confianza Mínima (TinyML: {minConfidence}%)</label>
            <input 
              type="range" 
              id="filter-confidence" 
              min="0" 
              max="100" 
              step="5" 
              className="form-input" 
              style={{ padding: 0 }}
              value={minConfidence}
              onChange={(e) => setMinConfidence(parseInt(e.target.value))}
            />
          </div>
        </div>
      </div>

      <div className="history-layout">
        {/* Map Container */}
        <div className="history-map-wrapper">
          <div ref={mapRef} id="history-map"></div>
        </div>

        {/* Table Results */}
        <div className="table-responsive">
          <table className="event-table">
            <thead>
              <tr>
                <th>ID Alerta</th>
                <th>Estampa Temporal</th>
                <th>Tipo de Evento</th>
                <th>Nodo Emisor</th>
                <th>Distrito</th>
                <th>Dirección Relativa</th>
                <th>Confianza ML</th>
                <th>Presión Acústica</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan="10" className="empty-state">
                    No se encontraron registros de eventos para los filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredEvents.map(e => {
                  const dateObj = new Date(e.timestamp);
                  const formattedDate = dateObj.toLocaleDateString() + ' ' + dateObj.toLocaleTimeString();
                  
                  return (
                    <tr key={e.id} onClick={() => onSelectEvent(e.id)}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{e.id}</td>
                      <td>{formattedDate}</td>
                      <td style={{ fontWeight: 700, color: 'var(--color-secondary)' }}>{e.type}</td>
                      <td style={{ fontFamily: 'monospace' }}>{e.nodeId}</td>
                      <td>{e.district}</td>
                      <td style={{ fontSize: '13px' }}>{e.address.split(',')[0]}</td>
                      <td>
                        <span className={`badge ${e.confidence >= 90 ? 'badge-danger' : 'badge-warning'}`} style={{ fontSize: '10px' }}>
                          {e.confidence}%
                        </span>
                      </td>
                      <td><strong>{e.dbLevel} dB</strong></td>
                      <td>
                        <span className={`badge ${e.status === 'Verificado' ? 'badge-success' : (e.status === 'Falsa Alarma' ? 'badge-info' : 'badge-warning')}`}>
                          {e.status}
                        </span>
                      </td>
                      <td>
                        <button className="btn btn-outline" style={{ padding: '4px 8px', display: 'flex', gap: '4px', alignItems: 'center' }}>
                          <Eye size={12} />
                          <span>Ver</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
