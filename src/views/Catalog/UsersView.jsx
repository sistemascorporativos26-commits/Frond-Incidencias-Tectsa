import React, { useState, useEffect } from 'react';
import { Users, UserPlus, RefreshCw, X, AlertTriangle, CheckCircle2, Trash2, Shield } from 'lucide-react';
import { apiService } from '../../services/apiService';

export default function UsersView() {
  const [users, setUsers] = useState([]);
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

  // Estado del formulario
  const [form, setForm] = useState({
    nombre: '',
    usuarioNombre: '',
    password: '', // Coincide exactamente con el curl
    rol: 'Usuario',
    departamento: 'Supervision'
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await apiService.getUsuarios();
      setUsers(response || []);
    } catch (err) {
      console.error('Error al cargar usuarios:', err);
      setErrorMsg('No se pudieron obtener los usuarios del servidor.');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    setForm({
      nombre: '',
      usuarioNombre: '',
      password: '',
      rol: 'Usuario',
      departamento: 'Supervision'
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    
    setSaving(true);
    setErrorMsg('');

    try {
      // 🎯 Payload limpio exactamente igual al cURL que funciona
      const payload = {
        nombre: form.nombre,
        usuarioNombre: form.usuarioNombre,
        password: form.password, // Enviando 'password' como lo pide .NET
        rol: form.rol,
        departamento: form.departamento
      };

      await apiService.registrarUsuario(payload);

      showToast("Usuario registrado con éxito", "success");
      setIsModalOpen(false);
      fetchInitialData();
    } catch (err) {
      console.error('Error al registrar usuario:', err);
      setErrorMsg(err.message || 'Error al guardar el usuario.');
      showToast("Error al registrar el usuario", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExecute = async () => {
    try {
      await apiService.eliminarUsuario(deleteModal.id);
      showToast(`Usuario "${deleteModal.nombre}" eliminado con éxito`, "success");
      setDeleteModal({ show: false, id: null, nombre: '' });
      fetchInitialData();
    } catch (err) {
      showToast("Error al eliminar usuario: " + err.message, "error");
      setDeleteModal({ show: false, id: null, nombre: '' });
    }
  };

  const getRolBadge = (rol) => {
    const isAdmon = rol === 'Administrador' || rol === 'TI';
    return (
      <span style={{ padding: '3px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: '600', backgroundColor: isAdmon ? '#e0e7ff' : '#f1f5f9', color: isAdmon ? '#3730a3' : '#334155' }}>
        {rol}
      </span>
    );
  };

  const getDepartamentoBadge = (depto) => {
    return (
      <span style={{ padding: '3px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: '500', backgroundColor: '#f3e8ff', color: '#7e22ce' }}>
        {depto}
      </span>
    );
  };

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

      {/* CABECERA */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="panel-header-icon" style={{ margin: 0 }}>
          <Users size={24} color="#4f46e5" />
          <div>
            <h2 className="panel-title">Gestión de Usuarios</h2>
            <p className="panel-desc">Control de accesos del personal, roles y departamentos autorizados.</p>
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
            <UserPlus size={18} /> Registrar Usuario
          </button>
        </div>
      </div>

      {errorMsg && (
        <div style={{ background: '#fee2e2', color: '#dc2626', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>
          ⚠️ {errorMsg}
        </div>
      )}

      {/* MODAL DE REGISTRO */}
      {isModalOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999, backdropFilter: 'blur(4px)', padding: '16px'
        }}>
          <div style={{ background: '#fff', padding: '28px', borderRadius: '14px', width: '100%', maxWidth: '550px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
                Registrar Nuevo Usuario
              </h3>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Nombre Completo *</label>
                  <input 
                    type="text" 
                    placeholder="Nombre Completo" 
                    value={form.nombre}
                    onChange={(e) => setForm({...form, nombre: e.target.value})}
                    required
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Nombre de Usuario *</label>
                  <input 
                    type="text" 
                    placeholder="Nombre de Usuario" 
                    value={form.usuarioNombre}
                    onChange={(e) => setForm({...form, usuarioNombre: e.target.value})}
                    required
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Contraseña *</label>
                  <input 
                    type="password" 
                    placeholder="••••••••" 
                    value={form.password}
                    onChange={(e) => setForm({...form, password: e.target.value})}
                    required
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Rol *</label>
                  <select
                    value={form.rol}
                    onChange={(e) => setForm({...form, rol: e.target.value})}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#fff', color: '#1e293b' }}
                  >
                    <option value="Usuario">Usuario</option>
                    <option value="Administrador">Administrador</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Departamento *</label>
                  <select
                    value={form.departamento}
                    onChange={(e) => setForm({...form, departamento: e.target.value})}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#fff', color: '#1e293b' }}
                  >
                    <option value="Supervision">Supervisión</option>
                    <option value="Tesoreria">Tesorería</option>
                    <option value="Mantenimiento">Mantenimiento</option>
                   {/* <option value="TI">TI</option>*/}
                  </select>
                </div>

              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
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
                  style={{ padding: '10px 20px', background: saving ? '#94a3b8' : 'var(--primary)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <UserPlus size={16} /> {saving ? 'Guardando...' : 'Guardar Usuario'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* MODAL DE ELIMINACIÓN */}
      {deleteModal.show && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(0, 0, 0, 0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9998, backdropFilter: 'blur(3px)'
        }}>
          <div style={{ background: '#ffffff', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '400px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', textAlign: 'center' }}>
            <div style={{ width: '48px', height: '48px', background: '#fee2e2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
              <AlertTriangle size={24} color="#dc2626" />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#1e293b', marginBottom: '8px' }}>¿Eliminar Usuario?</h3>
            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '24px' }}>
              ¿Estás seguro de que deseas eliminar al usuario <strong>"{deleteModal.nombre}"</strong>?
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
                Sí, eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TABLA */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>Cargando usuarios del sistema...</div>
      ) : users.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8', background: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1' }}>
          No hay usuarios registrados aún.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#64748b' }}>
                <th style={{ padding: '10px' }}>Nombre Completo</th>
                <th style={{ padding: '10px' }}>Usuario</th>
                <th style={{ padding: '10px' }}>Rol</th>
                <th style={{ padding: '10px' }}>Departamento</th>
                <th style={{ padding: '10px', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => {
                const uId = u.id || u.usuarioId || u._id;
                return (
                  <tr key={uId} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '12px 10px', fontWeight: '600', color: '#1e293b' }}>
                      {u.nombre}
                    </td>
                    <td style={{ padding: '12px 10px', color: '#475569', fontFamily: 'monospace' }}>
                      @{u.usuarioNombre}
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      {getRolBadge(u.rol)}
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      {getDepartamentoBadge(u.departamento)}
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                      <button 
                        onClick={() => setDeleteModal({ show: true, id: uId, nombre: u.nombre })} 
                        style={{ background: 'none', border: 'none', cursor: 'pointer' }} 
                        title="Eliminar Usuario"
                      >
                        <Trash2 size={16} color="#dc2626" />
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
}