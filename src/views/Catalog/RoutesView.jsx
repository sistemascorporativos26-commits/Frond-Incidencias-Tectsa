import React, { useState, useEffect } from 'react';
import { MapPin, Plus, Edit2, Trash2, RefreshCw, CheckCircle2, XCircle, X, AlertTriangle } from 'lucide-react';
import { apiService } from '../../services/apiService';

export default function RoutesView() {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Notificación flotante (Toast)
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' }); // type: 'success' | 'error'

  // Modal de confirmación para desactivar
  const [deleteModal, setDeleteModal] = useState({ show: false, id: null, nombre: '' });

  // Estado único del formulario
  const [form, setForm] = useState({
    id: null,
    nombre: '',
    activa: true
  });

  useEffect(() => {
    fetchRoutes();
  }, []);

  // Función para mostrar notificaciones flotantes temporales
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 4000); // Se oculta sola a los 4 segundos
  };

  const fetchRoutes = async () => {
    setLoading(true);
    try {
      const data = await apiService.getRutas();
      setRoutes(data || []);
    } catch (err) {
      console.error('Error al cargar rutas:', err);
      showToast('No se pudieron obtener las rutas del servidor.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (form.id) {
        await apiService.actualizarRuta(form.id, {
          nombre: form.nombre,
          activa: form.activa
        });
        showToast(`¡Ruta "${form.nombre}" actualizada con éxito!`, 'success');
      } else {
        await apiService.crearRuta({
          nombre: form.nombre,
          activa: true
        });
        showToast('¡Ruta registrada con éxito!', 'success');
      }

      handleCancelForm();
      fetchRoutes();
    } catch (err) {
      console.error('Error al guardar ruta:', err);
      showToast(err.message || 'Error al procesar la ruta.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (route) => {
    if (!route.activa) return;

    setForm({
      id: route.id,
      nombre: route.nombre,
      activa: route.activa ?? true
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelForm = () => {
    setForm({
      id: null,
      nombre: '',
      activa: true
    });
  };

  // Abrir modal personalizado de confirmación
  const confirmDelete = (id, nombre) => {
    setDeleteModal({ show: true, id, nombre });
  };

  // Ejecutar la desactivación real tras confirmar en el modal
  const handleDeleteExecute = async () => {
    try {
      await apiService.eliminarRuta(deleteModal.id);
      showToast(`La ruta "${deleteModal.nombre}" ha sido desactivada correctamente.`, 'success');
      setDeleteModal({ show: false, id: null, nombre: '' });
      fetchRoutes();
    } catch (err) {
      console.error('Error al eliminar ruta:', err);
      showToast(err.message || 'No se pudo desactivar la ruta. Es posible que tenga unidades activas.', 'error');
      setDeleteModal({ show: false, id: null, nombre: '' });
    }
  };

  return (
    <div className="panel-card" style={{ position: 'relative' }}>
      
      {/* 🚀 NOTIFICACIÓN FLOTANTE (TOAST) EN LA ESQUINA INFERIOR DERECHA */}
      {toast.show && (
        <div style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 9999,
          background: toast.type === 'success' ? '#10b981' : '#ef4444',
          color: '#fff',
          padding: '14px 20px',
          borderRadius: '10px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontWeight: '600',
          fontSize: '14px',
          animation: 'fadeIn 0.3s ease-in-out'
        }}>
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* 🛑 MODAL PERSONALIZADO DE CONFIRMACIÓN */}
      {deleteModal.show && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 9998,
          backdropFilter: 'blur(3px)'
        }}>
          <div style={{
            background: '#ffffff',
            padding: '24px',
            borderRadius: '12px',
            width: '100%',
            maxWidth: '400px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            textAlign: 'center'
          }}>
            <div style={{ width: '48px', height: '48px', background: '#fee2e2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
              <AlertTriangle size={24} color="#dc2626" />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', marginBottom: '8px' }}>¿Desactivar Ruta?</h3>
            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '24px' }}>
              ¿Estás seguro de que deseas desactivar la ruta <strong>"{deleteModal.nombre}"</strong>? No se podrá desactivar si cuenta con unidades activas asociadas.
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

      {/* Cabecera */}
      <div className="panel-header-icon">
        <MapPin size={24} color="#4f46e5" />
        <div>
          <h2 className="panel-title">Gestión de Rutas Operativas</h2>
          <p className="panel-desc">Alta, configuración y control de trayectos del sistema.</p>
        </div>
      </div>

      {/* Formulario Principal */}
      <form 
        onSubmit={handleSubmitForm} 
        style={{ 
          marginBottom: '32px', 
          background: form.id ? '#faf5ff' : '#f8fafc', 
          padding: '20px', 
          borderRadius: '10px', 
          border: form.id ? '1.5px solid #7c3aed' : '1px solid var(--border)' 
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: '600', margin: 0, color: form.id ? '#6d28d9' : 'var(--text-main)' }}>
            {form.id ? `✏️ Editando Ruta: "${form.nombre}"` : 'Registrar Nueva Ruta'}
          </h3>
          {form.id && (
            <button 
              type="button" 
              onClick={handleCancelForm}
              style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '12px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              <X size={14} /> Cancelar Edición
            </button>
          )}
        </div>
        
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ flex: '1', minWidth: '260px', margin: 0 }}>
            <label>Nombre de la Ruta</label>
            <input 
              type="text" 
              placeholder="Ej. Tula - Tepeji" 
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              required
            />
          </div>

          <button 
            type="submit" 
            disabled={saving}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              padding: '10px 18px', 
              background: form.id ? '#7c3aed' : 'var(--primary)', 
              color: '#fff', 
              border: 'none', 
              borderRadius: '6px', 
              fontWeight: '600', 
              cursor: saving ? 'wait' : 'pointer', 
              height: '41px' 
            }}
          >
            {form.id ? <Edit2 size={16} /> : <Plus size={16} />} 
            {saving ? 'Guardando...' : form.id ? 'Actualizar Ruta' : 'Guardar Ruta'}
          </button>
        </div>
      </form>

      {/* Listado de Rutas */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-main)' }}>
            Rutas Registradas ({routes.length})
          </h3>
          <button onClick={fetchRoutes} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px' }}>
            <RefreshCw size={14} /> Actualizar
          </button>
        </div>

        {loading ? (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando rutas...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '10px' }}>Nombre de Ruta</th>
                  <th style={{ padding: '10px' }}>Estatus</th>
                  <th style={{ padding: '10px', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {routes.length === 0 ? (
                  <tr>
                    <td colSpan="3" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No hay rutas registradas aún.
                    </td>
                  </tr>
                ) : (
                  routes.map((r) => {
                    const isInactiva = !r.activa;
                    const isBeingEdited = form.id === r.id;

                    return (
                      <tr 
                        key={r.id} 
                        style={{ 
                          borderBottom: '1px solid var(--border)', 
                          background: isBeingEdited ? '#f5f3ff' : isInactiva ? '#f8fafc' : 'transparent',
                          opacity: isInactiva ? 0.65 : 1
                        }}
                      >
                        <td style={{ padding: '12px 10px', fontWeight: '600', color: isInactiva ? '#64748b' : 'var(--text-main)' }}>
                          {r.nombre}
                        </td>
                        <td style={{ padding: '12px 10px' }}>
                          {r.activa ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#16a34a', fontWeight: '500', fontSize: '13px' }}>
                              Activo
                            </span>
                          ) : (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#dc2626', fontWeight: '500', fontSize: '13px' }}>
                              Inactivo
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                          <button 
                            onClick={() => handleStartEdit(r)} 
                            disabled={isInactiva}
                            style={{ 
                              background: 'none', 
                              border: 'none', 
                              cursor: isInactiva ? 'not-allowed' : 'pointer', 
                              marginRight: '12px',
                              opacity: isInactiva ? 0.3 : 1 
                            }} 
                            title={isInactiva ? "No se puede editar una ruta inactiva" : "Editar Ruta en Formulario"}
                          >
                            <Edit2 size={16} color={isInactiva ? "#94a3b8" : "#4f46e5"} />
                          </button>

                          <button 
                            onClick={() => confirmDelete(r.id, r.nombre)} 
                            disabled={isInactiva}
                            style={{ 
                              background: 'none', 
                              border: 'none', 
                              cursor: isInactiva ? 'not-allowed' : 'pointer',
                              opacity: isInactiva ? 0.3 : 1 
                            }} 
                            title={isInactiva ? "La ruta ya se encuentra inactiva" : "Desactivar Ruta"}
                          >
                            <Trash2 size={16} color={isInactiva ? "#94a3b8" : "#dc2626"} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}