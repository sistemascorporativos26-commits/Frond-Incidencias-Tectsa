import React, { useState, useEffect } from 'react';
import { UserPlus, Plus, Edit2, Trash2, CheckCircle2, XCircle, RefreshCw, X, Check, AlertTriangle, Route, RotateCcw } from 'lucide-react';
import { apiService } from '../../services/apiService';

const formatFechaCorta = (valor) => {
  if (!valor) return 'N/A';
  const match = String(valor).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : String(valor);
};

const getFechaLocalMedianocheIso = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}T00:00:00`;
};

const normalizarFechaMedianoche = (valor) => {
  if (!valor) return null;
  const match = String(valor).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}T00:00:00` : String(valor);
};

const extraerFechaInput = (valor) => {
  if (!valor) return '';
  const match = String(valor).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? match[0] : '';
};

export default function OperatorsView() {
  const [operators, setOperators] = useState([]);
  const [availableUnits, setAvailableUnits] = useState([]);
  const [routes, setRoutes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Control de Modales
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ show: false, id: null, nombre: '' });
  const [reactivateModal, setReactivateModal] = useState({ show: false, operador: null });

  // Sistema de Toast Flotante
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  // Selector temporal de ruta dentro del modal para filtrar las unidades disponibles
  const [modalRouteId, setModalRouteId] = useState('');

  // Estado único del formulario
  const [form, setForm] = useState({
    nombre: '',
    tipoOperador: 'Operador', // 'Operador' o 'Posturero'
    unidadesIds: [],          // Array de IDs de unidades seleccionadas
    cuentaConLicencia: false,
    vencimientoLicencia: '',
    cuentaConTarjeton: false,
    altaSeguro: null,
    fechaIngreso: getFechaLocalMedianocheIso(),
    activo: true
  });

  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [opsRes, unitsRes, routesRes] = await Promise.all([
        apiService.getOperadores(),
        apiService.getUnidades(),
        apiService.getRutas()
      ]);
      setOperators(opsRes || []);
      setAvailableUnits(unitsRes || []);
      setRoutes(routesRes || []);
    } catch (err) {
      console.error('Error al cargar datos de operadores:', err);
      setErrorMsg('No se pudieron obtener los operadores, unidades o rutas del servidor.');
    } finally {
      setLoading(false);
    }
  };

  const handleLicenciaChange = (e) => {
    const tieneLicencia = e.target.checked;
    setForm(prev => ({
      ...prev,
      cuentaConLicencia: tieneLicencia,
      vencimientoLicencia: tieneLicencia ? prev.vencimientoLicencia : ''
    }));
  };

  const handleUnitSelection = (unitId) => {
    if (form.tipoOperador === 'Operador') {
      setForm(prev => ({ ...prev, unidadesIds: [unitId] }));
    } else {
      setForm(prev => {
        const exists = prev.unidadesIds.includes(unitId);
        return {
          ...prev,
          unidadesIds: exists
            ? prev.unidadesIds.filter(id => id !== unitId)
            : [...prev.unidadesIds, unitId]
        };
      });
    }
  };

  const handleOpenCreateModal = () => {
    setEditingId(null);
    setModalRouteId('');
    setForm({
      nombre: '',
      tipoOperador: 'Operador',
      unidadesIds: [],
      cuentaConLicencia: false,
      vencimientoLicencia: '',
      cuentaConTarjeton: false,
      altaSeguro: null,
      fechaIngreso: getFechaLocalMedianocheIso(),
      activo: true
    });
    setIsModalOpen(true);
  };

  const handleStartEdit = (op) => {
    if (op.activo === false) return;
    setEditingId(op.id);

    const fechaFormateada = op.vencimientoLicencia
      ? String(op.vencimientoLicencia).trim().slice(0, 10)
      : '';

    setForm({
      nombre: op.nombre || '',
      tipoOperador: op.tipoOperador || 'Operador',
      unidadesIds: op.unidadesIds || [],
      cuentaConLicencia: op.cuentaConLicencia ?? false,
      vencimientoLicencia: fechaFormateada,
      cuentaConTarjeton: op.cuentaConTarjeton ?? false,
      altaSeguro: normalizarFechaMedianoche(op.altaSeguro),
      fechaIngreso: normalizarFechaMedianoche(op.fechaIngreso),
      activo: op.activo ?? true
    });

    if (op.unidadesIds && op.unidadesIds.length > 0) {
      const primeraUnidad = availableUnits.find(u => (u.id === op.unidadesIds[0] || u.unidadId === op.unidadesIds[0]));
      if (primeraUnidad) {
        setModalRouteId(primeraUnidad.rutaId);
      }
    } else {
      setModalRouteId('');
    }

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
        nombre: form.nombre,
        tipoOperador: form.tipoOperador,
        unidadesIds: form.unidadesIds,
        cuentaConLicencia: form.cuentaConLicencia,
        vencimientoLicencia: form.cuentaConLicencia && form.vencimientoLicencia
          ? `${form.vencimientoLicencia}T12:00:00.000Z`
          : null,
        cuentaConTarjeton: form.cuentaConTarjeton,
        altaSeguro: normalizarFechaMedianoche(form.altaSeguro),
        fechaIngreso: normalizarFechaMedianoche(form.fechaIngreso),
        activo: form.activo
      };

      if (editingId) {
        await apiService.actualizarOperador(editingId, payload);
        showToast("Personal actualizado con éxito", "success");
      } else {
        await apiService.crearOperador(payload);
        showToast("Personal registrado con éxito", "success");
      }

      handleCloseModal();
      fetchInitialData();
    } catch (err) {
      console.error('Error al guardar operador:', err);
      setErrorMsg(err.message || 'Error al guardar el operador.');
      showToast("Error al guardar el operador", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExecute = async () => {
    try {
      await apiService.eliminarOperador(deleteModal.id);
      showToast(`Personal "${deleteModal.nombre}" desactivado con éxito`, "success");
      setDeleteModal({ show: false, id: null, nombre: '' });
      fetchInitialData();
    } catch (err) {
      showToast("Error al desactivar operador: " + err.message, "error");
      setDeleteModal({ show: false, id: null, nombre: '' });
    }
  };

  const handleReactivateExecute = async () => {
    const op = reactivateModal.operador;
    if (!op) return;

    setSaving(true);
    try {
      const nuevaAltaSeguro = getFechaLocalMedianocheIso();
      const payload = {
        nombre: op.nombre,
        tipoOperador: op.tipoOperador || 'Operador',
        unidadesIds: op.unidadesIds || [],
        cuentaConLicencia: op.cuentaConLicencia ?? false,
        vencimientoLicencia: op.vencimientoLicencia || null,
        cuentaConTarjeton: op.cuentaConTarjeton ?? false,
        altaSeguro: nuevaAltaSeguro,
        fechaIngreso: normalizarFechaMedianoche(op.fechaIngreso),
        activo: true
      };

      await apiService.actualizarOperador(op.id, payload);
      showToast(`Personal "${op.nombre}" reactivado con alta de seguro actualizada`, "success");
      setReactivateModal({ show: false, operador: null });
      fetchInitialData();
    } catch (err) {
      console.error('Error al reactivar operador:', err);
      showToast("Error al reactivar operador: " + err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const getUnitsNames = (unidadesIds) => {
    if (!Array.isArray(unidadesIds) || unidadesIds.length === 0) return 'Ninguna';
    const names = unidadesIds.map(id => {
      const unit = availableUnits.find(u => (u.id === id || u.unidadId === id));
      return unit ? (unit.nombreUnidad || `Unidad`) : id;
    });
    return names.join(', ');
  };

  const filteredUnitsModal = modalRouteId
    ? availableUnits.filter(u => String(u.rutaId) === String(modalRouteId))
    : [];

  const operadoresPorRuta = routes.reduce((acc, ruta) => {
    const rId = String(ruta.id || ruta.rutaId);
    acc[rId] = {
      nombreRuta: ruta.nombreRuta || ruta.nombre || `Ruta ${rId}`,
      operadores: []
    };
    return acc;
  }, {});

  operadoresPorRuta['sin_asignacion'] = { nombreRuta: 'Personal Sin Unidad o Ruta Asignada', operadores: [] };

  operators.forEach(op => {
    let asignado = false;
    if (Array.isArray(op.unidadesIds) && op.unidadesIds.length > 0) {
      op.unidadesIds.forEach(uId => {
        const unidad = availableUnits.find(u => (u.id === uId || u.unidadId === uId));
        if (unidad && unidad.rutaId) {
          const rKey = String(unidad.rutaId);
          if (operadoresPorRuta[rKey]) {
            if (!operadoresPorRuta[rKey].operadores.some(o => o.id === op.id)) {
              operadoresPorRuta[rKey].operadores.push(op);
              asignado = true;
            }
          }
        }
      });
    }
    if (!asignado) {
      operadoresPorRuta['sin_asignacion'].operadores.push(op);
    }
  });

  return (
    <div className="panel-card" style={{ position: 'relative' }}>

      {/* TOAST FLOTANTE */}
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
          <UserPlus size={24} color="#4f46e5" />
          <div>
            <h2 className="panel-title">Gestión de Operadores y Postureros</h2>
            <p className="panel-desc">Control de personal ordenado por división de rutas y unidades asignadas.</p>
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
            <Plus size={18} /> Registrar Personal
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
          <div style={{ background: '#fff', padding: '28px', borderRadius: '14px', width: '100%', maxWidth: '650px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
                {editingId ? 'Editar Personal' : 'Registrar Nuevo Personal'}
              </h3>
              <button onClick={handleCloseModal} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '16px' }}>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Nombre Completo *</label>
                  <input
                    type="text"
                    placeholder="Ej. Juan Pérez"
                    value={form.nombre}
                    onChange={(e) => setForm(prev => ({ ...prev, nombre: e.target.value }))}
                    required
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Tipo de Personal *</label>
                  <select
                    value={form.tipoOperador}
                    onChange={(e) => setForm(prev => ({ ...prev, tipoOperador: e.target.value, unidadesIds: [] }))}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#fff', color: '#1e293b' }}
                  >
                    <option value="Operador">Operador (Una unidad)</option>
                    <option value="Posturero">Posturero (Múltiples unidades)</option>
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Fecha Ingreso</label>
                  <input
                    type="date"
                    value={extraerFechaInput(form.fechaIngreso)}
                    onChange={(e) => setForm(prev => ({
                      ...prev,
                      fechaIngreso: e.target.value ? `${e.target.value}T00:00:00` : null
                    }))}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Alta de Seguro (00:00:00)</label>
                  <input
                    type="date"
                    value={extraerFechaInput(form.altaSeguro)}
                    onChange={(e) => setForm(prev => ({
                      ...prev,
                      altaSeguro: e.target.value ? `${e.target.value}T00:00:00` : null
                    }))}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                  />
                </div>

                <div className="form-group" style={{ margin: 0, gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Vencimiento de Licencia</label>
                  <input
                    type="date"
                    value={extraerFechaInput(form.vencimientoLicencia)}
                    onChange={(e) => setForm(prev => ({ ...prev, vencimientoLicencia: e.target.value }))}
                    disabled={!form.cuentaConLicencia}
                    required={form.cuentaConLicencia}
                    style={{
                      width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px',
                      backgroundColor: !form.cuentaConLicencia ? '#f1f5f9' : '#fff',
                      cursor: !form.cuentaConLicencia ? 'not-allowed' : 'text'
                    }}
                  />
                </div>

                {editingId && (
                  <div className="form-group" style={{ margin: 0, gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Estatus del Personal</label>
                    <select
                      value={form.activo ? 'true' : 'false'}
                      onChange={(e) => {
                        const estaActivo = e.target.value === 'true';
                        setForm(prev => ({
                          ...prev,
                          activo: estaActivo,
                          altaSeguro: estaActivo && !prev.activo ? getFechaLocalMedianocheIso() : prev.altaSeguro
                        }));
                      }}
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#fff', color: '#1e293b' }}
                    >
                      <option value="true">Activo</option>
                      <option value="false">Inactivo</option>
                    </select>
                  </div>
                )}
              </div>

              {/* ASIGNACIÓN DE UNIDADES FILTRADAS POR RUTA */}
              <div style={{ marginBottom: '20px', background: '#f8fafc', padding: '16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Filtrar Unidades por Ruta para Asignación</label>
                <select
                  value={modalRouteId}
                  onChange={(e) => {
                    setModalRouteId(e.target.value);
                    setForm(prev => ({ ...prev, unidadesIds: [] }));
                  }}
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#fff', color: '#1e293b', marginBottom: '12px' }}
                >
                  <option value="">-- Seleccione una Ruta --</option>
                  {routes.map((r) => (
                    <option key={r.id || r.rutaId} value={r.id || r.rutaId}>
                      {r.nombreRuta || r.nombre}
                    </option>
                  ))}
                </select>

                <label style={{ fontSize: '13px', fontWeight: '600', color: '#334155', display: 'block', marginBottom: '8px' }}>
                  {form.tipoOperador === 'Operador' ? 'Seleccione la Unidad Asignada:' : 'Seleccione las Unidades Asignadas:'}
                </label>

                {!modalRouteId ? (
                  <p style={{ fontSize: '13px', color: '#64748b', fontStyle: 'italic' }}>Seleccione una ruta arriba para desplegar sus unidades.</p>
                ) : filteredUnitsModal.length === 0 ? (
                  <p style={{ fontSize: '13px', color: '#dc2626' }}>No hay unidades registradas para esta ruta.</p>
                ) : (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {filteredUnitsModal.map((uni) => {
                      const uId = uni.id || uni.unidadId;
                      const isSelected = form.unidadesIds.includes(uId);
                      return (
                        <button
                          type="button"
                          key={uId}
                          onClick={() => handleUnitSelection(uId)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            border: isSelected ? '1.5px solid var(--primary)' : '1.5px solid #cbd5e1',
                            backgroundColor: isSelected ? '#eef2ff' : '#fff',
                            color: isSelected ? 'var(--primary)' : '#334155',
                            display: 'flex', alignItems: 'center', gap: '6px'
                          }}
                        >
                          {uni.nombreUnidad || `Unidad`} {isSelected && <Check size={14} />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Checkboxes Documentales */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px', background: '#f8fafc', padding: '16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.cuentaConLicencia}
                    onChange={handleLicenciaChange}
                    style={{ width: '16px', height: '16px' }}
                  />
                  Licencia de Conducir Vigente
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.cuentaConTarjeton}
                    onChange={(e) => setForm(prev => ({ ...prev, cuentaConTarjeton: e.target.checked }))}
                    style={{ width: '16px', height: '16px' }}
                  />
                  Cuenta con Tarjetón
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
                  {editingId ? <Check size={16} /> : <UserPlus size={16} />}
                  {saving ? 'Guardando...' : editingId ? 'Guardar Cambios' : 'Registrar Personal'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* MODAL PERSONALIZADO DE DESACTIVACIÓN */}
      {deleteModal.show && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(0, 0, 0, 0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9998, backdropFilter: 'blur(3px)'
        }}>
          <div style={{ background: '#ffffff', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '400px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', textAlign: 'center' }}>
            <div style={{ width: '48px', height: '48px', background: '#fee2e2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
              <AlertTriangle size={24} color="#dc2626" />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', marginBottom: '8px' }}>¿Desactivar Personal?</h3>
            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '24px' }}>
              ¿Estás seguro de que deseas desactivar a <strong>"{deleteModal.nombre}"</strong>?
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

      {/* MODAL PERSONALIZADO DE REACTIVACIÓN */}
      {reactivateModal.show && reactivateModal.operador && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(0, 0, 0, 0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9998, backdropFilter: 'blur(3px)'
        }}>
          <div style={{ background: '#ffffff', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '420px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', textAlign: 'center' }}>
            <div style={{ width: '48px', height: '48px', background: '#f3e8ff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
              <RotateCcw size={24} color="#7e22ce" />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', marginBottom: '8px' }}>¿Dar de Alta Nuevamente?</h3>
            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '24px' }}>
              Se reactivará a <strong>"{reactivateModal.operador.nombre}"</strong> y se actualizará su fecha de alta de seguro a hoy (<strong>{formatFechaCorta(getFechaLocalMedianocheIso())}</strong>).
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setReactivateModal({ show: false, operador: null })}
                disabled={saving}
                style={{ flex: 1, padding: '10px', background: '#f1f5f9', color: '#334155', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
              >
                Cancelar
              </button>
              <button
                onClick={handleReactivateExecute}
                disabled={saving}
                style={{ flex: 1, padding: '10px', background: '#7e22ce', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: saving ? 'wait' : 'pointer' }}
              >
                {saving ? 'Activando...' : 'Sí, dar de alta'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VISTA POR DIVISIÓN DE RUTA */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando personal por rutas...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {Object.entries(operadoresPorRuta).map(([rKey, grupo]) => {
            if (rKey === 'sin_asignacion' && grupo.operadores.length === 0) return null;

            return (
              <div key={rKey} style={{ background: '#ffffff', border: '1px solid var(--border)', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>

                {/* ENCABEZADO DE DIVISIÓN DE RUTA */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '12px', borderBottom: '2px solid #e0e7ff' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ background: rKey === 'sin_asignacion' ? '#fee2e2' : '#e0e7ff', padding: '8px', borderRadius: '8px' }}>
                      <Route size={20} color={rKey === 'sin_asignacion' ? '#991b1b' : '#3730a3'} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: '700', color: rKey === 'sin_asignacion' ? '#991b1b' : '#1e1b4b', margin: 0 }}>
                        {grupo.nombreRuta}
                      </h3>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>
                        {grupo.operadores.length} {grupo.operadores.length === 1 ? 'personal registrado' : 'personal registrado'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* TABLA DE PERSONAL DE LA RUTA */}
                {grupo.operadores.length === 0 ? (
                  <div style={{ padding: '16px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', background: '#f8fafc', borderRadius: '8px', fontStyle: 'italic' }}>
                    No hay personal asignado a esta ruta actualmente.
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                      <thead>
                        <tr style={{ borderBottom: '1.5px solid #e2e8f0', color: '#64748b' }}>
                          <th style={{ padding: '10px' }}>Nombre</th>
                          <th style={{ padding: '10px' }}>Tipo</th>
                          <th style={{ padding: '10px' }}>Unidades Asignadas</th>
                          <th style={{ padding: '10px' }}>Estatus</th>
                          <th style={{ padding: '10px' }}>Licencia</th>
                          <th style={{ padding: '10px' }}>Vencimiento Lic.</th>
                          <th style={{ padding: '10px' }}>Tarjetón</th>
                          <th style={{ padding: '10px' }}>Alta Seguro</th>
                          <th style={{ padding: '10px' }}>Fecha Ingreso</th>
                          <th style={{ padding: '10px' }}>Fecha Baja</th>
                          <th style={{ padding: '10px', textAlign: 'right' }}>Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {grupo.operadores.map(op => {
                          const isInactivo = op.activo === false;

                          return (
                            <tr key={op.id} style={{ borderBottom: '1px solid #f1f5f9', background: isInactivo ? '#f8fafc' : 'transparent', opacity: isInactivo ? 0.65 : 1 }}>
                              <td style={{ padding: '12px 10px', fontWeight: '600', color: isInactivo ? '#64748b' : '#1e293b' }}>
                                {op.nombre}
                              </td>
                              <td style={{ padding: '12px 10px' }}>
                                <span style={{
                                  padding: '3px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: '600',
                                  backgroundColor: op.tipoOperador === 'Posturero' ? '#f3e8ff' : '#e0e7ff',
                                  color: op.tipoOperador === 'Posturero' ? '#7e22ce' : '#3730a3'
                                }}>
                                  {op.tipoOperador}
                                </span>
                              </td>
                              <td style={{ padding: '12px 10px', color: '#475569', fontWeight: '500', fontSize: '13px' }}>
                                {getUnitsNames(op.unidadesIds)}
                              </td>
                              <td style={{ padding: '12px 10px' }}>
                                {!isInactivo ? (
                                  <span style={{ color: '#16a34a', fontWeight: '600', fontSize: '12px', background: '#dcfce7', padding: '2px 8px', borderRadius: '4px' }}>Activo</span>
                                ) : (
                                  <span style={{ color: '#dc2626', fontWeight: '600', fontSize: '12px', background: '#fee2e2', padding: '2px 8px', borderRadius: '4px' }}>Inactivo</span>
                                )}
                              </td>
                              <td style={{ padding: '12px 10px' }}>
                                {op.cuentaConLicencia ? <CheckCircle2 size={18} color="#16a34a" /> : <XCircle size={18} color="#cbd5e1" />}
                              </td>
                              <td style={{ padding: '12px 10px', fontSize: '13px', color: '#64748b' }}>
                                {op.cuentaConLicencia && op.vencimientoLicencia
                                  ? formatFechaCorta(op.vencimientoLicencia)
                                  : 'N/A'}
                              </td>
                              <td style={{ padding: '12px 10px' }}>
                                {op.cuentaConTarjeton ? <CheckCircle2 size={18} color="#16a34a" /> : <XCircle size={18} color="#cbd5e1" />}
                              </td>
                              <td style={{ padding: '12px 10px', fontSize: '13px', color: '#64748b' }}>
                                {op.altaSeguro ? formatFechaCorta(op.altaSeguro) : '—'}
                              </td>
                              <td style={{ padding: '12px 10px', fontSize: '13px', color: '#64748b' }}>
                                {op.fechaIngreso ? formatFechaCorta(op.fechaIngreso) : '—'}
                              </td>
                              <td style={{ padding: '12px 10px', fontSize: '13px', color: '#64748b' }}>
                                {op.fechaBaja ? formatFechaCorta(op.fechaBaja) : '—'}
                              </td>
                              <td style={{ padding: '12px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                {isInactivo ? (
                                  <button
                                    type="button"
                                    onClick={() => setReactivateModal({ show: true, operador: op })}
                                    style={{
                                      display: 'inline-flex', alignItems: 'center', gap: '5px',
                                      background: '#f3e8ff', color: '#7e22ce', border: '1px solid #d8b4fe',
                                      borderRadius: '6px', padding: '5px 10px', fontSize: '12px', fontWeight: '600', cursor: 'pointer'
                                    }}
                                    title="Dar de alta nuevamente"
                                  >
                                    <RotateCcw size={14} /> Dar de alta
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleStartEdit(op)}
                                      style={{ background: 'none', border: 'none', cursor: 'pointer', marginRight: '12px' }}
                                      title="Editar Operador"
                                    >
                                      <Edit2 size={16} color="#4f46e5" />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => setDeleteModal({ show: true, id: op.id, nombre: op.nombre })}
                                      style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                                      title="Desactivar Operador"
                                    >
                                      <Trash2 size={16} color="#dc2626" />
                                    </button>
                                  </>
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
          })}
        </div>
      )}
    </div>
  );
}