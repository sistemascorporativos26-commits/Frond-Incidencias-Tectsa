import React, { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

import { apiService } from '../services/apiService';

const DEPARTAMENTOS = [
  { label: 'Supervisión', value: 'Supervision' },
  { label: 'Tesorería', value: 'Tesoreria' },
  { label: 'Mantenimiento', value: 'Mantenimiento' }
];

const ACCIONES_INICIALES = {
  consultar: false,
  crear: false,
  editar: false,
  eliminar: false
};

export default function PermisosView() {
  const [departamentoSeleccionado, setDepartamentoSeleccionado] =
    useState('Supervision');

  const [modulosCatalogo, setModulosCatalogo] = useState([]);
  const [permisosMap, setPermisosMap] = useState({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [toast, setToast] = useState({
    show: false,
    message: '',
    type: 'success'
  });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });

    setTimeout(() => {
      setToast(prev => ({ ...prev, show: false }));
    }, 4000);
  };

  // CARGAR MÓDULOS Y PERMISOS
  const cargarDatosPermisos = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');

    try {
      // 1. Obtener catálogo de módulos
      const respuestaModulos = await apiService.getModulos();

      const modulosLista = Array.isArray(respuestaModulos)
        ? respuestaModulos
        : [];

      setModulosCatalogo(modulosLista);

      // 2. Obtener permisos del departamento
      const respuestaPermisos =
        await apiService.getPermisosPorDepartamento(
          departamentoSeleccionado
        );

      const permisosDepartamento = Array.isArray(respuestaPermisos)
        ? respuestaPermisos
        : [];

      // 3. Relacionar permisos con el catálogo mediante la clave
      const mapaInicial = {};

      modulosLista.forEach(modulo => {
        const existente = permisosDepartamento.find(
          permiso =>
            permiso.modulo?.toLowerCase() === modulo.clave?.toLowerCase()
        );

        mapaInicial[modulo.clave] = {
          id: existente?.id || existente?._id || null,
          modulo: modulo.clave,

          habilitado: existente
            ? Boolean(existente.habilitado)
            : false,

          acciones: {
            consultar: Boolean(existente?.acciones?.consultar),
            crear: Boolean(existente?.acciones?.crear),
            editar: Boolean(existente?.acciones?.editar),
            eliminar: Boolean(existente?.acciones?.eliminar)
          }
        };
      });

      setPermisosMap(mapaInicial);

    } catch (error) {
      console.error('Error al cargar permisos:', error);

      setErrorMsg(
        error.message || 'No se pudo cargar la configuración de permisos.'
      );

      showToast('Error al cargar los permisos', 'error');

    } finally {
      setLoading(false);
    }
  }, [departamentoSeleccionado]);

  useEffect(() => {
    cargarDatosPermisos();
  }, [cargarDatosPermisos]);

  // HABILITAR O DESHABILITAR UN MÓDULO
  const handleToggleModuloHabilitado = (claveModulo) => {
    setPermisosMap(prev => {
      const actual = prev[claveModulo];

      if (!actual) return prev;

      const nuevoHabilitado = !actual.habilitado;

      return {
        ...prev,
        [claveModulo]: {
          ...actual,
          habilitado: nuevoHabilitado,

          // Si se deshabilita el módulo, se desactivan todas sus acciones
          acciones: nuevoHabilitado
            ? actual.acciones
            : { ...ACCIONES_INICIALES }
        }
      };
    });
  };

  // ACTIVAR O DESACTIVAR ACCIONES
  const handleToggleAccion = (claveModulo, accionKey) => {
    setPermisosMap(prev => {
      const actual = prev[claveModulo];

      if (!actual || !actual.habilitado) return prev;

      return {
        ...prev,
        [claveModulo]: {
          ...actual,
          acciones: {
            ...actual.acciones,
            [accionKey]: !actual.acciones[accionKey]
          }
        }
      };
    });
  };

  // GUARDAR CAMBIOS EN MONGODB
  const handleGuardarCambios = async () => {
    if (saving) return;

    setSaving(true);
    setErrorMsg('');

    try {
      const permisos = Object.values(permisosMap);

      // Cada módulo se crea o actualiza según exista en MongoDB
      for (const permiso of permisos) {
        if (permiso.id) {
          // DTO: ActualizarPermisoDepartamentoDto
          const payloadActualizar = {
            habilitado: permiso.habilitado,
            acciones: permiso.acciones
          };

          await apiService.actualizarPermisoDepartamento(
            permiso.id,
            payloadActualizar
          );

        } else {
          // DTO: CrearPermisoDepartamentoDto
          const payloadCrear = {
            departamento: departamentoSeleccionado,
            modulo: permiso.modulo,
            habilitado: permiso.habilitado,
            acciones: permiso.acciones
          };

          await apiService.crearPermisoDepartamento(payloadCrear);
        }
      }

      showToast('Permisos guardados correctamente', 'success');

      // Volver a consultar lo que realmente quedó guardado
      await cargarDatosPermisos();

    } catch (error) {
      console.error('Error al guardar permisos:', error);

      setErrorMsg(
        error.message || 'No se pudieron guardar los cambios.'
      );

      showToast('Error al guardar los permisos', 'error');

    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="panel-card" style={{ position: 'relative' }}>

      {/* NOTIFICACIÓN */}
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
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontWeight: '600',
            boxShadow: '0 10px 15px -3px rgba(124, 58, 237, 0.25)'
          }}
        >
          {toast.type === 'success'
            ? <CheckCircle2 size={20} />
            : <AlertTriangle size={20} />}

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
          gap: '16px'
        }}
      >
        <div className="panel-header-icon" style={{ margin: 0 }}>
          <Shield size={24} color="#7c3aed" />

          <div>
            <h2 className="panel-title">
              Administración de Permisos
            </h2>

            <p className="panel-desc">
              Configuración de módulos y acciones por departamento.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>

          <button
            onClick={cargarDatosPermisos}
            disabled={loading || saving}
            style={{
              background: '#f5f3ff',
              color: '#5b21b6',
              border: '1px solid #ddd6fe',
              borderRadius: '8px',
              padding: '10px 14px',
              fontWeight: '600',
              cursor: loading || saving ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RefreshCw size={14} />
            Actualizar
          </button>

          <button
            onClick={handleGuardarCambios}
            disabled={saving || loading}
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
              cursor: saving || loading ? 'not-allowed' : 'pointer'
            }}
          >
            <Save size={18} />
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>

        </div>
      </div>

      {/* ERRORES */}
      {errorMsg && (
        <div
          style={{
            background: '#ede9fe',
            color: '#4c1d95',
            border: '1px solid #c4b5fd',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '20px',
            fontWeight: '600',
            fontSize: '14px'
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* SELECTOR DE DEPARTAMENTO */}
      <div
        style={{
          background: '#faf5ff',
          padding: '16px',
          borderRadius: '10px',
          border: '1px solid #ddd6fe',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          flexWrap: 'wrap'
        }}
      >
        <label style={{ fontSize: '14px', fontWeight: '700', color: '#4c1d95' }}>
          Seleccionar departamento:
        </label>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {DEPARTAMENTOS.map(depto => {
            const seleccionado = departamentoSeleccionado === depto.value;

            return (
              <button
                key={depto.value}
                onClick={() => setDepartamentoSeleccionado(depto.value)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: seleccionado
                    ? '2px solid #7c3aed'
                    : '1px solid #ddd6fe',
                  background: seleccionado
                    ? '#ede9fe'
                    : '#fff',
                  color: seleccionado
                    ? '#5b21b6'
                    : '#475569',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                {depto.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* CATÁLOGO DE MÓDULOS */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#7c3aed', fontWeight: '600' }}>
          Cargando configuración de módulos...
        </div>
      ) : modulosCatalogo.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
          No hay módulos registrados en el catálogo.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '20px'
          }}
        >
          {modulosCatalogo.map(modulo => {
            const clave = modulo.clave;
            const permisoActual = permisosMap[clave];

            if (!permisoActual) return null;

            return (
              <div
                key={clave}
                style={{
                  background: '#fff',
                  border: permisoActual.habilitado
                    ? '1px solid #ddd6fe'
                    : '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px'
                }}
              >

                {/* INFORMACIÓN DEL MÓDULO */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '1px solid #f1f5f9',
                    paddingBottom: '10px'
                  }}
                >
                  <div>
                    <h4 style={{ margin: 0, fontSize: '16px', color: '#1e293b' }}>
                      {modulo.nombre}
                    </h4>

                    <span style={{ fontSize: '12px', color: '#64748b' }}>
                      Clave: {clave}
                    </span>
                  </div>

                  <button
                    onClick={() => handleToggleModuloHabilitado(clave)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: permisoActual.habilitado
                        ? '1px solid #c4b5fd'
                        : '1px solid #e2e8f0',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      background: permisoActual.habilitado
                        ? '#ede9fe'
                        : '#f8fafc',
                      color: permisoActual.habilitado
                        ? '#5b21b6'
                        : '#64748b'
                    }}
                  >
                    {permisoActual.habilitado
                      ? 'Habilitado'
                      : 'Deshabilitado'}
                  </button>
                </div>

                <div style={{ fontSize: '12px', color: '#64748b' }}>
                  Módulo habilitado:{' '}
                  <strong style={{ color: permisoActual.habilitado ? '#5b21b6' : '#475569' }}>
                    {permisoActual.habilitado ? 'Sí' : 'No'}
                  </strong>
                </div>

                {/* ACCIONES */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '8px'
                  }}
                >
                  {[
                    { key: 'consultar', label: 'Consultar' },
                    { key: 'crear', label: 'Crear' },
                    { key: 'editar', label: 'Editar' },
                    { key: 'eliminar', label: 'Eliminar' }
                  ].map(accion => {
                    const activo =
                      permisoActual.acciones[accion.key];

                    const deshabilitado =
                      !permisoActual.habilitado;

                    return (
                      <button
                        key={accion.key}
                        disabled={deshabilitado}
                        onClick={() =>
                          handleToggleAccion(clave, accion.key)
                        }
                        style={{
                          padding: '8px 10px',
                          borderRadius: '6px',
                          border: activo
                            ? '1px solid #c4b5fd'
                            : '1px solid #e2e8f0',
                          background: activo ? '#f5f3ff' : '#fff',
                          color: activo ? '#6d28d9' : '#64748b',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: deshabilitado ? 'not-allowed' : 'pointer',
                          opacity: deshabilitado ? 0.6 : 1,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <span>{accion.label}</span>
                        <span>
                          {activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </button>
                    );
                  })}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}