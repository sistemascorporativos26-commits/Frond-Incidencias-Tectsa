import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode, Search, RefreshCw, Bus, CheckCircle2, AlertTriangle } from 'lucide-react';
import { apiService } from '../services/apiService';

export default function QrUnidadesGeneratorView() {
  const [busqueda, setBusqueda] = useState('');
  const [unidades, setUnidades] = useState([]);
  const [loading, setLoading] = useState(false);

  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  const baseUrl = window.location.origin;

  const getNombreUnidad = (un) =>
    un?.nombreUnidad || un?.NombreUnidad || 'Unidad sin nombre';

  const handleCargarUnidades = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const data = await apiService.getUnidadesActivas();
      setUnidades(Array.isArray(data) ? data : []);
      showToast('Lista de unidades cargada con éxito', 'success');
    } catch (err) {
      console.error('Error al cargar unidades:', err);
      showToast('Error al cargar unidades: ' + (err.message || ''), 'error');
    } finally {
      setLoading(false);
    }
  };

  const unidadesFiltradas = unidades.filter((un) => {
    const nombre = getNombreUnidad(un).toLowerCase();
    return nombre.includes(busqueda.toLowerCase());
  });

  return (
    <div className="panel-card" style={{ position: 'relative' }}>
      {toast.show && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 10000,
            background: toast.type === 'success' ? '#7c3aed' : '#4c1d95',
            color: '#fff',
            padding: '14px 20px',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(124, 58, 237, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontWeight: '600',
            fontSize: '14px'
          }}
        >
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Cabecera */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="panel-header-icon" style={{ margin: 0 }}>
          <QrCode size={24} color="#7c3aed" />
          <div>
            <h2 className="panel-title">Generador de Códigos QR para Unidades</h2>
            <p className="panel-desc">Consulta bajo demanda para generar códigos QR por nombre de unidad.</p>
          </div>
        </div>

        <button
          onClick={handleCargarUnidades}
          disabled={loading}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            background: '#7c3aed',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            fontWeight: '600',
            cursor: loading ? 'wait' : 'pointer',
            fontSize: '14px'
          }}
        >
          <RefreshCw size={16} />
          {loading ? 'Cargando...' : 'Cargar Unidades'}
        </button>
      </div>

      {/* Buscador por nombre de unidad */}
      {unidades.length > 0 && (
        <div style={{ marginBottom: '24px', background: '#faf5ff', padding: '16px', borderRadius: '10px', border: '1px solid #ddd6fe' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#5b21b6', marginBottom: '6px' }}>
            Buscar por Nombre de Unidad
          </label>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Escriba el nombre de la unidad..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              style={{ width: '100%', padding: '9px 36px 9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff', outline: 'none' }}
            />
            <Search size={18} color="#7c3aed" style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          </div>
        </div>
      )}

      {/* Estados y Grid */}
      {loading && unidades.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#7c3aed', fontWeight: '600' }}>
          Cargando unidades del sistema...
        </div>
      ) : unidades.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', background: '#faf5ff', borderRadius: '10px', border: '1px dashed #c4b5fd' }}>
          <p style={{ margin: '0 0 8px 0', fontSize: '15px', fontWeight: '600', color: '#4c1d95' }}>
            Aún no se han consultado las unidades.
          </p>
          <span style={{ fontSize: '13px' }}>
            Presiona <strong>"Cargar Unidades"</strong> para consultar la lista una vez.
          </span>
        </div>
      ) : unidadesFiltradas.length === 0 ? (
        <div style={{ padding: '30px', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
          No se encontró ninguna unidad con el nombre "{busqueda}".
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
          {unidadesFiltradas.map((un, idx) => {
            const unidadId = un.id || un.Id || un.unidadId || un.UnidadId || idx;
            const nombreUnidad = getNombreUnidad(un);
            const qrUrl = `${baseUrl}/?unidad=${unidadId}`;

            return (
              <div
                key={unidadId}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '20px',
                  textAlign: 'center',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px'
                }}
              >
                <h4
                  style={{
                    margin: 0,
                    color: '#1e293b',
                    fontSize: '15px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <Bus size={16} color="#7c3aed" /> {nombreUnidad}
                </h4>

                <div style={{ background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #ddd6fe' }}>
                  <QRCodeSVG
                    value={qrUrl}
                    size={130}
                    level="H"
                    includeMargin={true}
                    fgColor="#4c1d95"
                  />
                </div>

                <p style={{ fontSize: '11px', color: '#64748b', margin: 0 }}>
                  Escanea para control de unidad
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}