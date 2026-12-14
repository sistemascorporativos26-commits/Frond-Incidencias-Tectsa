import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, XCircle, Loader2, LogOut, UserCheck } from 'lucide-react';
import { apiService } from '../../services/apiService';

const TIPO_TRABAJADOR_MAP = {
  1: 'TECTSA',
  2: 'HT',
  3: 'EOC',
};

export default function ScanQrTrabajadorView() {
  const [status, setStatus] = useState('loading'); // 'loading' | 'confirmar-entrada' | 'confirmar-salida' | 'success' | 'error'
  const [mensaje, setMensaje] = useState('Verificando información del trabajador...');
  const [trabajadorId, setTrabajadorId] = useState(null);
  const [trabajadorInfo, setTrabajadorInfo] = useState(null);
  const [asistenciaId, setAsistenciaId] = useState(null);

  const hasChecked = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawId =
      params.get('trabajador') ||
      params.get('t') ||
      params.get('id') ||
      params.get('trabajadorId');
    const id = rawId ? String(rawId).trim() : '';

    if (!id) {
      setStatus('error');
      setMensaje('No se encontró el identificador del trabajador en el código QR.');
      return;
    }

    setTrabajadorId(id);

    if (!hasChecked.current) {
      hasChecked.current = true;
      verificarEstatusTrabajador(id);
    }
  }, []);

  const getNombreTrabajador = (tr) =>
    tr?.nombre || tr?.Nombre || tr?.nombreCompleto || 'Trabajador';

  const getTipoLabel = (tr) => {
    const rawTipo = tr?.tipo ?? tr?.Tipo;
    const num = Number(rawTipo);
    return TIPO_TRABAJADOR_MAP[num] || (rawTipo ? String(rawTipo) : 'TECTSA');
  };

  const obtenerTrabajador = async (id) => {
    const idNorm = String(id).trim().toLowerCase();

    try {
      const resp = await apiService.getTrabajadorById(id);
      const encontrado = resp?.datos || resp?.data || resp;
      if (encontrado && typeof encontrado === 'object' && !Array.isArray(encontrado)) {
        if (encontrado.id || encontrado.Id || encontrado.nombre || encontrado.Nombre) {
          return encontrado;
        }
      }
    } catch (err) {
      if (err?.status && err.status !== 404) {
        throw err;
      }
    }

    const listaResp = await apiService.getTrabajadores();
    const lista = Array.isArray(listaResp)
      ? listaResp
      : listaResp?.datos || listaResp?.data || listaResp?.items || [];

    return (
      lista.find((item) => {
        const itemId = String(item?.id || item?.Id || '').trim().toLowerCase();
        return itemId === idNorm;
      }) || null
    );
  };

  const verificarEstatusTrabajador = async (id) => {
    try {
      const trabajador = await obtenerTrabajador(id);

      if (!trabajador) {
        setStatus('error');
        setMensaje(`No se encontró un trabajador registrado con el ID: ${id}`);
        return;
      }

      setTrabajadorInfo(trabajador);
      const idReal = String(trabajador?.id || trabajador?.Id || id);
      setTrabajadorId(idReal);

      const hoyStr = new Date().toISOString().split('T')[0];

      if (typeof apiService.getAsistenciaTrabajadorPorFecha === 'function') {
        try {
          const registroHoyResp = await apiService.getAsistenciaTrabajadorPorFecha(idReal, hoyStr);
          const reg = registroHoyResp?.datos || registroHoyResp?.data || registroHoyResp;

          if (!reg || (!reg.id && !reg.Id)) {
            setStatus('confirmar-entrada');
            setMensaje('¿Deseas registrar la entrada de este trabajador al sistema?');
          } else if ((reg.horaEntrada || reg.HoraEntrada) && !(reg.horaSalida || reg.HoraSalida)) {
            setAsistenciaId(reg.id || reg.Id);
            setStatus('confirmar-salida');
            setMensaje('¿Estás seguro de que deseas confirmar la salida del trabajador?');
          } else {
            setStatus('error');
            setMensaje('El trabajador ya completó su registro de entrada y salida para el día de hoy.');
          }
        } catch (errAsist) {
          if (errAsist?.status === 404) {
            setStatus('confirmar-entrada');
            setMensaje('¿Deseas registrar la entrada de este trabajador al sistema?');
          } else {
            throw errAsist;
          }
        }
      } else {
        setStatus('confirmar-entrada');
        setMensaje('¿Deseas registrar la asistencia de este trabajador para hoy?');
      }
    } catch (err) {
      console.error('Error al verificar estatus de trabajador:', err);
      setStatus('error');
      setMensaje(err?.message || 'Ocurrió un error al consultar el trabajador.');
    }
  };

  const handleEjecutarAccion = async (accion) => {
    setStatus('loading');

    try {
      if (accion === 'entrada') {
        const payload = {
          trabajadorId,
          descripcion: 'Entrada registrada mediante QR de trabajador',
        };

        await apiService.registrarAsistenciaTrabajador(payload);

        setStatus('success');
        setMensaje('¡Entrada de trabajador registrada exitosamente!');
      } else {
        await apiService.registrarSalidaAsistenciaTrabajador(asistenciaId);

        setStatus('success');
        setMensaje('¡Salida de trabajador registrada exitosamente!');
      }

      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (err) {
      console.error('Error al procesar acción de trabajador:', err);
      setStatus('error');
      setMensaje(err?.message || 'Ocurrió un error al procesar el registro en el servidor.');
    }
  };

  const nombreMostrado = trabajadorInfo ? getNombreTrabajador(trabajadorInfo) : null;
  const tipoMostrado = trabajadorInfo ? getTipoLabel(trabajadorInfo) : null;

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
              <UserCheck size={48} />
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#166534', margin: '0 0 8px 0' }}>Entrada de Trabajador</h2>
            {nombreMostrado && (
              <p style={{ fontSize: '15px', fontWeight: '700', color: '#1e293b', margin: '0 0 4px 0' }}>
                {nombreMostrado} ({tipoMostrado})
              </p>
            )}
            <p style={{ fontSize: '15px', color: 'var(--text-main)', marginBottom: '24px', lineHeight: '1.5' }}>{mensaje}</p>
            <button
              type="button"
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
            <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#92400e', margin: '0 0 8px 0' }}>Salida de Trabajador</h2>
            {nombreMostrado && (
              <p style={{ fontSize: '15px', fontWeight: '700', color: '#1e293b', margin: '0 0 4px 0' }}>
                {nombreMostrado} ({tipoMostrado})
              </p>
            )}
            <p style={{ fontSize: '15px', color: 'var(--text-main)', marginBottom: '24px', lineHeight: '1.5' }}>{mensaje}</p>
            <button
              type="button"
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
              Hora del registro: <strong>{new Date().toLocaleTimeString()}</strong>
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