import React, { useState } from 'react';
import { Shield, Lock, AlertTriangle } from 'lucide-react';
import axios from '../services/api';

export default function Login({ onLoginSuccess, showToast }) {
  const [username, setUsername] = useState('jaguilar@mininter.gob.pe');
  const [password, setPassword] = useState('seguridadRIAD2026');
  const [role, setRole] = useState('operador');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await axios.post('/api/auth/login', { username, password, role });
      const { token, username: resolvedUser, role: resolvedRole } = response.data;
      
      localStorage.setItem("riad_jwt_token", token);
      localStorage.setItem("riad_username", resolvedUser);
      localStorage.setItem("riad_role", resolvedRole);
      
      showToast(
        "Acceso Autorizado",
        `Token JWT generado para rol: ${resolvedRole.toUpperCase()}. Conexión mTLS cifrada.`,
        "success"
      );
      
      onLoginSuccess(resolvedUser, resolvedRole);
    } catch (err) {
      console.error(err);
      showToast("Error de Acceso", "Credenciales incorrectas o certificado de cliente inválido.", "danger");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div style={{ backgroundColor: 'var(--color-primary)', color: 'white', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
            <Shield size={32} style={{ alignSelf: 'center' }} />
          </div>
          <h2>Acceso del Operador</h2>
          <p style={{ fontSize: '14px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
            Ingreso seguro a la red de monitoreo acústico
          </p>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div className="mtls-badge">
            <Lock size={12} style={{ marginRight: '6px' }} />
            Certificado de Cliente mTLS Validado (Nginx Proxy)
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login-username">Usuario Gubernamental</label>
            <input 
              type="text" 
              id="login-username" 
              className="form-input" 
              placeholder="ej. jaguilar@mininter.gob.pe" 
              required 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="login-password">Contraseña</label>
            <input 
              type="password" 
              id="login-password" 
              className="form-input" 
              placeholder="••••••••••••" 
              required 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label htmlFor="login-role">Rol de Acceso Asignado (JWT Claim)</label>
            <select 
              id="login-role" 
              className="form-input" 
              style={{ height: '42px' }}
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="operador">Operador (Acceso y Despacho)</option>
              <option value="administrador">Administrador de Red (Control de Certificados)</option>
              <option value="nodo">Nodo Borde (Solo lectura/Simulaciones)</option>
            </select>
          </div>

          <div className="login-security-notice">
            <AlertTriangle size={14} style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '4px', color: 'var(--color-warning)' }} />
            <strong>Uso Restringido:</strong> Este portal es auditado bajo ley N° 30096. Las conexiones están encriptadas de extremo a extremo mediante HTTPS/WSS.
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '12px', fontSize: '16px' }}
            disabled={loading}
          >
            {loading ? 'Firmando JWT...' : 'Validar Credenciales y Firmar JWT'}
          </button>
        </form>
      </div>
    </section>
  );
}
