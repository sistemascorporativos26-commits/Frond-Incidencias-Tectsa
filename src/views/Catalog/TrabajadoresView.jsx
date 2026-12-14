import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  UserPlus,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Check,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { apiService } from '../../services/apiService';

const TIPOS_TRABAJADOR = [
  { value: 1, label: 'TECTSA' },
  { value: 2, label: 'HT' },
  { value: 3, label: 'EOC' },
];

const TIPO_MAP = {
  1: 'TECTSA',
  2: 'HT',
  3: 'EOC',
};

const getTrabajadorId = (item) => item?.id || item?.Id || item?._id || '';

const getTipoLabel = (tipo) => {
  const num = Number(tipo);
  return TIPO_MAP[num] || (tipo ? String(tipo) : 'TECTSA');
};

export default function TrabajadoresView() {
  const [trabajadores, setTrabajadores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Formulario alta / edición
  const [editingId, setEditingId] = useState(null);
  const [nombre, setNombre] = useState('');
  const [tipo, setTipo] = useState(1);

  // Sistema de Toast Flotante
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 4000);
  };

  const fetchInitialData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const response =
        typeof apiService.getTrabajadores === 'function'
          ? await apiService.getTrabajadores()
          : await apiService.obtenerTrabajadores();

      const lista = Array.isArray(response)
        ? response
        : (response?.datos || response?.items || []);
      setTrabajadores(lista);
    } catch (err) {
      console.error('Error al cargar trabajadores:', err);
      setErrorMsg('No se pudieron obtener los trabajadores del servidor.');
      showToast('Error al cargar trabajadores', 'error');
      setTrabajadores([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const limpiarFormulario = () => {
    setEditingId(null);
    setNombre('');
    setTipo(1);
  };

  // POST /api/Trabajador y PUT /api/Trabajador/{id}
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const nombreLimpio = nombre.trim();
    if (!nombreLimpio) {
      showToast('El nombre del trabajador es obligatorio', 'error');
      return;
    }

    setSaving(true);
    setErrorMsg('');

    // ==================== [QUITAR ESTO AL HABILITAR LA LISTA] ====================
    // Opción 1 (ACTIVA): Sin lista desplegable, manda tipo = 1 por defecto al registrar
    const payload = {
      nombre: nombreLimpio,
      tipo: editingId ? Number(tipo || 1) : 1,
    };
    // =============================================================================

    /* ================== [ACTIVAR ESTO AL HABILITAR LA LISTA] ==================
    // Opción 2 (COMENTADA): Usa el tipo seleccionado en la lista desplegable
    const payload = {
      nombre: nombreLimpio,
      tipo: Number(tipo || 1),
    };
    ============================================================================= */

    try {
      if (editingId) {
        if (typeof apiService.actualizarTrabajador === 'function') {
          await apiService.actualizarTrabajador(editingId, payload);
        } else {
          await apiService.updateTrabajador(editingId, payload);
        }
        showToast('Trabajador actualizado con éxito', 'success');
      } else {
        if (typeof apiService.crearTrabajador === 'function') {
          await apiService.crearTrabajador(payload);
        } else if (typeof apiService.registrarTrabajador === 'function') {
          await apiService.registrarTrabajador(payload);
        } else {
          await apiService.createTrabajador(payload);
        }
        showToast('Trabajador registrado con éxito', 'success');
      }

      limpiarFormulario();
      await fetchInitialData();
    } catch (err) {
      console.error('Error al guardar trabajador:', err);
      setErrorMsg(err.message || 'Error al guardar el trabajador.');
      showToast('Error al guardar trabajador', 'error');
    } finally {
      setSaving(false);
    }
  };

  // GET /api/Trabajador/{id} -> Obtener individual al editar
  const handleIniciarEdicion = async (trabajador) => {
    const id = getTrabajadorId(trabajador);
    try {
      const detalle =
        typeof apiService.getTrabajadorById === 'function'
          ? await apiService.getTrabajadorById(id)
          : typeof apiService.obtenerTrabajadorPorId === 'function'
            ? await apiService.obtenerTrabajadorPorId(id)
            : trabajador;
      const fuente = detalle || trabajador;
      setEditingId(id);
      setNombre(fuente?.nombre || fuente?.Nombre || '');
      setTipo(Number(fuente?.tipo ?? fuente?.Tipo ?? 1));
    } catch {
      setEditingId(id);
      setNombre(trabajador?.nombre || trabajador?.Nombre || '');
      setTipo(Number(trabajador?.tipo ?? trabajador?.Tipo ?? 1));
    }
  };

  // DELETE /api/Trabajador/{id}
  const handleEliminar = async (trabajador) => {
    const id = getTrabajadorId(trabajador);
    if (!id || deletingId) return;

    setDeletingId(id);
    try {
      if (typeof apiService.eliminarTrabajador === 'function') {
        await apiService.eliminarTrabajador(id);
      } else {
        await apiService.deleteTrabajador(id);
      }

      if (String(editingId) === String(id)) {
        limpiarFormulario();
      }
      showToast('Trabajador eliminado con éxito', 'success');
      await fetchInitialData();
    } catch (err) {
      console.error('Error al eliminar trabajador:', err);
      showToast('Error al eliminar trabajador: ' + err.message, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="panel-card" style={{ position: 'relative' }}>
      {/* TOAST FLOTANTE */}
      {toast.show && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 10000,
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
          }}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 size={20} />
          ) : (
            <AlertTriangle size={20} />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* CABECERA */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div className="panel-header-icon" style={{ margin: 0 }}>
          <Users size={24} color="#4f46e5" />
          <div>
            <h2 className="panel-title">Gestión de Trabajadores</h2>
            <p className="panel-desc">
              Registro, actualización y baja de trabajadores autorizados.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchInitialData}
          style={{
            background: '#f1f5f9',
            border: 'none',
            borderRadius: '8px',
            padding: '10px 14px',
            cursor: 'pointer',
            color: '#334155',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '13px',
            fontWeight: '600',
          }}
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Actualizar
        </button>
      </div>

      {errorMsg && (
        <div
          style={{
            background: '#fee2e2',
            color: '#dc2626',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '14px',
          }}
        >
           {errorMsg}
        </div>
      )}

      {/* FORMULARIO DE REGISTRO / ACTUALIZACIÓN */}
      <form
        onSubmit={handleSubmit}
        style={{
          marginBottom: '24px',
          background: '#f8fafc',
          padding: '16px',
          borderRadius: '10px',
          border: '1px solid #e2e8f0',
          display: 'flex',
          gap: '12px',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
        }}
      >
        <div style={{ flex: '1 1 260px' }}>
          <label
            htmlFor="trabajador-nombre"
            style={{
              display: 'block',
              fontSize: '12px',
              fontWeight: '600',
              marginBottom: '6px',
              color: '#334155',
            }}
          >
            Nombre Completo *
          </label>
          <input
            id="trabajador-nombre"
            type="text"
            placeholder="Ej. Juan Pérez Hernández"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
            style={{
              width: '100%',
              padding: '9px 12px',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              fontSize: '14px',
              background: '#fff',
              color: '#1e293b',
            }}
          />
        </div>

        {/* ==================== [QUITAR ESTO AL HABILITAR LA LISTA] ====================
            Opción 1 (ACTIVA): No se muestra ningún selector en pantalla; el tipo 1
            se envía automáticamente desde `handleSubmit` sin mostrarse aquí.
            ============================================================================= */}

        {/* ================== [ACTIVAR ESTO AL HABILITAR LA LISTA] ==================
            Opción 2 (COMENTADA): Lista desplegable con todas las opciones
            (1: TECTSA, 2: HT, 3: EOC). Descomenta este bloque junto con el `payload`
            marcado arriba en `handleSubmit`.
        <div style={{ minWidth: '180px' }}>
          <label
            htmlFor="trabajador-tipo"
            style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}
          >
            Tipo de Trabajador *
          </label>
          <select
            id="trabajador-tipo"
            value={tipo}
            onChange={(e) => setTipo(Number(e.target.value))}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', background: '#fff', color: '#1e293b' }}
          >
            {TIPOS_TRABAJADOR.map((op) => (
              <option key={op.value} value={op.value}>
                {op.label}
              </option>
            ))}
          </select>
        </div>
        ============================================================================= */}

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="submit"
            disabled={saving}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 18px',
              background: saving ? '#94a3b8' : 'var(--primary)',
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: saving ? 'not-allowed' : 'pointer',
              fontSize: '14px',
            }}
          >
            {editingId ? <Check size={16} /> : <UserPlus size={16} />}
            {saving
              ? 'Guardando...'
              : editingId
                ? 'Actualizar'
                : 'Registrar Trabajador'}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={limpiarFormulario}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 14px',
                background: '#f1f5f9',
                color: '#334155',
                border: 'none',
                borderRadius: '8px',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '14px',
              }}
            >
              <X size={16} /> Cancelar
            </button>
          )}
        </div>
      </form>

      {/* TABLA */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
          Cargando trabajadores del sistema...
        </div>
      ) : trabajadores.length === 0 ? (
        <div
          style={{
            padding: '40px',
            textAlign: 'center',
            color: '#94a3b8',
            background: '#f8fafc',
            borderRadius: '10px',
            border: '1px dashed #cbd5e1',
          }}
        >
          No hay trabajadores registrados aún.
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              textAlign: 'left',
              fontSize: '14px',
            }}
          >
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#64748b' }}>
                <th style={{ padding: '10px' }}>Nombre Completo</th>
                <th style={{ padding: '10px' }}>Empresa</th>
                <th style={{ padding: '10px', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {trabajadores.map((item, idx) => {
                const id = getTrabajadorId(item) || idx;
                const nombreItem =
                  item?.nombre || item?.Nombre || 'Trabajador sin nombre';
                const tipoItem = item?.tipo ?? item?.Tipo ?? 1;

                return (
                  <tr
                    key={id}
                    style={{
                      borderBottom: '1px solid #e2e8f0',
                      backgroundColor:
                        String(editingId) === String(id)
                          ? '#eef2ff'
                          : 'transparent',
                    }}
                  >
                    <td
                      style={{
                        padding: '12px 10px',
                        fontWeight: '600',
                        color: '#1e293b',
                      }}
                    >
                      {nombreItem}
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          fontWeight: '600',
                          backgroundColor: '#e0e7ff',
                          color: '#3730a3',
                        }}
                      >
                        {getTipoLabel(tipoItem)}
                      </span>
                    </td>
                    <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                      <div
                        style={{
                          display: 'inline-flex',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleIniciarEdicion(item)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: '#4f46e5',
                          }}
                          title="Editar Trabajador"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === id}
                          onClick={() => handleEliminar(item)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: deletingId === id ? 'wait' : 'pointer',
                            color: '#dc2626',
                          }}
                          title="Eliminar Trabajador"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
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