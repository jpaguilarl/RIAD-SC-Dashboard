import React from 'react';
import * as Icons from 'lucide-react';

export default function ToastContainer({ toasts, onCloseToast }) {
  return (
    <div className="toast-container" id="toast-container">
      {toasts.map(toast => {
        let icon = "Bell";
        if (toast.type === "success") icon = "CheckCircle";
        if (toast.type === "info") icon = "Info";
        
        const LucideIcon = Icons[icon] || Icons.Bell;
        
        return (
          <div 
            key={toast.id}
            className="toast"
            style={{ borderLeftColor: toast.type === 'success' ? 'var(--color-success)' : (toast.type === 'info' ? 'var(--color-info)' : 'var(--color-primary)') }}
            onClick={() => toast.onClick && toast.onClick()}
          >
            <div className="toast-icon">
              <LucideIcon size={18} />
            </div>
            <div className="toast-body">
              <div className="toast-title">
                <span>{toast.title}</span>
                <span style={{ fontSize: '9px', opacity: 0.6 }}>AHORA</span>
              </div>
              <div className="toast-desc">{toast.description}</div>
            </div>
            <button 
              className="toast-close"
              onClick={(e) => {
                e.stopPropagation();
                onCloseToast(toast.id);
              }}
            >
              &times;
            </button>
          </div>
        );
      })}
    </div>
  );
}
