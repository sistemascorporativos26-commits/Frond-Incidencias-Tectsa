import { useState, useEffect, useCallback, useMemo } from 'react';
import { apiService } from '../services/apiService';

const esActivo = (item) => {
  if (!item) return false;
  if (typeof item.Activo === 'boolean') return item.Activo;
  if (typeof item.activo === 'boolean') return item.activo;
  if (typeof item.activa === 'boolean') return item.activa;
  if (typeof item.Activa === 'boolean') return item.Activa;
  const estado = item.activa ?? item.activo ?? item.estado ?? item.Estado ?? item.estatus ?? item.Estatus;
  return estado !== false && estado !== 0;
};

export function useCatalogos(token, activeTab) {
  const [unidades, setUnidades] = useState([]);
  const [operadores, setOperadores] = useState([]);
  const [rutas, setRutas] = useState([]);
  const [loadingCatalogos, setLoadingCatalogos] = useState(false);

  const cargarCatalogos = useCallback(async () => {
    if (!token) return;
    setLoadingCatalogos(true);
    try {
      const [resUnidades, resOperadores, resRutas] = await Promise.all([
        apiService.getUnidades ? apiService.getUnidades() : apiService.apiFetch?.('/Unidad') || [],
        apiService.getOperadores ? apiService.getOperadores() : apiService.apiFetch?.('/Operador') || [],
        apiService.getRutas ? apiService.getRutas() : apiService.apiFetch?.('/Ruta') || []
      ]);

      setUnidades(Array.isArray(resUnidades) ? resUnidades : []);
      setOperadores(Array.isArray(resOperadores) ? resOperadores : []);
      setRutas(Array.isArray(resRutas) ? resRutas : []);
    } catch (err) {
      console.error('Error al actualizar catalogos globales:', err);
    } finally {
      setLoadingCatalogos(false);
    }
  }, [token]);

  useEffect(() => {
    cargarCatalogos();
  }, [cargarCatalogos, activeTab]);

  const unidadesActivas = useMemo(() => unidades.filter(esActivo), [unidades]);
  const operadoresActivos = useMemo(() => operadores.filter(esActivo), [operadores]);
  const rutasActivas = useMemo(() => rutas.filter(esActivo), [rutas]);

  
  return {
    unidades,
    operadores,
    rutas,
    unidadesActivas,
    operadoresActivos,
    rutasActivas,
    loadingCatalogos,
    recargarCatalogos: cargarCatalogos
  };
}