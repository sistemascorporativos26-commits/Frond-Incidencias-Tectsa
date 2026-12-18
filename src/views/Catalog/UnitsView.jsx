import React, { useState, useEffect } from 'react';
import { Truck, Plus, Edit2, Trash2, CheckCircle2, XCircle, RefreshCw, X, Check, AlertTriangle, Route } from 'lucide-react';
import { apiService } from '../../services/apiService';

const formatFechaCorta = (valor) => {
  if (!valor) return 'N/A';
  const match = String(valor).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(valor);
};

export default function UnitsView() {
  const [units, setUnits] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Control de Modales
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ show: false, id: null, nombre: '' });

  // Sistema de Toast Flotante
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  // Estado único del formulario
  const [form, setForm] = useState({
    nombreUnidad: '',
    rutaId: '',
    cuentaConVerificacion: false,
    cuentaConTarjetaCirculacion: false,
    cuentaConPolizaSeguro: false,
    vencimientoPolizaSeguro: '',
    activa: true
  });

  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [unidadesRes, rutasRes] = await Promise.all([
        apiService.getUnidades(),
        apiService.getRutas()
      ]);
      setUnits(unidadesRes || []);
      setRoutes(rutasRes || []);
    } catch (err) {
      console.error('Error al cargar catálogos:', err);
      setErrorMsg('No se pudieron obtener los datos del servidor.');
    } finally {
      setLoading(false);
    }
  };

  const handlePolizaChange = (e) => {
    const tienePoliza = e.target.checked;
    setForm(prev => ({
      ...prev,
      cuentaConPolizaSeguro: tienePoliza,
      vencimientoPolizaSeguro: tienePoliza ? prev.vencimientoPolizaSeguro : ''
    }));
  };

  // Abrir modal para CREAR (Siempre activa por defecto)
  const handleOpenCreateModal = () => {
    setEditingId(null);
    setForm({
      nombreUnidad: '',
      rutaId: routes.length > 0 ? (routes[0].id || routes[0].rutaId) : '',
      cuentaConVerificacion: false,
      cuentaConTarjetaCirculacion: false,
      cuentaConPolizaSeguro: false,
      vencimientoPolizaSeguro: '',
      activa: true
    });
    setIsModalOpen(true);
  };

  // Abrir modal para EDITAR (Conserva el estatus original 'activa')
  const handleStartEdit = (u) => {
    if (u.activa === false) return;

    setEditingId(u.id);

    const fechaFormateada = u.vencimientoPolizaSeguro
      ? String(u.vencimientoPolizaSeguro).trim().slice(0, 10)
      : '';

    setForm({
      nombreUnidad: u.nombreUnidad || '',
      rutaId: u.rutaId || '',
      cuentaConVerificacion: u.cuentaConVerificacion ?? false,
      cuentaConTarjetaCirculacion: u.cuentaConTarjetaCirculacion ?? false,
      cuentaConPolizaSeguro: u.cuentaConPolizaSeguro ?? false,
      vencimientoPolizaSeguro: fechaFormateada,
      activa: u.activa ?? true
    });

    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');

    try {
      const payload = {
        nombreUnidad: form.nombreUnidad,
        rutaId: form.rutaId,
        cuentaConVerificacion: form.cuentaConVerificacion,
        cuentaConTarjetaCirculacion: form.cuentaConTarjetaCirculacion,
        cuentaConPolizaSeguro: form.cuentaConPolizaSeguro,
        vencimientoPolizaSeguro: form.cuentaConPolizaSeguro && form.vencimientoPolizaSeguro
          ? new Date(form.vencimientoPolizaSeguro).toISOString()
          : null,
        activa: form.activa
      };

      if (editingId) {
        await apiService.actualizarUnidad(editingId, payload);
        showToast("Unidad actualizada con éxito", "success");
      } else {
        await apiService.crearUnidad(payload);
        showToast("Unidad registrada con éxito", "success");
      }

      handleCloseModal();
      fetchInitialData();
    } catch (err) {
      console.error('Error al guardar unidad:', err);
      setErrorMsg(err.message || 'Error al guardar la unidad.');
      showToast("Error al guardar la unidad", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExecute = async () => {
    try {
      await apiService.eliminarUnidad(deleteModal.id);
      showToast(`Unidad "${deleteModal.nombre}" desactivada con éxito`, "success");
      setDeleteModal({ show: false, id: null, nombre: '' });
      fetchInitialData();
    } catch (err) {
      showToast("Error al desactivar unidad: " + err.message, "error");
      setDeleteModal({ show: false, id: null, nombre: '' });
    }
  };

  // Agrupar unidades automáticamente por ID de Ruta
  const unidadesPorRuta = units.reduce((acc, unit) => {
    const key = unit.rutaId ? String(unit.rutaId) : 'sin_ruta';
    if (!acc[key]) acc[key] = [];
    acc[key].push(unit);
    return acc;
  }, {});

  return (
    <div className="panel-card" style={{ position: 'relative' }}>

      {/* TOAST FLOTANTE DE NOTIFICACIÓN */}
      {toast.show && (
        <div style={{
          position: 'fixed', bottom: '24px', right: '24px', zIndex: 10000,
          background: toast.type === 'success' ? '#10b981' : '#ef4444',
          color: '#fff', padding: '14px 20px', borderRadius: '10px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.15)', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', fontSize: '14px'
        }}>
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* CABECERA GENERAL */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="panel-header-icon" style={{ margin: 0 }}>
          <Truck size={24} color="#4f46e5" />
          <div>
            <h2 className="panel-title">Gestión de Unidades</h2>
            <p className="panel-desc">Visualización de parque vehicular por división de ruta y control documental.</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button onClick={fetchInitialData} style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '10px 14px', cursor: 'pointer', color: '#334155', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '600' }}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Actualizar
          </button>

          <button
            onClick={handleOpenCreateModal}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', background: 'var(--primary)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', boxShadow: '0 4px 12px rgba(79, 70, 229, 0.2)' }}
          >
            <Plus size={18} /> Registrar Nueva Unidad
          </button>
        </div>
      </div>

      {errorMsg && (
        <div style={{ background: '#fee2e2', color: '#dc2626', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>
          ⚠️ {errorMsg}
        </div>
      )}

      {/* MODAL UNIFICADO (CREAR / EDITAR) */}
      {isModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999, backdropFilter: 'blur(4px)', padding: '16px'
        }}>
          <div style={{ background: '#fff', padding: '28px', borderRadius: '14px', width: '100%', maxWidth: '600px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
                {editingId ? `✏️ Editar Unidad` : 'Registrar Nueva Unidad'}
              </h3>
              <button onClick={handleCloseModal} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '16px' }}>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Nombre / Económico de Unidad *</label>
                  <input
                    type="text"
                    placeholder="Ej. A2"
                    value={form.nombreUnidad}
                    onChange={(e) => setForm({ ...form, nombreUnidad: e.target.value })}
                    required
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Ruta Asignada *</label>
                  <select
                    value={form.rutaId}
                    onChange={(e) => setForm({ ...form, rutaId: e.target.value })}
                    required
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#fff', color: '#1e293b' }}
                  >
                    <option value="">-- Seleccione una Ruta --</option>
                    {routes.map((r) => (
                      <option key={r.id || r.rutaId} value={r.id || r.rutaId}>
                        {r.nombreRuta || r.nombre || `Ruta ${r.id}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0, gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Vencimiento Póliza de Seguro</label>
                  <input
                    type="date"
                    value={form.vencimientoPolizaSeguro}
                    onChange={(e) => setForm({ ...form, vencimientoPolizaSeguro: e.target.value })}
                    disabled={!form.cuentaConPolizaSeguro}
                    required={form.cuentaConPolizaSeguro}
                    style={{
                      width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px',
                      backgroundColor: !form.cuentaConPolizaSeguro ? '#f1f5f9' : '#fff',
                      cursor: !form.cuentaConPolizaSeguro ? 'not-allowed' : 'text'
                    }}
                  />
                </div>
              </div>

              {/* Checkboxes Documentales */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px', background: '#f8fafc', padding: '16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.cuentaConVerificacion}
                    onChange={(e) => setForm({ ...form, cuentaConVerificacion: e.target.checked })}
                    style={{ width: '16px', height: '16px' }}
                  />
                  Cuenta con Verificación Vehicular
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.cuentaConTarjetaCirculacion}
                    onChange={(e) => setForm({ ...form, cuentaConTarjetaCirculacion: e.target.checked })}
                    style={{ width: '16px', height: '16px' }}
                  />
                  Cuenta con Tarjeta de Circulación
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.cuentaConPolizaSeguro}
                    onChange={handlePolizaChange}
                    style={{ width: '16px', height: '16px' }}
                  />
                  Cuenta con Póliza de Seguro Vigente
                </label>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  style={{ padding: '10px 18px', background: '#f1f5f9', color: '#334155', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: '10px 20px', background: editingId ? '#2563eb' : 'var(--primary)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: saving ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  {editingId ? <Check size={16} /> : <Plus size={16} />}
                  {saving ? 'Guardando...' : editingId ? 'Guardar Cambios' : 'Registrar Unidad'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* MODAL PERSONALIZADO DE CONFIRMACIÓN DE DESACTIVACIÓN */}
      {deleteModal.show && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(0, 0, 0, 0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9998, backdropFilter: 'blur(3px)'
        }}>
          <div style={{ background: '#ffffff', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '400px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', textAlign: 'center' }}>
            <div style={{ width: '48px', height: '48px', background: '#fee2e2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
              <AlertTriangle size={24} color="#dc2626" />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', marginBottom: '8px' }}>¿Desactivar Unidad?</h3>
            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '24px' }}>
              ¿Estás seguro de que deseas desactivar la unidad <strong>"{deleteModal.nombre}"</strong>?
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setDeleteModal({ show: false, id: null, nombre: '' })}
                style={{ flex: 1, padding: '10px', background: '#f1f5f9', color: '#334155', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteExecute}
                style={{ flex: 1, padding: '10px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
              >
                Sí, desactivar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISTA POR DIVISIÓN DE RUTA */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando flotilla por rutas...</div>
      ) : routes.length === 0 && units.length === 0 ? (
        <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>No hay rutas ni unidades registradas aún.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {routes.map(ruta => {
            const rId = String(ruta.id || ruta.rutaId);
            const unidadesRuta = unidadesPorRuta[rId] || [];

            return (
              <div key={rId} style={{ background: '#ffffff', border: '1px solid var(--border)', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                {/* ENCABEZADO DE DIVISIÓN DE RUTA */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '12px', borderBottom: '2px solid #e0e7ff' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ background: '#e0e7ff', padding: '8px', borderRadius: '8px' }}>
                      <Route size={20} color="#3730a3" />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#1e1b4b', margin: 0 }}>
                        {ruta.nombreRuta || ruta.nombre || `Ruta ${rId}`}
                      </h3>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>
                        {unidadesRuta.length} {unidadesRuta.length === 1 ? 'unidad asignada' : 'unidades asignadas'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* TABLA DE LA RUTA */}
                {unidadesRuta.length === 0 ? (
                  <div style={{ padding: '16px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', background: '#f8fafc', borderRadius: '8px', fontStyle: 'italic' }}>
                    No hay unidades asignadas a esta ruta actualmente.
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                      <thead>
                        <tr style={{ borderBottom: '1.5px solid #e2e8f0', color: '#64748b' }}>
                          <th style={{ padding: '10px' }}>Unidad</th>
                          <th style={{ padding: '10px' }}>Estatus</th>
                          <th style={{ padding: '10px' }}>Verif.</th>
                          <th style={{ padding: '10px' }}>Tarjeta</th>
                          <th style={{ padding: '10px' }}>Seguro</th>
                          <th style={{ padding: '10px' }}>Vencimiento</th>
                          <th style={{ padding: '10px', textAlign: 'right' }}>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {unidadesRuta.map(u => {
                          const isInactiva = u.activa === false;

                          return (
                            <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9', background: isInactiva ? '#f8fafc' : 'transparent', opacity: isInactiva ? 0.65 : 1 }}>
                              <td style={{ padding: '12px 10px', fontWeight: '600', color: isInactiva ? '#64748b' : '#1e293b' }}>
                                {u.nombreUnidad}
                              </td>
                              <td style={{ padding: '12px 10px' }}>
                                {!isInactiva ? (
                                  <span style={{ color: '#16a34a', fontWeight: '600', fontSize: '12px', background: '#dcfce7', padding: '2px 8px', borderRadius: '4px' }}>Activa</span>
                                ) : (
                                  <span style={{ color: '#dc2626', fontWeight: '600', fontSize: '12px', background: '#fee2e2', padding: '2px 8px', borderRadius: '4px' }}>Inactiva</span>
                                )}
                              </td>
                              <td style={{ padding: '12px 10px' }}>{u.cuentaConVerificacion ? <CheckCircle2 size={18} color="#16a34a" /> : <XCircle size={18} color="#cbd5e1" />}</td>
                              <td style={{ padding: '12px 10px' }}>{u.cuentaConTarjetaCirculacion ? <CheckCircle2 size={18} color="#16a34a" /> : <XCircle size={18} color="#cbd5e1" />}</td>
                              <td style={{ padding: '12px 10px' }}>{u.cuentaConPolizaSeguro ? <CheckCircle2 size={18} color="#16a34a" /> : <XCircle size={18} color="#cbd5e1" />}</td>
                              <td style={{ padding: '12px 10px', fontSize: '13px', color: '#64748b' }}>
                                {u.cuentaConPolizaSeguro && u.vencimientoPolizaSeguro
                                  ? formatFechaCorta(u.vencimientoPolizaSeguro)
                                  : 'N/A'}
                              </td>
                              <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                                <button
                                  onClick={() => handleStartEdit(u)}
                                  disabled={isInactiva}
                                  style={{ background: 'none', border: 'none', cursor: isInactiva ? 'not-allowed' : 'pointer', marginRight: '12px', opacity: isInactiva ? 0.3 : 1 }}
                                  title={isInactiva ? "No se puede editar una unidad inactiva" : "Editar Unidad"}
                                >
                                  <Edit2 size={16} color={isInactiva ? "#94a3b8" : "#4f46e5"} />
                                </button>

                                <button
                                  onClick={() => setDeleteModal({ show: true, id: u.id, nombre: u.nombreUnidad })}
                                  disabled={isInactiva}
                                  style={{ background: 'none', border: 'none', cursor: isInactiva ? 'not-allowed' : 'pointer', opacity: isInactiva ? 0.3 : 1 }}
                                  title={isInactiva ? "La unidad ya se encuentra inactiva" : "Desactivar Unidad"}
                                >
                                  <Trash2 size={16} color={isInactiva ? "#94a3b8" : "#dc2626"} />
                                </button>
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
          })}

          {/* SECCIÓN ESPECIAL PARA UNIDADES SIN RUTA ASIGNADA (SI EXISTEN) */}
          {unidadesPorRuta['sin_ruta'] && unidadesPorRuta['sin_ruta'].length > 0 && (
            <div style={{ background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '12px', padding: '20px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#9f1239', margin: '0 0 12px 0' }}>
                ⚠️ Unidades Pendientes de Asignar Ruta ({unidadesPorRuta['sin_ruta'].length})
              </h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                  <thead>
                    <tr style={{ borderBottom: '1.5px solid #fecdd3', color: '#9f1239' }}>
                      <th style={{ padding: '10px' }}>Unidad</th>
                      <th style={{ padding: '10px' }}>Estatus</th>
                      <th style={{ padding: '10px', textAlign: 'right' }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unidadesPorRuta['sin_ruta'].map(u => (
                      <tr key={u.id} style={{ borderBottom: '1px solid #ffe4e6' }}>
                        <td style={{ padding: '10px', fontWeight: '600' }}>{u.nombreUnidad}</td>
                        <td style={{ padding: '10px' }}>
                          <span style={{ color: '#dc2626', fontWeight: '600', fontSize: '12px' }}>Sin Ruta</span>
                        </td>
                        <td style={{ padding: '10px', textAlign: 'right' }}>
                          <button onClick={() => handleStartEdit(u)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                            <Edit2 size={16} color="#4f46e5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
}