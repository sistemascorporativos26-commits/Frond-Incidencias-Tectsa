import React, { useState, useEffect } from 'react';
import { AlertCircle, Plus, RefreshCw, X, Check, Clock, CheckCircle2, ShieldAlert } from 'lucide-react';
import { apiService } from '../services/apiService';
import { obtenerAcciones } from '../hooks/usePermisos';

const TIPO_REPORTE_CONFIG = Object.freeze({
  1: { label: 'Queja', bg: '#ede9fe', color: '#5b21b6' },
  2: { label: 'Observación', bg: '#f5f3ff', color: '#6d28d9' },
});

const TIPO_REPORTE_FALLBACK = Object.freeze({
  label: 'Otro',
  bg: '#f1f5f9',
  color: '#334155',
});

const ESTATUS_REPORTE_CONFIG = Object.freeze({
  1: { label: 'Recibido', color: '#5b21b6', bg: '#ede9fe' },
  2: { label: 'En revisión', color: '#6d28d9', bg: '#f5f3ff' },
  3: { label: 'Atendido', color: '#4c1d95', bg: '#ddd6fe' },
  4: { label: 'Cerrado', color: '#475569', bg: '#f1f5f9' },
});

const ESTATUS_REPORTE_FALLBACK = Object.freeze({
  label: 'Recibido',
  color: '#5b21b6',
  bg: '#ede9fe',
});

const getHoraLocalInput = () => {
  const ahora = new Date();
  const offsetMs = ahora.getTimezoneOffset() * 60000;
  return new Date(ahora.getTime() - offsetMs).toISOString().slice(0, 16);
};

