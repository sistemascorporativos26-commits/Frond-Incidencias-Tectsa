import React, { useState, useEffect } from 'react';
import EventForm from '../components/EventForm';
import { apiService } from '../services/apiService';
import { obtenerAcciones } from '../hooks/usePermisos';

export default function FormView({
  onRecordCreated,
  acciones,
  puedeCrear: puedeCrearProp,
  puedeEditar: puedeEditarProp,
  puedeEliminar: puedeEliminarProp
}) {
  const accionesResueltas = acciones || obtenerAcciones(null, 'registro');
  const canCreate = Boolean(puedeCrearProp ?? accionesResueltas?.crear);
  const canEdit = Boolean(puedeEditarProp ?? accionesResueltas?.editar);
  const canDelete = Boolean(puedeEliminarProp ?? accionesResueltas?.eliminar);

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [rutas, setRutas] = useState([]);
  const [operadores, setOperadores] = useState([]);
  const [unidades, setUnidades] = useState([]);

  useEffect(() => {
    let isMounted = true;

    const fetchResources = async () => {
      try {
        const [rutasData, opsData, unitsData] = await Promise.all([
          apiService.getRutasActivas().catch(() => []),
          apiService.getOperadoresActivos().catch(() => []),
          apiService.getUnidadesActivas().catch(() => [])
        ]);

        isMounted && (() => {
          setRutas(Array.isArray(rutasData) ? rutasData : (rutasData?.datos || []));
          setOperadores(Array.isArray(opsData) ? opsData : (opsData?.datos || []));
          setUnidades(Array.isArray(unitsData) ? unitsData : (unitsData?.datos || []));
        })();
      } catch (err) {
        console.error('Error al cargar recursos activos de la API:', err);
      }
    };

    fetchResources();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (payload) => {
    canCreate && (await (async () => {
      setLoading(true);
      setSuccessMsg('');
      setErrorMsg('');

      try {
        await apiService.crearRegistro(payload);
        setSuccessMsg('Registro operativo guardado exitosamente en la API.');
        window.scrollTo({ top: 0, behavior: 'smooth' });

        typeof onRecordCreated === 'function' && onRecordCreated();
      } catch (err) {
        setErrorMsg(`Error al registrar en la API: ${err.message}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } finally {
        setLoading(false);
      }
    })());
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      {successMsg && (
        <div
          role="status"
          style={{
            background: '#f5f3ff',
            color: '#5b21b6',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '16px',
            border: '1px solid #ddd6fe',
            fontWeight: '600',
            fontSize: '14px'
          }}
        >
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          style={{
            background: '#ede9fe',
            color: '#4c1d95',
            padding: '12px 16px',
            borderRadius: '8px',
            marginBottom: '16px',
            border: '1px solid #c4b5fd',
            fontWeight: '600',
            fontSize: '14px'
          }}
        >
          {errorMsg}
        </div>
      )}

      <EventForm
        onSubmit={handleSubmit}
        loading={loading}
        rutas={rutas}
        operadores={operadores}
        unidades={unidades}
        acciones={accionesResueltas}
        puedeCrear={canCreate}
        puedeEditar={canEdit}
        puedeEliminar={canDelete}
      />
    </div>
  );
}