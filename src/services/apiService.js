// Configuración base de tu backend real
const BASE_URL = import.meta.env.VITE_API_BASE_URL;

/**
 * Petición genérica con manejo de errores JSON, soporte para FormData (multipart)
 * e intercepción de token vencido (401)
 */
async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('jwt_token');
  const isFormData = options.body instanceof FormData;
  const esLogin = endpoint === '/Auth/login' || options.skipAuthRedirect === true;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers,
  };

  if (isFormData && headers['Content-Type']) {
    delete headers['Content-Type'];
  }

  const fullUrl = `${BASE_URL}${endpoint}`;

  const response = await fetch(fullUrl, {
    ...options,
    headers,
  });

  // DETECCIÓN DE SESIÓN EXPIRADA O TOKEN INVÁLIDO (401 Unauthorized)
  // Solo redirige si NO es el intento de /Auth/login
  if (response.status === 401 && !esLogin) {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user_data');

    window.location.href = window.location.pathname;
    throw new Error('Sesión expirada. Por favor, vuelva a iniciar sesión.');
  }

  if (!response.ok) {
    const rawText = await response.text();
    let parsedData = null;

    try {
      parsedData = rawText ? JSON.parse(rawText) : null;
    } catch {
      parsedData = null;
    }

    const mensajeError =
      parsedData?.mensaje ||
      parsedData?.message ||
      rawText ||
      `Error en API (${response.status}): ${response.statusText}`;

    const err = new Error(mensajeError);
    err.status = response.status;
    err.data = parsedData;
    throw err;
  }

  if (response.status !== 204) {
    return await response.json();
  }
  return null;
}

