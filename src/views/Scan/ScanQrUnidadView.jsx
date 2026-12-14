import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, XCircle, Loader2, LogOut, LogIn, AlertCircle, Bus } from 'lucide-react';
import { apiService } from '../../services/apiService';

export default function ScanQrUnidadView() {
  const [status, setStatus] = useState('loading'); // 'loading' | 'confirmar-entrada' | 'confirmar-salida' | 'success' | 'error'
  const [mensaje, setMensaje] = useState('Verificando estatus operativo de la unidad...');
  const [unidadId, setUnidadId] = useState(null);
  const [asistenciaId, setAsistenciaId] = useState(null);
  
  const hasChecked = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('unidad') || params.get('u');

    if (!id) {
      setStatus('error');
      setMensaje('No se encontró el identificador de la unidad en el código QR.');
      return;
    }

    setUnidadId(id);

    if (!hasChecked.current) {
      hasChecked.current = true;
      verificarEstatusUnidad(id);
    }
  }, []);

  const verificarEstatusUnidad = async (id) => {
    try {
      const hoyStr = new Date().toISOString().split('T')[0];
      // Consultamos el endpoint exacto por unidad y fecha
      const registroHoy = await apiService.getAsistenciaUnidadPorFecha(id, hoyStr);

      if (!registroHoy || !registroHoy.id) {
        // CASO A: No existe registro hoy ➔ Registrar ENTRADA
        setStatus('confirmar-entrada');
        setMensaje('¿Deseas registrar la entrada de esta unidad al sistema?');
      } else if (registroHoy.horaEntrada && !registroHoy.horaSalida) {
        // CASO B: Ya tiene entrada pero la salida está en null ➔ Registrar SALIDA
        setAsistenciaId(registroHoy.id);
        setStatus('confirmar-salida');
        setMensaje('¿Estás seguro de que deseas confirmar la salida de la unidad?');
      } else {
        // CASO C: Ya tiene entrada y salida registradas
        setStatus('error');
        setMensaje('La unidad ya completó su registro de entrada y salida para el día de hoy.');
      }
    } catch (err) {
      console.error('Error al verificar estatus de unidad:', err);
      // Si da 404 o similar porque no hay registros, asumimos que toca registrar entrada
      setStatus('confirmar-entrada');
      setMensaje('¿Deseas registrar la entrada de la unidad?');
    }
  };

  const handleEjecutarAccion = async (accion) => {
    setStatus('loading');
    const hoyStr = new Date().toISOString().split('T')[0];
    const ahoraIso = new Date().toISOString();

    try {
      if (accion === 'entrada') {
        const payload = {
          unidadId: unidadId,
          registroAsistencia: true,
          descripcion: "Entrada registrada mediante QR de unidad",
          fecha: `${hoyStr}T00:00:00`,
          horaEntrada: ahoraIso
        };
        await apiService.crearAsistenciaUnidad(payload);
        setStatus('success');
        setMensaje('¡Entrada de unidad registrada exitosamente!');
      } else {
        const payload = {
          horaSalida: ahoraIso
        };
        await apiService.actualizarSalidaAsistenciaUnidad(asistenciaId, payload);
        setStatus('success');
        setMensaje('¡Salida de unidad registrada exitosamente!');
      }

      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (err) {
      console.error('Error al procesar acción de unidad:', err);
      setStatus('error');
      setMensaje(err.message || 'Ocurrió un error al procesar el registro en el servidor.');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc', padding: '16px' }}>
      <div style={{ background: '#fff', padding: '40px 32px', borderRadius: '16px', width: '100%', maxWidth: '440px', textAlign: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.08)', border: '1px solid var(--border)' }}>
        
        {/* CARGANDO */}
        {status === 'loading' && (
          <div>
            <div style={{ display: 'inline-flex', padding: '16px', background: '#e0e7ff', borderRadius: '50%', color: '#4f46e5', marginBottom: '20px' }}>
              <Loader2 size={40} className="spin" />
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-main)', margin: '0 0 8px 0' }}>Procesando...</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: 0 }}>{mensaje}</p>
          </div>
        )}

        {/* CONFIRMAR ENTRADA */}
        {status === 'confirmar-entrada' && (
          <div>
            <div style={{ display: 'inline-flex', padding: '16px', background: '#dcfce7', borderRadius: '50%', color: '#16a34a', marginBottom: '20px' }}>
              <Bus size={48} />
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#166534', margin: '0 0 8px 0' }}>Entrada de Unidad</h2>
            <p style={{ fontSize: '15px', color: 'var(--text-main)', marginBottom: '24px', lineHeight: '1.5' }}>{mensaje}</p>
            <button
              onClick={() => handleEjecutarAccion('entrada')}
              style={{ width: '100%', padding: '12px 16px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '15px', boxShadow: '0 4px 12px rgba(22, 163, 74, 0.2)' }}
            >
              Sí, Confirmar Entrada
            </button>
          </div>
        )}

        {/* CONFIRMAR SALIDA */}
        {status === 'confirmar-salida' && (
          <div>
            <div style={{ display: 'inline-flex', padding: '16px', background: '#fef3c7', borderRadius: '50%', color: '#d97706', marginBottom: '20px' }}>
              <LogOut size={48} />
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#92400e', margin: '0 0 8px 0' }}>Salida de Unidad</h2>
            <p style={{ fontSize: '15px', color: 'var(--text-main)', marginBottom: '24px', lineHeight: '1.5' }}>{mensaje}</p>
            <button
              onClick={() => handleEjecutarAccion('salida')}
              style={{ width: '100%', padding: '12px 16px', background: '#d97706', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '15px', boxShadow: '0 4px 12px rgba(217, 119, 6, 0.2)' }}
            >
              Sí, Confirmar Salida
            </button>
          </div>
        )}

        {/* ÉXITO */}
        {status === 'success' && (
          <div>
            <div style={{ display: 'inline-flex', padding: '16px', background: '#dcfce7', borderRadius: '50%', color: '#16a34a', marginBottom: '20px' }}>
              <CheckCircle2 size={48} />
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#166534', margin: '0 0 8px 0' }}>¡Operación Exitosa!</h2>
            <p style={{ fontSize: '15px', color: 'var(--text-main)', fontWeight: '500', marginBottom: '20px', lineHeight: '1.5' }}>{mensaje}</p>
            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '13px', color: 'var(--text-muted)' }}>
              🕒 Hora del registro: <strong>{new Date().toLocaleTimeString()}</strong>
            </div>
          </div>
        )}

        {/* ERROR */}
        {status === 'error' && (
          <div>
            <div style={{ display: 'inline-flex', padding: '16px', background: '#fee2e2', borderRadius: '50%', color: '#dc2626', marginBottom: '20px' }}>
              <XCircle size={48} />
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#991b1b', margin: '0 0 8px 0' }}>Aviso del Sistema</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: 0, lineHeight: '1.5' }}>{mensaje}</p>
          </div>
        )}

      </div>
    </div>
  );
}