export default function ReportesConductorView({
  unidades = [],
  operadores = [],
  rutas = [],
  unidadesActivas = unidades,
  operadoresActivos = operadores,
  rutasActivas = rutas,
  acciones,
  puedeCrear: puedeCrearProp,
  puedeEditar: puedeEditarProp,
  puedeEliminar: puedeEliminarProp,
}) {
  const accionesResueltas = acciones || obtenerAcciones(null, 'reportes-conductores');
  const canCreate = Boolean(puedeCrearProp ?? accionesResueltas?.crear);
  const canEdit = Boolean(puedeEditarProp ?? accionesResueltas?.editar);
  const canDelete = Boolean(puedeEliminarProp ?? accionesResueltas?.eliminar);

  const usuarioActual = (() => {
    try {
      const savedUser = localStorage.getItem('user_data');
      const parsed = savedUser ? JSON.parse(savedUser) : null;
      return parsed || { nombre: 'Supervisor' };
    } catch {
      return { nombre: 'Supervisor' };
    }
  })();

  const [reportes, setReportes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  const [form, setForm] = useState({
    rutaId: '',
    unidadId: '',
    operadorId: '',
    tipoReporte: 1,
    reportadoPor: 'Usuario del servicio',
    recibidoPor: usuarioActual.nombre || 'Supervisor',
    horaSuceso: getHoraLocalInput(),
    descripcion: ''
  });

  const cargarReportes = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const dataReportes = await apiService.getReportesConductor();
      setReportes(Array.isArray(dataReportes) ? dataReportes : []);
    } catch (err) {
      console.error('Error al cargar reportes:', err);
      setErrorMsg('No se pudieron obtener los reportes del servidor.');
      setReportes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarReportes();
  }, []);

  // Solo unidades y operadores activos para el formulario de registro
  const unidadesFiltradas = unidadesActivas.filter(u => {
    const rId = u.rutaId ?? u.RutaId;
    return !form.rutaId || String(rId) === String(form.rutaId);
  });

  const operadoresFiltrados = operadoresActivos.filter(op => {
    const asignaciones = op.unidadesIds || op.UnidadesIds || [];
    return Boolean(form.unidadId) && asignaciones.some(idUnidad => String(idUnidad) === String(form.unidadId));
  });

  const handleOpenModal = () => {
    canCreate && (() => {
      setErrorMsg('');
      setForm({
        rutaId: '',
        unidadId: '',
        operadorId: '',
        tipoReporte: 1,
        reportadoPor: 'Usuario del servicio',
        recibidoPor: usuarioActual.nombre || 'Supervisor',
        horaSuceso: getHoraLocalInput(),
        descripcion: ''
      });
      setIsModalOpen(true);
    })();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const bloqueado = saving || !canCreate;

    !bloqueado && (await (async () => {
      setSaving(true);
      setErrorMsg('');

      try {
        const payload = {
          unidadId: form.unidadId,
          operadorId: form.operadorId,
          tipoReporte: Number(form.tipoReporte),
          reportadoPor: form.reportadoPor,
          recibidoPor: form.recibidoPor,
          horaSuceso: new Date(form.horaSuceso).toISOString(),
          descripcion: form.descripcion
        };

        await apiService.crearReporteConductor(payload);

        showToast('Reporte registrado con éxito', 'success');
        setIsModalOpen(false);
        cargarReportes();
      } catch (err) {
        console.error('Error al registrar reporte:', err);
        setErrorMsg(err.message || 'Error al registrar el reporte.');
        showToast('Error al registrar el reporte', 'error');
      } finally {
        setSaving(false);
      }
    })());
  };

  const handleCambiarEstatus = async (id, nuevoEstatus) => {
    canEdit && (await (async () => {
      try {
        const payload = { estatus: Number(nuevoEstatus) };
        await apiService.actualizarEstatusReporteConductor(id, payload);

        showToast('Estatus actualizado correctamente', 'success');
        cargarReportes();
      } catch (err) {
        showToast('Error al actualizar estatus: ' + err.message, 'error');
      }
    })());
  };

  // Catálogos completos para conservar nombres en registros históricos
  const getUnidadNombre = (id) => {
    const u = id ? unidades.find(item => String(item.id || item.Id || item._id) === String(id)) : null;
    const sufijo = id ? String(id).slice(-6) : '';
    return !id
      ? 'Unidad no especificada'
      : (u ? (u.nombreUnidad || u.nombre || u.placa || `Unidad #${sufijo}`) : `Unidad #${sufijo}`);
  };

  const getOperadorNombre = (id) => {
    const o = id ? operadores.find(item => String(item.id || item.Id || item._id) === String(id)) : null;
    const sufijo = id ? String(id).slice(-6) : '';
    return !id
      ? 'Sin operador'
      : (o ? (o.nombre || `Operador #${sufijo}`) : `Operador #${sufijo}`);
  };

  const getRutaNombrePorUnidad = (unidadId) => {
    const u = unidades.find(item => String(item.id || item.Id || item._id) === String(unidadId));
    const rutaId = u?.rutaId ?? u?.RutaId;
    const r = rutaId ? rutas.find(item => String(item.id || item.Id || item._id) === String(rutaId)) : null;
    return !rutaId
      ? 'Ruta general'
      : (r ? (r.nombre || r.nombreRuta || 'Ruta asignada') : 'Ruta asignada');
  };

  const getTipoLabel = (tipo) => {
    const cfg = TIPO_REPORTE_CONFIG[Number(tipo)] || TIPO_REPORTE_FALLBACK;
    return (
      <span
        style={{
          background: cfg.bg,
          color: cfg.color,
          padding: '3px 8px',
          borderRadius: '4px',
          fontSize: '11px',
          fontWeight: '700'
        }}
      >
        {cfg.label}
      </span>
    );
  };

  const getEstatusBadge = (estatus) => {
    const cfg = ESTATUS_REPORTE_CONFIG[Number(estatus)] || ESTATUS_REPORTE_FALLBACK;
    return (
      <span
        style={{
          color: cfg.color,
          background: cfg.bg,
          padding: '2px 8px',
          borderRadius: '4px',
          fontSize: '12px',
          fontWeight: '600'
        }}
      >
        {cfg.label}
      </span>
    );
  };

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
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="panel-header-icon" style={{ margin: 0 }}>
          <ShieldAlert size={24} color="#7c3aed" />
          <div>
            <h2 className="panel-title">Reportes y Quejas de Conductores</h2>
            <p className="panel-desc">Registro de incidentes, seguimiento operativo y actualización de estatus.</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            onClick={cargarReportes}
            style={{
              background: '#f5f3ff',
              border: '1px solid #ddd6fe',
              borderRadius: '8px',
              padding: '10px 14px',
              cursor: 'pointer',
              color: '#5b21b6',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '13px',
              fontWeight: '600'
            }}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Actualizar
          </button>

          {canCreate && (
            <button
              onClick={handleOpenModal}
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
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(124, 58, 237, 0.25)'
              }}
            >
              <Plus size={18} /> Registrar Reporte
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div
          style={{
            background: '#ede9fe',
            color: '#4c1d95',
            border: '1px solid #c4b5fd',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '14px',
            fontWeight: '600'
          }}
        >
          {errorMsg}
        </div>
      )}

      {isModalOpen && canCreate && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 9999,
            backdropFilter: 'blur(4px)',
            padding: '16px'
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: '28px',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '600px',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              position: 'relative',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
                Registrar Nuevo Reporte de Conductor
              </h3>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>1. Filtrar por Ruta *</label>
                  <select
                    value={form.rutaId}
                    onChange={(e) => setForm({ ...form, rutaId: e.target.value, unidadId: '', operadorId: '' })}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#fff', color: '#1e293b' }}
                  >
                    <option value="">-- Seleccione una Ruta --</option>
                    {rutasActivas.map(r => {
                      const rId = r.id || r.Id || r._id;
                      const rNombre = r.nombre || r.nombreRuta || `Ruta #${rId}`;
                      return <option key={rId} value={rId}>{rNombre}</option>;
                    })}
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>2. Unidad *</label>
                  <select
                    value={form.unidadId}
                    onChange={(e) => setForm({ ...form, unidadId: e.target.value, operadorId: '' })}
                    required
                    disabled={!form.rutaId}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      fontSize: '14px',
                      background: form.rutaId ? '#fff' : '#f1f5f9',
                      color: '#1e293b'
                    }}
                  >
                    <option value="">{form.rutaId ? '-- Seleccione una Unidad --' : 'Primero seleccione una ruta'}</option>
                    {unidadesFiltradas.map(u => {
                      const uId = u.id || u.Id || u._id;
                      const uNombre = u.nombreUnidad || u.nombre || u.placa || `Unidad #${uId}`;
                      return <option key={uId} value={uId}>{uNombre}</option>;
                    })}
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>3. Operador Asignado *</label>
                  <select
                    value={form.operadorId}
                    onChange={(e) => setForm({ ...form, operadorId: e.target.value })}
                    required
                    disabled={!form.unidadId}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '6px',
                      fontSize: '14px',
                      background: form.unidadId ? '#fff' : '#f1f5f9',
                      color: '#1e293b'
                    }}
                  >
                    <option value="">
                      {form.unidadId
                        ? (operadoresFiltrados.length > 0 ? '-- Seleccione un Operador --' : 'No hay operadores en esta unidad')
                        : 'Primero seleccione una unidad'}
                    </option>
                    {operadoresFiltrados.map(op => {
                      const opId = op.id || op.Id || op._id;
                      const opNombre = op.nombre || `Operador #${opId}`;
                      return <option key={opId} value={opId}>{opNombre} ({op.tipoOperador || 'Operador'})</option>;
                    })}
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Tipo de Reporte *</label>
                  <select
                    value={form.tipoReporte}
                    onChange={(e) => setForm({ ...form, tipoReporte: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#fff', color: '#1e293b' }}
                  >
                    <option value={1}>1 - Queja</option>
                    <option value={2}>2 - Observación</option>
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Fecha y Hora del Suceso *</label>
                  <input
                    type="datetime-local"
                    value={form.horaSuceso}
                    onChange={(e) => setForm({ ...form, horaSuceso: e.target.value })}
                    required
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Reportado por</label>
                  <input
                    type="text"
                    value={form.reportadoPor}
                    onChange={(e) => setForm({ ...form, reportadoPor: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                  />
                </div>

                <div className="form-group" style={{ margin: 0, gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Descripción del Incidente *</label>
                  <textarea
                    rows="3"
                    placeholder="Detalle los hechos ocurridos..."
                    value={form.descripcion}
                    onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                    required
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                  style={{ padding: '10px 18px', background: '#f1f5f9', color: '#334155', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: '10px 20px',
                    background: saving ? '#c4b5fd' : '#7c3aed',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '600',
                    cursor: saving ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Check size={16} /> {saving ? 'Guardando...' : 'Guardar Reporte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#7c3aed', fontWeight: '600' }}>Cargando reportes del sistema...</div>
      ) : reportes.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8', background: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1' }}>
          No hay reportes registrados aún.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#64748b' }}>
                <th style={{ padding: '10px' }}>Tipo</th>
                <th style={{ padding: '10px' }}>Ruta / Unidad / Operador</th>
                <th style={{ padding: '10px' }}>Descripción / Suceso</th>
                <th style={{ padding: '10px' }}>Reportó / Recibió</th>
                <th style={{ padding: '10px' }}>Estatus Actual</th>
                <th style={{ padding: '10px', textAlign: 'right' }}>Cambiar Estatus</th>
              </tr>
            </thead>
            <tbody>
              {reportes.map(r => {
                const rId = r.id || r.Id || r._id;
                const unidadId = r.unidadId || r.UnidadId;
                const operadorId = r.operadorId || r.OperadorId;
                return (
                  <tr key={rId} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '12px 10px', verticalAlign: 'top' }}>
                      {getTipoLabel(r.tipoReporte)}
                    </td>
                    <td style={{ padding: '12px 10px', verticalAlign: 'top' }}>
                      <span style={{ fontSize: '11px', fontWeight: '700', color: '#7c3aed', display: 'block' }}>
                        {getRutaNombrePorUnidad(unidadId)}
                      </span>
                      <strong style={{ color: '#1e293b', display: 'block' }}>{getUnidadNombre(unidadId)}</strong>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>Op: {getOperadorNombre(operadorId)}</span>
                    </td>
                    <td style={{ padding: '12px 10px', maxWidth: '300px', verticalAlign: 'top' }}>
                      <p style={{ margin: '0 0 4px 0', color: '#334155', fontSize: '13px' }}>{r.descripcion}</p>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                        <Clock size={12} style={{ display: 'inline', marginRight: '3px' }} />
                        {r.horaSuceso ? new Date(r.horaSuceso).toLocaleString() : 'N/A'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 10px', verticalAlign: 'top', fontSize: '12px', color: '#64748b' }}>
                      <div>Rep: <strong>{r.reportadoPor}</strong></div>
                      <div>Rec: <strong>{r.recibidoPor}</strong></div>
                    </td>
                    <td style={{ padding: '12px 10px', verticalAlign: 'middle' }}>
                      {getEstatusBadge(r.estatus)}
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'right', verticalAlign: 'middle' }}>
                      {canEdit ? (
                        <select
                          value={r.estatus || 1}
                          onChange={(e) => handleCambiarEstatus(rId, e.target.value)}
                          style={{ padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '12px', fontWeight: '600', background: '#fff', color: '#334155', cursor: 'pointer' }}
                        >
                          <option value={1}>1 - Recibido</option>
                          <option value={2}>2 - En revisión</option>
                          <option value={3}>3 - Atendido</option>
                          <option value={4}>4 - Cerrado</option>
                        </select>
                      ) : (
                        <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>Solo lectura</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}