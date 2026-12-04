import { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/apiService';

const ACCIONES_BASE = Object.freeze({
  consultar: false,
  crear: false,
  editar: false,
  eliminar: false,
});

export function normalizarPermisos(raw) {
  const lista = Array.isArray(raw) ? raw : (raw?.modulos || []);
  const porModulo = {};

  lista.forEach((item) => {
    const clave = item.modulo || item.clave;
    clave && (porModulo[clave] = {
      ...item,
      clave,
      acciones: { ...ACCIONES_BASE, ...(item.acciones || {}) },
    });
  });

  return {
    ...(typeof raw === 'object' && !Array.isArray(raw) ? raw : {}),
    modulos: lista.map((item) => {
      const clave = item.modulo || item.clave;
      return porModulo[clave] || item;
    }),
    porModulo,
  };
}

export function obtenerAcciones(permisos, claveModulo) {
  return {
    ...ACCIONES_BASE,
    ...(permisos?.porModulo?.[claveModulo]?.acciones || {}),
  };
}

export function usePermisos(token) {
  const [permisos, setPermisos] = useState(null);
  const [cargandoPermisos, setCargandoPermisos] = useState(Boolean(token));
  const [errorPermisos, setErrorPermisos] = useState(null);

  const cargarPermisos = useCallback(async () => {
    const sinToken = !token;
    sinToken && setPermisos(null);
    sinToken && setErrorPermisos(null);
    sinToken && setCargandoPermisos(false);

    return !sinToken && (async () => {
      setCargandoPermisos(true);
      setErrorPermisos(null);
      try {
        const respuesta = await apiService.getMisPermisos();
        setPermisos(normalizarPermisos(respuesta));
      } catch (error) {
        console.error('Error al cargar permisos:', error);
        setErrorPermisos(error.message || 'No se pudieron cargar los permisos.');
        setPermisos(null);
      } finally {
        setCargandoPermisos(false);
      }
    })();
  }, [token]);

  useEffect(() => {
    cargarPermisos();
  }, [cargarPermisos]);

  const accionesPorModulo = (claveModulo) => obtenerAcciones(permisos, claveModulo);

  return {
    permisos,
    setPermisos,
    cargandoPermisos,
    errorPermisos,
    recargarPermisos: cargarPermisos,
    accionesPorModulo,
  };
}