export const apiService = {
  // ==========================================================
  // AUTENTICACIÓN Y USUARIOS
  // ==========================================================
  login: (credentials) => apiFetch('/Auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
    skipAuthRedirect: true,
  }),

  registrarUsuario: (payload) => apiFetch('/Auth/registro', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),

  getUsuarios: () => apiFetch('/Usuarios'),
  getUsuarioById: (id) => apiFetch(`/Usuarios/${id}`),
  eliminarUsuario: (id) => apiFetch(`/Usuarios/${id}`, {
    method: 'DELETE',
  }),

  // ==========================================================
  // MÓDULOS Y PERMISOS POR DEPARTAMENTO
  // ==========================================================
  getModulos: () => apiFetch('/Modulo'),

  getPermisosPorDepartamento: (departamento) =>
    apiFetch(`/PermisoDepartamento/departamento/${departamento}`),

  getMisPermisos: () =>
    apiFetch('/PermisoDepartamento/mis-permisos'),

  crearPermisoDepartamento: (payload) => apiFetch('/PermisoDepartamento', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),

  actualizarPermisoDepartamento: (id, payload) => apiFetch(`/PermisoDepartamento/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),

  eliminarPermisoDepartamento: (id) => apiFetch(`/PermisoDepartamento/${id}`, {
    method: 'DELETE',
  }),

  // ==========================================================
  // REGISTROS OPERATIVOS (Soporta FormData multipart o JSON)
  // ==========================================================
  getRegistros: () => apiFetch('/RegistroOperativo'),
  getRegistroById: (id) => apiFetch(`/RegistroOperativo/${id}`),
  getRegistrosPorTipoPaginado: (tipoEvento, pagina = 1) =>
  apiFetch(`/RegistroOperativo/tipo/${tipoEvento}/paginado?pagina=${pagina}`),

  crearRegistro: (payload) => apiFetch('/RegistroOperativo', {
    method: 'POST',
    body: payload instanceof FormData ? payload : JSON.stringify(payload),
  }),

  actualizarRegistro: (id, payload) => apiFetch(`/RegistroOperativo/${id}`, {
    method: 'PUT',
    body: payload instanceof FormData ? payload : JSON.stringify(payload),
  }),
  actualizarEstatusMantenimiento: (id, payload) =>
  apiFetch(`/RegistroOperativo/${id}/mantenimiento/estatus`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }),

  eliminarRegistro: (id) => apiFetch(`/RegistroOperativo/${id}`, {
    method: 'DELETE',
  }),

  // Obtener imagen de choque desde GET /api/ImagenIncidencia/{id}
  obtenerImagenChoque: async (item) => {
    if (!item) return null;

    if (typeof item === 'string' && (item.startsWith('http://') || item.startsWith('https://') || item.startsWith('data:image/'))) {
      return item;
    }

    const token = localStorage.getItem('jwt_token');
    const cleanBase = (BASE_URL || '').replace(/\/+$/, ''); // ej. https://localhost:7171/api
    const originBase = cleanBase.replace(/\/api$/i, ''); // ej. https://localhost:7171

    const rawValue = String(item).trim();
    const url = rawValue.startsWith('/')
      ? `${originBase}${rawValue}` // ej. https://localhost:7171/api/ImagenIncidencia/{id}
      : `${cleanBase}/ImagenIncidencia/${rawValue}`;

    const response = await fetch(url, {
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
    });

    if (response.status === 401) {
      localStorage.removeItem('jwt_token');
      localStorage.removeItem('user_data');
      window.location.href = window.location.pathname;
      throw new Error('Sesión expirada. Por favor, vuelva a iniciar sesión.');
    }

    if (!response.ok) {
      throw new Error(`Error al cargar imagen (${response.status})`);
    }

    const blob = await response.blob();
    return URL.createObjectURL(blob);
  },

  getRegistrosPorTipo: (tipoEvento) => apiFetch(`/RegistroOperativo/tipo/${tipoEvento}`),
  getRegistrosPorOperador: (operadorId) => apiFetch(`/RegistroOperativo/operador/${operadorId}`),
  getRegistrosPorUnidad: (unidadId) => apiFetch(`/RegistroOperativo/unidad/${unidadId}`),
  getRegistrosPorRuta: (ruta) => apiFetch(`/RegistroOperativo/ruta/${ruta}`),

  actualizarSalidaRegistro: (id, payload) =>
    apiFetch(`/RegistroOperativo/${id}/salida`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // ==========================================================
  // CATÁLOGOS: UNIDADES
  // ==========================================================
  getUnidades: () => apiFetch('/Unidad'),
  getUnidadesActivas: () => apiFetch('/Unidad/activas'),
  getUnidadById: (id) => apiFetch(`/Unidad/${id}`),
  crearUnidad: (payload) => apiFetch('/Unidad', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  actualizarUnidad: (id, payload) => apiFetch(`/Unidad/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),
  eliminarUnidad: (id) => apiFetch(`/Unidad/${id}`, {
    method: 'DELETE',
  }),

  // ==========================================================
  // CATÁLOGOS: OPERADORES
  // ==========================================================
  getOperadores: () => apiFetch('/Operador'),
  getOperadoresActivos: () => apiFetch('/Operador/activos'),
  buscarOperadoresPorNombre: (nombre) => apiFetch(`/Operador/buscar?nombre=${nombre}`),
  getOperadorById: (id) => apiFetch(`/Operador/${id}`),
  crearOperador: (payload) => apiFetch('/Operador', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  actualizarOperador: (id, payload) => apiFetch(`/Operador/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),
  eliminarOperador: (id) => apiFetch(`/Operador/${id}`, {
    method: 'DELETE',
  }),

  // ==========================================================
  // CATÁLOGOS: RUTAS
  // ==========================================================
  getRutas: () => apiFetch('/Ruta'),
  getRutasActivas: () => apiFetch('/Ruta/activas'),
  getRutaById: (id) => apiFetch(`/Ruta/${id}`),
  crearRuta: (payload) => apiFetch('/Ruta', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  actualizarRuta: (id, payload) => apiFetch(`/Ruta/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),
  eliminarRuta: (id) => apiFetch(`/Ruta/${id}`, {
    method: 'DELETE',
  }),

  // ==========================================================
  // ASISTENCIA DE UNIDADES
  // ==========================================================
  getAsistenciasUnidadesPaginadas: (pagina = 1, registrosPorPagina = 100) =>
    apiFetch(`/AsistenciaUnidad/paginadas?pagina=${pagina}&registrosPorPagina=${registrosPorPagina}`),
  getAsistenciasUnidadesPorFecha: (fecha) =>
    apiFetch(`/AsistenciaUnidad/fecha?fecha=${fecha}`),
  getAsistenciaUnidadPorFecha: (unidadId, fecha) =>
    apiFetch(`/AsistenciaUnidad/unidad/${unidadId}/fecha?fecha=${fecha}`),
  crearAsistenciaUnidad: (payload) => apiFetch('/AsistenciaUnidad', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  actualizarSalidaAsistenciaUnidad: (id, payload) => apiFetch(`/AsistenciaUnidad/${id}/salida`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }),

  // ==========================================================
  // VERIFICACIÓN DE ASISTENCIA DE OPERADORES
  // ==========================================================
  getVerificacionesPorUnidadYFecha: (unidadId, fecha) =>
    apiFetch(`/VerificacionAsistencia/unidad/${unidadId}/fecha?fecha=${fecha}`),
  crearVerificacionAsistencia: (payload) => apiFetch('/VerificacionAsistencia', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  actualizarVerificacionAsistencia: (id, payload) => apiFetch(`/VerificacionAsistencia/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),
  getVerificacionesPorUnidad: (unidadId) => apiFetch(`/VerificacionAsistencia/unidad/${unidadId}`),
  eliminarVerificacionAsistencia: (id) => apiFetch(`/VerificacionAsistencia/${id}`, {
    method: 'DELETE',
  }),

  // ==========================================================
  // REPORTE DE CONDUCTOR
  // ==========================================================
  getReportesConductor: () => apiFetch('/ReporteConductor'),
  getReporteConductorById: (id) => apiFetch(`/ReporteConductor/${id}`),
  crearReporteConductor: (payload) => apiFetch('/ReporteConductor', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  actualizarEstatusReporteConductor: (id, payload) => apiFetch(`/ReporteConductor/${id}/estatus`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }),

  // ==========================================================
  // CATÁLOGOS: TRABAJADORES
  // ==========================================================
  getTrabajadores: () => apiFetch('/Trabajador'),
  getTrabajadorById: (id) => apiFetch(`/Trabajador/${id}`),
  crearTrabajador: (payload) => apiFetch('/Trabajador', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  actualizarTrabajador: (id, payload) => apiFetch(`/Trabajador/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),
  eliminarTrabajador: (id) => apiFetch(`/Trabajador/${id}`, {
    method: 'DELETE',
  }),

  // ==========================================================
  // ASISTENCIA E INASISTENCIA DE TRABAJADORES
  // ==========================================================
  
  // --- ASISTENCIAS ---
  registrarAsistenciaTrabajador: (payload) => 
    apiFetch('/Asistencia', {
      method: 'POST',
      body: JSON.stringify(payload), // { trabajadorId, descripcion }
    }),

  getAsistenciasTrabajadoresPorFecha: (fecha) =>
    apiFetch(`/Asistencia/fecha/${fecha}`),

  getAsistenciaTrabajadorPorFecha: (trabajadorId, fecha) =>
    apiFetch(`/Asistencia/trabajador/${trabajadorId}/fecha/${fecha}`),

  getAsistenciaTrabajadorById: (id) => 
    apiFetch(`/Asistencia/${id}`),

  actualizarAsistenciaTrabajador: (id, payload) =>
    apiFetch(`/Asistencia/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload), // { estadoJornada, descripcion }
    }),

  registrarSalidaAsistenciaTrabajador: (id) =>
    apiFetch(`/Asistencia/${id}/salida`, {
      method: 'PUT', // Sin JSON en el cuerpo
    }),

  // --- INASISTENCIAS ---
  registrarInasistenciaTrabajador: (payload) =>
    apiFetch('/Asistencia/inasistencia', {
      method: 'POST',
      body: JSON.stringify(payload), // { trabajadorId, causa, descripcion }
    }),

  getInasistenciasTrabajadoresPorFecha: (fecha) =>
    apiFetch(`/Asistencia/inasistencias/fecha/${fecha}`),

  getInasistenciaTrabajadorPorFecha: (trabajadorId, fecha) =>
    apiFetch(`/Asistencia/inasistencia/trabajador/${trabajadorId}/fecha/${fecha}`),

  getInasistenciaTrabajadorById: (id) =>
    apiFetch(`/Asistencia/inasistencia/${id}`),

  actualizarInasistenciaTrabajador: (id, payload) =>
    apiFetch(`/Asistencia/inasistencia/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload), // { causa, descripcion }
    }),

  // --- ELIMINAR (OPCIONAL / COMENTADO PARA USO FUTURO) ---
  /*
  eliminarAsistenciaTrabajador: (id) =>
    apiFetch(`/Asistencia/${id}`, {
      method: 'DELETE',
    }),
  */
};