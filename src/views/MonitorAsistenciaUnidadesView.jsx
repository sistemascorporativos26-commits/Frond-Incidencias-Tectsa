import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Binoculars,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  UserCheck,
  UserX,
  AlertTriangle,
  RefreshCw,
  X,
  PlusCircle,
  Edit3,
  Bus,
  Save,
  Eye
} from 'lucide-react';
import { apiService } from '../services/apiService';
import { obtenerAcciones } from '../hooks/usePermisos';

const getHoraLocalInput = () => {
  const ahora = new Date();
  return ahora.toTimeString().slice(0, 5);
};

const getFechaLocalInput = () => {
  const ahora = new Date();
  const offsetMs = ahora.getTimezoneOffset() * 60000;
  return new Date(ahora.getTime() - offsetMs).toISOString().slice(0, 10);
};

export default function MonitorAsistenciaUnidadesView({
  unidades = [],
  operadores = [],
  rutas = [],
  unidadesActivas,
  operadoresActivos,
  rutasActivas,
  acciones,
  puedeCrear: puedeCrearProp,
  puedeEditar: puedeEditarProp,
  puedeEliminar: puedeEliminarProp
}) {
  const accionesResueltas = acciones || obtenerAcciones(null, 'supervision');
  const canCreate = Boolean(puedeCrearProp ?? accionesResueltas?.crear);
  const canEdit = Boolean(puedeEditarProp ?? accionesResueltas?.editar);
  const canDelete = Boolean(puedeEliminarProp ?? accionesResueltas?.eliminar);

  const usuarioActual = (() => {
    try {
      const savedUser = localStorage.getItem('user_data');
      const parsed = savedUser ? JSON.parse(savedUser) : null;
      return parsed || { id: 'default-id', nombre: 'Supervisor General' };
    } catch {
      return { id: 'default-id', nombre: 'Supervisor General' };
    }
  })();

  const [fechaHoy, setFechaHoy] = useState(() => getFechaLocalInput());
  const [asistenciasUnidades, setAsistenciasUnidades] = useState({});
  const [loading, setLoading] = useState(false);

  // =========================================================================
  // MODAL 1: INASISTENCIA / ASISTENCIA MANUAL DE UNIDAD
  // =========================================================================
  const [modalInasistenciaUnidad, setModalInasistenciaUnidad] = useState(false);
  const [savingInasistencia, setSavingInasistencia] = useState(false);
  const [formInasistencia, setFormInasistencia] = useState({
    tipoRegistro: 'inasistencia', // 'inasistencia' | 'asistencia_manual'
    rutaId: '',
    unidadId: '',
    operadorId: '',
    horaEntrada: '06:00',
    motivo: 'Descanso',
    fechaDescanso: fechaHoy,
    vacacionInicio: '',
    vacacionFin: '',
    subMotivoJustificado: 'Salud',
    observacionLibre: ''
  });

  // =========================================================================
  // MODAL 2: VERIFICACIÓN DE OPERADORES (VER / CREAR / ACTUALIZAR)
  // =========================================================================
  const [modalVerificacionUnidad, setModalVerificacionUnidad] = useState(null);
  const [tabVerificacion, setTabVerificacion] = useState('ver'); // 'ver' | 'gestionar'
  const [verificacionesUnidad, setVerificacionesUnidad] = useState([]);
  const [loadingVerif, setLoadingVerif] = useState(false);
  const [savingVerif, setSavingVerif] = useState(false);

  const [formVerif, setFormVerif] = useState({
    verificacionId: null,
    operadorId: '',
    asistio: true,
    estadoJornada: 2,
    descripcion: ''
  });

  // =========================================================================
  // MODAL 3: SALIDA MANUAL DE UNIDAD
  // =========================================================================
  const [modalSalidaUnidad, setModalSalidaUnidad] = useState(null);
  const [horaSalidaManual, setHoraSalidaManual] = useState(() => getHoraLocalInput());
  const [savingSalida, setSavingSalida] = useState(false);

  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  const handleAbrirModalSalida = (unidad, asistencia) => {
    canEdit && (() => {
      setHoraSalidaManual(getHoraLocalInput());
      setModalSalidaUnidad({ unidad, asistencia });
    })();
  };

  const handleGuardarSalidaManual = async (e) => {
    e.preventDefault();
    const asistenciaObj = modalSalidaUnidad?.asistencia;
    const asistenciaId = asistenciaObj?.id || asistenciaObj?.Id || asistenciaObj?._id;
    const puedeEjecutar = canEdit && !savingSalida && Boolean(asistenciaId) && Boolean(horaSalidaManual);

    !asistenciaId && modalSalidaUnidad?.asistencia && showToast('No se encontró el ID del registro de asistencia.', 'error');

    puedeEjecutar && (await (async () => {
      setSavingSalida(true);
      try {
        const horaSalidaIso = new Date(`${fechaHoy}T${horaSalidaManual}:00`).toISOString();
        await apiService.actualizarSalidaAsistenciaUnidad(asistenciaId, {
          horaSalida: horaSalidaIso
        });
        showToast('Hora de salida registrada correctamente.', 'success');
        setModalSalidaUnidad(null);
        cargarAsistenciasPorFecha();
      } catch (err) {
        showToast('Error al registrar salida: ' + (err.message || ''), 'error');
      } finally {
        setSavingSalida(false);
      }
    })());
  };

  // Helpers históricos: usan catálogos completos para no perder nombres antiguos
  const getRutaNombre = useCallback((rutaId) => {
    const r = rutaId ? rutas.find(item => String(item.id || item.Id || item._id) === String(rutaId)) : null;
    return !rutaId ? 'Sin Ruta' : (r ? (r.nombre || r.nombreRuta || 'Ruta asignada') : 'Ruta asignada');
  }, [rutas]);

  const getOperadorNombre = useCallback((opId) => {
    const op = operadores.find(o => String(o.id || o.Id || o._id) === String(opId));
    return op ? `${op.nombre} (${op.tipoOperador || 'Operador'})` : `Operador #${String(opId).slice(-5)}`;
  }, [operadores]);

  const cargarAsistenciasPorFecha = useCallback(async () => {
    setLoading(true);
    try {
      const resAsistencias = apiService.getAsistenciasUnidadesPorFecha
        ? await apiService.getAsistenciasUnidadesPorFecha(fechaHoy)
        : [];

      const rawAsistencias = Array.isArray(resAsistencias)
        ? resAsistencias
        : (resAsistencias?.datos || resAsistencias?.items || []);

      const mapAsistencias = {};
      rawAsistencias.forEach(asist => {
        const fechaReg = (asist.fecha || asist.fechaRegistro || asist.horaEntrada || '').slice(0, 10);
        const valida = Boolean(asist.unidadId) && (!fechaReg || fechaReg === fechaHoy);
        valida && (mapAsistencias[String(asist.unidadId).trim()] = asist);
      });

      setAsistenciasUnidades(mapAsistencias);
    } catch (err) {
      console.error('Error al cargar asistencias por fecha:', err);
      showToast('Error al consultar asistencias de la fecha seleccionada.', 'error');
      setAsistenciasUnidades({});
    } finally {
      setLoading(false);
    }
  }, [fechaHoy]);

  useEffect(() => {
    cargarAsistenciasPorFecha();
    setModalVerificacionUnidad(null);
  }, [cargarAsistenciasPorFecha]);

  const listaRutasActivas = useMemo(
    () => (Array.isArray(rutasActivas) ? rutasActivas : []),
    [rutasActivas]
  );

  const listaOperadoresActivos = useMemo(
    () => (Array.isArray(operadoresActivos) ? operadoresActivos : []),
    [operadoresActivos]
  );

  const unidadesActivasOrdenadas = useMemo(() => {
    const baseActivas = Array.isArray(unidadesActivas) ? unidadesActivas : [];
    return [...baseActivas].sort((a, b) => {
      const rutaA = getRutaNombre(a.rutaId ?? a.RutaId).toLowerCase();
      const rutaB = getRutaNombre(b.rutaId ?? b.RutaId).toLowerCase();
      const cmpRuta = rutaA.localeCompare(rutaB, 'es');
      const labelA = String(a.nombreUnidad || '').toLowerCase();
      const labelB = String(b.nombreUnidad || '').toLowerCase();
      return cmpRuta !== 0 ? cmpRuta : labelA.localeCompare(labelB, 'es', { numeric: true });
    });
  }, [unidadesActivas, getRutaNombre]);

  // =========================================================================
  // LÓGICA MODAL 1: INASISTENCIA / ASISTENCIA MANUAL DE UNIDAD
  // =========================================================================
  const unidadesDeRutaInasistencia = useMemo(() => {
    const uFiltradas = !formInasistencia.rutaId
      ? []
      : unidadesActivasOrdenadas.filter(u => String(u.rutaId ?? u.RutaId) === String(formInasistencia.rutaId));
    return uFiltradas;
  }, [unidadesActivasOrdenadas, formInasistencia.rutaId]);

  const operadoresDeUnidadInasistencia = useMemo(() => {
    const oFiltrados = !formInasistencia.unidadId
      ? []
      : listaOperadoresActivos.filter(op => {
          const asignadas = op.unidadesIds || op.UnidadesIds || op.unidadIds || [];
          return asignadas.some(id => String(id) === String(formInasistencia.unidadId));
        });
    return oFiltrados;
  }, [listaOperadoresActivos, formInasistencia.unidadId]);

  const calcularCadenaDescripcion = () => {
    const opObj = operadores.find(o => String(o.id || o.Id || o._id) === String(formInasistencia.operadorId));
    const nombreOperador = opObj ? opObj.nombre : 'Sin operador';
    const obsManual = formInasistencia.observacionLibre?.trim() ? ` | ${formInasistencia.observacionLibre.trim()}` : '';

    const motivosMap = {
      Descanso: `Descanso (Fecha: ${formInasistencia.fechaDescanso})`,
      Vacaciones: `Vacaciones (Del ${formInasistencia.vacacionInicio || 'N/A'} al ${formInasistencia.vacacionFin || 'N/A'})`,
      Justificado: `Justificado por ${formInasistencia.subMotivoJustificado}`,
      'No reportado': formInasistencia.observacionLibre || 'No reportado'
    };

    return formInasistencia.tipoRegistro === 'asistencia_manual'
      ? `Se registró de manera manual | Operador: ${nombreOperador}${obsManual}`
      : `Motivo: ${motivosMap[formInasistencia.motivo] || 'No reportado'} | Operador: ${nombreOperador}`;
  };

  const handleGuardarInasistenciaUnidad = async (e) => {
    e.preventDefault();
    const esAsistenciaManual = formInasistencia.tipoRegistro === 'asistencia_manual';
    const faltaHora = esAsistenciaManual && !formInasistencia.horaEntrada;

    faltaHora && showToast('Indica la hora de entrada para validar la asistencia.', 'error');

    const puedeGuardar = canCreate && !savingInasistencia && Boolean(formInasistencia.unidadId) && !faltaHora;

    puedeGuardar && (await (async () => {
      setSavingInasistencia(true);
      try {
        const payload = {
          unidadId: String(formInasistencia.unidadId),
          registroAsistencia: esAsistenciaManual,
          descripcion: calcularCadenaDescripcion(),
          fecha: `${fechaHoy}T06:00:00Z`,
          horaEntrada: esAsistenciaManual
            ? new Date(`${fechaHoy}T${formInasistencia.horaEntrada}:00`).toISOString()
            : null
        };

        await apiService.crearAsistenciaUnidad(payload);
        showToast(
          esAsistenciaManual
            ? 'Asistencia manual validada correctamente.'
            : 'Inasistencia de unidad registrada correctamente.',
          'success'
        );
        setModalInasistenciaUnidad(false);
        cargarAsistenciasPorFecha();
      } catch (err) {
        showToast('Error al guardar registro: ' + (err.message || ''), 'error');
      } finally {
        setSavingInasistencia(false);
      }
    })());
  };

  // =========================================================================
  // LÓGICA MODAL 2: VERIFICACIÓN DE OPERADORES (1 POR UNIDAD/FECHA)
  // =========================================================================
  const operadoresActivosAsignadosAUnidad = useMemo(() => {
    const unId = modalVerificacionUnidad?.id || modalVerificacionUnidad?.unidadId || modalVerificacionUnidad?._id;
    return !unId
      ? []
      : listaOperadoresActivos.filter(op => {
          const asignadas = op.unidadesIds || op.UnidadesIds || op.unidadIds || [];
          return asignadas.some(id => String(id) === String(unId));
        });
  }, [modalVerificacionUnidad, listaOperadoresActivos]);

  const verificacionUnicaUnidad = verificacionesUnidad[0] || null;
  const puedeGestionarVerifActual = verificacionUnicaUnidad ? canEdit : canCreate;

  const sincronizarFormVerificacion = useCallback((listaVerifs, opsDisponibles) => {
    const existente = listaVerifs[0] || null;
    const primerOpId = opsDisponibles.length > 0
      ? String(opsDisponibles[0].id || opsDisponibles[0].Id || opsDisponibles[0]._id)
      : '';

    setFormVerif(
      existente
        ? {
            verificacionId: existente.id || existente.Id || existente._id,
            operadorId: String(existente.operadorId ?? existente.OperadorId ?? ''),
            asistio: Boolean(existente.asistio ?? existente.Asistio),
            estadoJornada: Number(existente.estadoJornada ?? existente.EstadoJornada ?? 2),
            descripcion: existente.descripcion ?? existente.Descripcion ?? ''
          }
        : {
            verificacionId: null,
            operadorId: primerOpId,
            asistio: true,
            estadoJornada: 2,
            descripcion: ''
          }
    );
  }, []);

  const handleAbrirModalVerificacion = async (unidad, pestanaInicial = 'ver') => {
    setModalVerificacionUnidad(unidad);
    setTabVerificacion(pestanaInicial);
    const unId = unidad.id || unidad.unidadId || unidad._id;
    setLoadingVerif(true);

    const opsUnidad = listaOperadoresActivos.filter(op => {
      const asignadas = op.unidadesIds || op.UnidadesIds || op.unidadIds || [];
      return asignadas.some(id => String(id) === String(unId));
    });

    try {
      const data = await apiService.getVerificacionesPorUnidadYFecha(unId, fechaHoy);
      const lista = Array.isArray(data) ? data : (data?.datos || []);
      const existeVerif = Boolean(lista[0]);
      const tienePermisoPestana =
        pestanaInicial !== 'gestionar' || (existeVerif ? canEdit : canCreate);

      setVerificacionesUnidad(lista);
      sincronizarFormVerificacion(lista, opsUnidad);
      !tienePermisoPestana && setTabVerificacion('ver');
    } catch {
      setVerificacionesUnidad([]);
      sincronizarFormVerificacion([], opsUnidad);
      pestanaInicial === 'gestionar' && !canCreate && setTabVerificacion('ver');
    } finally {
      setLoadingVerif(false);
    }
  };

  const handleIrAActualizarVerificacion = () => {
    sincronizarFormVerificacion(verificacionesUnidad, operadoresActivosAsignadosAUnidad);
    puedeGestionarVerifActual && setTabVerificacion('gestionar');
  };

  const handleGuardarVerificacion = async (e) => {
    e.preventDefault();
    const esEdicion = Boolean(formVerif.verificacionId);
    const permisoAccion = esEdicion ? canEdit : canCreate;
    const duplicadaSinId = !esEdicion && verificacionesUnidad.length > 0;

    duplicadaSinId && showToast('Esta unidad ya cuenta con una verificación registrada en esta fecha.', 'error');

    const puedeEjecutar =
      permisoAccion &&
      !duplicadaSinId &&
      !savingVerif &&
      Boolean(modalVerificacionUnidad) &&
      Boolean(formVerif.operadorId);

    puedeEjecutar && (await (async () => {
      setSavingVerif(true);

      const unId = String(modalVerificacionUnidad.id || modalVerificacionUnidad.unidadId || modalVerificacionUnidad._id);
      const asistenciaActual = asistenciasUnidades[unId];
      const supervisorIdValue = usuarioActual.id || usuarioActual._id || usuarioActual.usuarioId || 'default-supervisor-id';

      const descripcionFinal = formVerif.descripcion.trim()
        ? formVerif.descripcion.trim()
        : formVerif.asistio
          ? `Jornada ${Number(formVerif.estadoJornada) === 2 ? 'Completa' : 'Incompleta'} verificada sin novedades.`
          : 'El operador no se presentó a cubrir su turno.';

      const payload = {
        asistenciaUnidadId: formVerif.asistio ? (asistenciaActual?.id || asistenciaActual?._id || null) : null,
        unidadId: unId,
        operadorId: String(formVerif.operadorId),
        supervisorId: supervisorIdValue,
        asistio: Boolean(formVerif.asistio),
        estadoJornada: formVerif.asistio ? Number(formVerif.estadoJornada) : null,
        descripcion: descripcionFinal,
        fechaVerificacion: new Date().toISOString(),
        tieneEventoOperativo: false
      };

      try {
        esEdicion
          ? await apiService.actualizarVerificacionAsistencia(formVerif.verificacionId, payload)
          : await apiService.crearVerificacionAsistencia(payload);

        showToast(
          esEdicion ? 'Verificación actualizada correctamente.' : 'Verificación registrada correctamente.',
          'success'
        );

        const data = await apiService.getVerificacionesPorUnidadYFecha(unId, fechaHoy);
        const lista = Array.isArray(data) ? data : (data?.datos || []);
        setVerificacionesUnidad(lista);
        sincronizarFormVerificacion(lista, operadoresActivosAsignadosAUnidad);
        setTabVerificacion('ver');
      } catch (err) {
        showToast('Error al guardar verificación: ' + (err.message || ''), 'error');
      } finally {
        setSavingVerif(false);
      }
    })());
  };

  return (
    <div className="panel-card" style={{ position: 'relative' }}>
      {/* NOTIFICACIÓN FLOTANTE */}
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
            boxShadow: '0 10px 25px rgba(124, 58, 237, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontWeight: '600',
            fontSize: '14px'
          }}
        >
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* CABECERA */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="panel-header-icon" style={{ margin: 0 }}>
          <Binoculars size={24} color="#7c3aed" />
          <div>
            <h2 className="panel-title">Monitor de Asistencia y Verificación</h2>
            <p className="panel-desc">Control diario de pases de lista por QR, inasistencias de unidades y verificación operativa.</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <input
            type="date"
            value={fechaHoy}
            onChange={(e) => setFechaHoy(e.target.value)}
            style={{ padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '13px', fontWeight: '600', color: '#1e293b', background: '#fff' }}
          />
          <button
            onClick={cargarAsistenciasPorFecha}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 14px', background: '#f5f3ff', color: '#5b21b6', border: '1px solid #ddd6fe', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '13px' }}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Actualizar
          </button>
          {canCreate && (
            <button
              onClick={() => {
                setFormInasistencia({
                  tipoRegistro: 'inasistencia',
                  rutaId: '',
                  unidadId: '',
                  operadorId: '',
                  horaEntrada: '06:00',
                  motivo: 'Descanso',
                  fechaDescanso: fechaHoy,
                  vacacionInicio: '',
                  vacacionFin: '',
                  subMotivoJustificado: 'Salud',
                  observacionLibre: ''
                });
                setModalInasistenciaUnidad(true);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '9px 16px', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '13px', boxShadow: '0 4px 10px rgba(124, 58, 237, 0.25)' }}
            >
              <PlusCircle size={15} /> Registro Manual Unidad
            </button>
          )}
        </div>
      </div>

      {/* TABLA PRINCIPAL DE UNIDADES ACTIVAS ORDENADAS POR RUTA */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#1e293b', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Bus size={18} color="#7c3aed" /> Pase de Lista Diario de Unidades Activas ({unidadesActivasOrdenadas.length})
          </h3>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#7c3aed', fontWeight: '600' }}>Consultando asistencias de la fecha...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#64748b', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  <th style={{ padding: '12px 10px' }}>Ruta / Unidad</th>
                  <th style={{ padding: '12px 10px' }}>Estatus Asistencia</th>
                  <th style={{ padding: '12px 10px' }}>Descripcion</th>
                  <th style={{ padding: '12px 10px' }}>Horario </th>
                  <th style={{ padding: '12px 10px', textAlign: 'right' }}>Verificación Operadores</th>
                </tr>
              </thead>

              <tbody>
                {unidadesActivasOrdenadas.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ padding: '30px', textAlign: 'center', color: '#94a3b8' }}>No hay unidades activas disponibles.</td>
                  </tr>
                ) : (
                  unidadesActivasOrdenadas.map(un => {
                    const unId = un.id || un.unidadId || un._id;
                    const asistencia = asistenciasUnidades[String(unId).trim()];
                    const esInasistencia = asistencia && asistencia.registroAsistencia === false;
                    const puedeVerificarFila = canCreate || canEdit;

                    return (
                      <tr key={unId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '14px 10px', verticalAlign: 'top' }}>
                          <span style={{ fontSize: '11px', fontWeight: '700', color: '#7c3aed', display: 'block', marginBottom: '2px' }}>
                            Ruta: {getRutaNombre(un.rutaId ?? un.RutaId)}
                          </span>
                          <strong style={{ color: '#1e293b', fontSize: '14px', display: 'block' }}>
                            {un.nombreUnidad || 'Unidad'}
                          </strong>
                        </td>

                        <td style={{ padding: '14px 10px', verticalAlign: 'top' }}>
                          {!asistencia ? (
                            <span style={{ background: '#f1f5f9', color: '#64748b', padding: '4px 10px', borderRadius: '6px', fontWeight: '600', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              <Clock size={14} /> Pendiente QR
                            </span>
                          ) : esInasistencia ? (
                            <span style={{ background: '#f3e8ff', color: '#7c3aed', padding: '4px 10px', borderRadius: '6px', fontWeight: '600', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              <XCircle size={14} /> Inasistencia Unidad
                            </span>
                          ) : !asistencia.horaSalida ? (
                            <span style={{ background: '#ede9fe', color: '#5b21b6', padding: '4px 10px', borderRadius: '6px', fontWeight: '600', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              <CheckCircle2 size={14} /> En Ruta (Entrada)
                            </span>
                          ) : (
                            <span style={{ background: '#f5f3ff', color: '#6d28d9', padding: '4px 10px', borderRadius: '6px', fontWeight: '600', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              <CheckCircle2 size={14} /> Jornada Concluida
                            </span>
                          )}
                        </td>

                        <td style={{ padding: '14px 10px', verticalAlign: 'top', maxWidth: '320px' }}>
                          {asistencia?.descripcion ? (
                            <p style={{ margin: 0, fontSize: '13px', color: '#334155', lineHeight: '1.4' }}>
                              {asistencia.descripcion}
                            </p>
                          ) : (
                            <span style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic' }}>
                              Sin observaciones
                            </span>
                          )}
                        </td>

                        <td style={{ padding: '14px 10px', verticalAlign: 'top', fontSize: '12px', color: '#475569' }}>
                          {esInasistencia ? (
                            <span style={{ color: '#94a3b8' }}>N/A (Inasistencia)</span>
                          ) : (
                            <>
                              <div><strong>Ent:</strong> {asistencia?.horaEntrada ? new Date(asistencia.horaEntrada).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}</div>
                              <div><strong>Sal:</strong> {asistencia?.horaSalida ? new Date(asistencia.horaSalida).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}</div>
                            </>
                          )}
                        </td>

                        <td style={{ padding: '14px 10px', textAlign: 'right', verticalAlign: 'middle' }}>
                          <div style={{ display: 'inline-flex', gap: '6px' }}>
                            <button
                              onClick={() => handleAbrirModalVerificacion(un, 'ver')}
                              style={{
                                background: '#f5f3ff',
                                color: '#5b21b6',
                                border: '1px solid #ddd6fe',
                                padding: '7px 12px',
                                borderRadius: '8px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                fontSize: '12px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px'
                              }}
                            >
                              <Eye size={14} /> Ver
                            </button>

                            {puedeVerificarFila && (
                              <button
                                onClick={() => handleAbrirModalVerificacion(un, 'gestionar')}
                                style={{
                                  background: '#7c3aed',
                                  color: '#fff',
                                  border: 'none',
                                  padding: '7px 12px',
                                  borderRadius: '8px',
                                  fontWeight: '600',
                                  cursor: 'pointer',
                                  fontSize: '12px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  boxShadow: '0 2px 6px rgba(124, 58, 237, 0.25)'
                                }}
                              >
                                <ShieldCheck size={14} /> Verificar
                              </button>
                            )}

                            {asistencia && !esInasistencia && !asistencia.horaSalida && canEdit && (
                              <button
                                type="button"
                                onClick={() => handleAbrirModalSalida(un, asistencia)}
                                style={{
                                  background: '#ede9fe',
                                  color: '#5b21b6',
                                  border: '1px solid #c4b5fd',
                                  padding: '7px 12px',
                                  borderRadius: '8px',
                                  fontWeight: '600',
                                  cursor: 'pointer',
                                  fontSize: '12px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px'
                                }}
                              >
                                <Clock size={14} /> Salida
                              </button>
                            )}
                          </div>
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

      {/* =====================================================================
          MODAL CENTRAL 1: REGISTRO MANUAL DE UNIDAD
      ===================================================================== */}
      {modalInasistenciaUnidad && canCreate && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 9998,
            backdropFilter: 'blur(4px)',
            padding: '16px'
          }}
        >
          <div style={{ background: '#fff', padding: '28px', borderRadius: '16px', width: '100%', maxWidth: '520px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '14px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ background: '#f3e8ff', padding: '8px', borderRadius: '8px', color: '#7c3aed' }}>
                  <XCircle size={20} />
                </div>
                <div>
                  <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#1e293b', margin: 0 }}>Registrar Inasistencia de Unidad</h3>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>Fecha: {fechaHoy}</span>
                </div>
              </div>
              <button onClick={() => setModalInasistenciaUnidad(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleGuardarInasistenciaUnidad}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                    Tipo de Registro *
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setFormInasistencia(prev => ({ ...prev, tipoRegistro: 'inasistencia' }))}
                      style={{
                        flex: 1,
                        padding: '9px',
                        borderRadius: '8px',
                        fontWeight: '700',
                        fontSize: '13px',
                        cursor: 'pointer',
                        border: formInasistencia.tipoRegistro === 'inasistencia' ? '2px solid #7c3aed' : '1px solid #cbd5e1',
                        background: formInasistencia.tipoRegistro === 'inasistencia' ? '#ede9fe' : '#fff',
                        color: formInasistencia.tipoRegistro === 'inasistencia' ? '#5b21b6' : '#64748b'
                      }}
                    >
                      Inasistencia Unidad
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormInasistencia(prev => ({ ...prev, tipoRegistro: 'asistencia_manual' }))}
                      style={{
                        flex: 1,
                        padding: '9px',
                        borderRadius: '8px',
                        fontWeight: '700',
                        fontSize: '13px',
                        cursor: 'pointer',
                        border: formInasistencia.tipoRegistro === 'asistencia_manual' ? '2px solid #7c3aed' : '1px solid #cbd5e1',
                        background: formInasistencia.tipoRegistro === 'asistencia_manual' ? '#ede9fe' : '#fff',
                        color: formInasistencia.tipoRegistro === 'asistencia_manual' ? '#5b21b6' : '#64748b'
                      }}
                    >
                      Asistencia Manual
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>1. Seleccionar Ruta *</label>
                  <select
                    required
                    value={formInasistencia.rutaId}
                    onChange={(e) => setFormInasistencia({ ...formInasistencia, rutaId: e.target.value, unidadId: '', operadorId: '' })}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
                  >
                    <option value="">-- Seleccione una Ruta --</option>
                    {listaRutasActivas.map(r => {
                      const rId = r.id || r.Id || r._id;
                      return <option key={rId} value={rId}>{r.nombre || r.nombreRuta}</option>;
                    })}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>2. Unidad *</label>
                  <select
                    required
                    disabled={!formInasistencia.rutaId}
                    value={formInasistencia.unidadId}
                    onChange={(e) => setFormInasistencia({ ...formInasistencia, unidadId: e.target.value, operadorId: '' })}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: formInasistencia.rutaId ? '#fff' : '#f1f5f9' }}
                  >
                    <option value="">{formInasistencia.rutaId ? '-- Seleccione la Unidad --' : 'Seleccione primero una ruta'}</option>
                    {unidadesDeRutaInasistencia.map(u => {
                      const uId = u.id || u.Id || u._id;
                      return <option key={uId} value={uId}>{u.nombreUnidad}</option>;
                    })}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>3. Operador Asignado *</label>
                  <select
                    required
                    disabled={!formInasistencia.unidadId}
                    value={formInasistencia.operadorId}
                    onChange={(e) => setFormInasistencia({ ...formInasistencia, operadorId: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: formInasistencia.unidadId ? '#fff' : '#f1f5f9' }}
                  >
                    <option value="">{formInasistencia.unidadId ? '-- Seleccione el Operador --' : 'Seleccione primero una unidad'}</option>
                    {operadoresDeUnidadInasistencia.map(op => {
                      const opId = op.id || op.Id || op._id;
                      return <option key={opId} value={opId}>{op.nombre} ({op.tipoOperador || 'Operador'})</option>;
                    })}
                  </select>
                </div>

                {formInasistencia.tipoRegistro === 'asistencia_manual' ? (
                  <>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                        4. Hora de Entrada *
                      </label>
                      <input
                        type="time"
                        required
                        value={formInasistencia.horaEntrada}
                        onChange={(e) => setFormInasistencia({ ...formInasistencia, horaEntrada: e.target.value })}
                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '13px' }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                        5. Observación (Opcional)
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. Falló lector QR en base..."
                        value={formInasistencia.observacionLibre}
                        onChange={(e) => setFormInasistencia({ ...formInasistencia, observacionLibre: e.target.value })}
                        style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '13px' }}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>4. Motivo de Inasistencia *</label>
                      <select
                        required
                        value={formInasistencia.motivo}
                        onChange={(e) => setFormInasistencia({ ...formInasistencia, motivo: e.target.value })}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
                      >
                        <option value="Descanso">Descanso</option>
                        <option value="Vacaciones">Vacaciones</option>
                        <option value="Justificado">Justificado</option>
                        <option value="No reportado">No reportado</option>
                      </select>
                    </div>

                    {formInasistencia.motivo === 'Descanso' && (
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>Fecha del Descanso *</label>
                        <input
                          type="date"
                          value={formInasistencia.fechaDescanso}
                          onChange={(e) => setFormInasistencia({ ...formInasistencia, fechaDescanso: e.target.value })}
                          style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '13px' }}
                        />
                      </div>
                    )}

                    {formInasistencia.motivo === 'Vacaciones' && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <div>
                          <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Desde (Fecha) *</label>
                          <input
                            type="date"
                            value={formInasistencia.vacacionInicio}
                            onChange={(e) => setFormInasistencia({ ...formInasistencia, vacacionInicio: e.target.value })}
                            style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '12px' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>Hasta (Fecha) *</label>
                          <input
                            type="date"
                            value={formInasistencia.vacacionFin}
                            onChange={(e) => setFormInasistencia({ ...formInasistencia, vacacionFin: e.target.value })}
                            style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '12px' }}
                          />
                        </div>
                      </div>
                    )}

                    {formInasistencia.motivo === 'Justificado' && (
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>Tipo de Justificación *</label>
                        <select
                          value={formInasistencia.subMotivoJustificado}
                          onChange={(e) => setFormInasistencia({ ...formInasistencia, subMotivoJustificado: e.target.value })}
                          style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
                        >
                          <option value="Salud">Salud</option>
                          <option value="Personal">Personal</option>
                          <option value="Torería">Tesorería</option>
                           <option value="Incapacidad">Incapacidad</option>
                        </select>
                      </div>
                    )}

                    {formInasistencia.motivo === 'No reportado' && (
                      <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>Escriba el detalle u observación *</label>
                        <input
                          type="text"
                          placeholder="Describa el motivo..."
                          value={formInasistencia.observacionLibre}
                          onChange={(e) => setFormInasistencia({ ...formInasistencia, observacionLibre: e.target.value })}
                          style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '13px' }}
                        />
                      </div>
                    )}
                  </>
                )}

                <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', padding: '12px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                    Vista previa de la descripción generada:
                  </span>
                  <code style={{ fontSize: '12px', color: '#7c3aed', fontWeight: '600', wordBreak: 'break-all' }}>
                    {calcularCadenaDescripcion()}
                  </code>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button
                  type="button"
                  onClick={() => setModalInasistenciaUnidad(false)}
                  style={{ padding: '10px 18px', background: '#f1f5f9', color: '#334155', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingInasistencia}
                  style={{ padding: '10px 20px', background: savingInasistencia ? '#c4b5fd' : '#7c3aed', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: savingInasistencia ? 'not-allowed' : 'pointer' }}
                >
                  {savingInasistencia
                    ? 'Guardando...'
                    : formInasistencia.tipoRegistro === 'asistencia_manual'
                      ? 'Confirmar Asistencia'
                      : 'Confirmar Inasistencia'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL CENTRAL 2: VERIFICACIÓN DE OPERADORES (1 POR UNIDAD/FECHA)
      ===================================================================== */}
      {modalVerificacionUnidad && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 9999,
            backdropFilter: 'blur(4px)',
            padding: '16px'
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: '28px',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '640px',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.28)',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '14px', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ background: '#ede9fe', padding: '9px', borderRadius: '10px', color: '#7c3aed' }}>
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
                    Verificación de Operadores — {modalVerificacionUnidad.nombreUnidad}
                  </h3>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    Ruta: <strong>{getRutaNombre(modalVerificacionUnidad.rutaId ?? modalVerificacionUnidad.RutaId)}</strong> | Fecha: <strong>{fechaHoy}</strong>
                  </span>
                </div>
              </div>
              <button
                onClick={() => setModalVerificacionUnidad(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            {puedeGestionarVerifActual && (
              <div style={{ display: 'flex', gap: '8px', background: '#f8fafc', padding: '6px', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
                <button
                  type="button"
                  onClick={() => setTabVerificacion('ver')}
                  style={{
                    flex: 1,
                    padding: '9px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    background: tabVerificacion === 'ver' ? '#7c3aed' : 'transparent',
                    color: tabVerificacion === 'ver' ? '#fff' : '#64748b'
                  }}
                >
                  <Eye size={15} /> Ver Verificación ({verificacionUnicaUnidad ? 1 : 0})
                </button>
                <button
                  type="button"
                  onClick={handleIrAActualizarVerificacion}
                  style={{
                    flex: 1,
                    padding: '9px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    background: tabVerificacion === 'gestionar' ? '#7c3aed' : 'transparent',
                    color: tabVerificacion === 'gestionar' ? '#fff' : '#64748b'
                  }}
                >
                  <Edit3 size={15} /> {verificacionUnicaUnidad ? 'Actualizar Verificación' : 'Crear Verificación'}
                </button>
              </div>
            )}

            {loadingVerif ? (
              <div style={{ padding: '32px', textAlign: 'center', color: '#7c3aed', fontSize: '14px', fontWeight: '600' }}>
                Consultando información de verificación...
              </div>
            ) : tabVerificacion === 'ver' || !puedeGestionarVerifActual ? (
              <div>
                {!verificacionUnicaUnidad ? (
                  <div style={{ padding: '28px', textAlign: 'center', background: '#faf5ff', borderRadius: '12px', border: '1px dashed #c4b5fd' }}>
                    <p style={{ margin: 0, color: '#5b21b6', fontSize: '14px', fontWeight: '600' }}>
                      No hay verificación registrada para esta unidad en la fecha seleccionada.
                    </p>
                  </div>
                ) : (
                  <div style={{ background: '#faf5ff', border: '1px solid #ddd6fe', borderRadius: '12px', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '10px' }}>
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '15px', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {verificacionUnicaUnidad.asistio ? <UserCheck size={17} color="#5b21b6" /> : <UserX size={17} color="#7c3aed" />}
                          <span>{getOperadorNombre(verificacionUnicaUnidad.operadorId ?? verificacionUnicaUnidad.OperadorId)}</span>
                        </div>
                        <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '3px' }}>
                          Fecha de verificación:{' '}
                          {verificacionUnicaUnidad.fechaVerificacion
                            ? new Date(
                                verificacionUnicaUnidad.fechaVerificacion.endsWith('Z')
                                  ? verificacionUnicaUnidad.fechaVerificacion
                                  : verificacionUnicaUnidad.fechaVerificacion + 'Z'
                              ).toLocaleString()
                            : fechaHoy}
                        </span>
                      </div>

                      {canEdit && (
                        <button
                          type="button"
                          onClick={handleIrAActualizarVerificacion}
                          style={{
                            background: '#7c3aed',
                            color: '#fff',
                            border: 'none',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px'
                          }}
                        >
                          <Edit3 size={13} /> Actualizar
                        </button>
                      )}
                    </div>

                    <div style={{ marginBottom: '10px' }}>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: '700',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          background: verificacionUnicaUnidad.asistio ? '#ede9fe' : '#f5f3ff',
                          color: verificacionUnicaUnidad.asistio ? '#5b21b6' : '#6d28d9',
                          display: 'inline-block'
                        }}
                      >
                        {verificacionUnicaUnidad.asistio
                          ? `Asistió — ${Number(verificacionUnicaUnidad.estadoJornada) === 2 ? 'Jornada Completa' : 'Jornada Incompleta'}`
                          : 'No Asistió'}
                      </span>
                    </div>

                    <div style={{ background: '#fff', padding: '10px 12px', borderRadius: '8px', border: '1px solid #ede9fe' }}>
                      <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '2px' }}>
                        Descripción / Permisos:
                      </span>
                      <p style={{ margin: 0, fontSize: '13px', color: '#334155', lineHeight: '1.4' }}>
                        {verificacionUnicaUnidad.descripcion}
                      </p>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px', paddingTop: '14px', borderTop: '1px solid #e2e8f0' }}>
                  <button
                    type="button"
                    onClick={() => setModalVerificacionUnidad(null)}
                    style={{ padding: '9px 18px', background: '#f1f5f9', color: '#334155', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {!verificacionUnicaUnidad && operadoresActivosAsignadosAUnidad.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', background: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1', color: '#64748b', fontSize: '14px' }}>
                    Esta unidad no tiene operadores activos asignados en el catálogo.
                  </div>
                ) : (
                  <form onSubmit={handleGuardarVerificacion}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                          Operador que Conduce la Unidad *
                        </label>
                        {verificacionUnicaUnidad ? (
                          <input
                            type="text"
                            readOnly
                            value={getOperadorNombre(formVerif.operadorId)}
                            style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#f1f5f9', fontWeight: '600', color: '#334155' }}
                          />
                        ) : (
                          <select
                            required
                            value={formVerif.operadorId}
                            onChange={(e) => setFormVerif(prev => ({ ...prev, operadorId: e.target.value }))}
                            style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff', fontWeight: '600', color: '#1e293b' }}
                          >
                            {operadoresActivosAsignadosAUnidad.map(op => {
                              const opId = String(op.id || op.Id || op._id);
                              return (
                                <option key={opId} value={opId}>
                                  {op.nombre} — {op.tipoOperador || 'Operador'}
                                </option>
                              );
                            })}
                          </select>
                        )}
                      </div>

                      <div style={{ gridColumn: '1 / -1', background: '#faf5ff', border: '1px solid #ddd6fe', padding: '10px 12px', borderRadius: '8px', fontSize: '12px', color: '#5b21b6', fontWeight: '600' }}>
                        {verificacionUnicaUnidad
                          ? 'Modo Actualización: Esta unidad ya tiene verificación registrada hoy. Solo puedes modificar jornada o descripción/permiso.'
                          : 'Modo Creación: Solo se registra una verificación por unidad en el día (base o posturero).'}
                      </div>

                      {!verificacionUnicaUnidad && (
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                            ¿El operador asistió a laborar? *
                          </label>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() =>
                                setFormVerif(prev => ({
                                  ...prev,
                                  asistio: true,
                                  estadoJornada: prev.estadoJornada ?? 2
                                }))
                              }
                              style={{
                                flex: 1,
                                padding: '9px',
                                borderRadius: '8px',
                                fontWeight: '700',
                                fontSize: '13px',
                                cursor: 'pointer',
                                border: formVerif.asistio ? '2px solid #7c3aed' : '1px solid #cbd5e1',
                                background: formVerif.asistio ? '#ede9fe' : '#fff',
                                color: formVerif.asistio ? '#5b21b6' : '#64748b'
                              }}
                            >
                              Sí Asistió
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setFormVerif(prev => ({
                                  ...prev,
                                  asistio: false,
                                  estadoJornada: null
                                }))
                              }
                              style={{
                                flex: 1,
                                padding: '9px',
                                borderRadius: '8px',
                                fontWeight: '700',
                                fontSize: '13px',
                                cursor: 'pointer',
                                border: !formVerif.asistio ? '2px solid #7c3aed' : '1px solid #cbd5e1',
                                background: !formVerif.asistio ? '#ede9fe' : '#fff',
                                color: !formVerif.asistio ? '#5b21b6' : '#64748b'
                              }}
                            >
                              No Asistió
                            </button>
                          </div>
                        </div>
                      )}

                      {formVerif.asistio && (
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                            Tipo de Jornada *
                          </label>
                          <select
                            value={formVerif.estadoJornada}
                            onChange={(e) => setFormVerif(prev => ({ ...prev, estadoJornada: Number(e.target.value) }))}
                            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
                          >
                            <option value={2}>2 - Jornada Completa</option>
                            <option value={1}>1 - Jornada Incompleta</option>
                          </select>
                        </div>
                      )}

                      <div style={{ gridColumn: '1 / -1' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                          Descripción / Permiso (Horario) u Otro *
                        </label>
                        <textarea
                          rows="3"
                          placeholder="Ej. Permiso de 10:00 a 14:00 hrs o jornada completa sin novedad..."
                          value={formVerif.descripcion}
                          onChange={(e) => setFormVerif(prev => ({ ...prev, descripcion: e.target.value }))}
                          style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '13px' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', paddingTop: '14px', borderTop: '1px solid #e2e8f0' }}>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>
                        Supervisor: <strong>{usuarioActual.nombre}</strong>
                      </span>

                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                          type="button"
                          onClick={() => setTabVerificacion('ver')}
                          style={{ padding: '10px 16px', background: '#f1f5f9', color: '#334155', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={savingVerif}
                          style={{
                            padding: '10px 20px',
                            background: savingVerif ? '#c4b5fd' : '#7c3aed',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '8px',
                            fontWeight: '600',
                            cursor: savingVerif ? 'not-allowed' : 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            boxShadow: '0 4px 12px rgba(124, 58, 237, 0.25)'
                          }}
                        >
                          <Save size={15} />
                          {savingVerif ? 'Guardando...' : verificacionUnicaUnidad ? 'Actualizar Cambios' : 'Guardar Verificación'}
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL CENTRAL 3: REGISTRAR SALIDA MANUAL DE UNIDAD
      ===================================================================== */}
      {modalSalidaUnidad && canEdit && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 9999,
            backdropFilter: 'blur(4px)',
            padding: '16px'
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: '24px',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '420px',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.28)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', marginBottom: '18px' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#1e293b', margin: 0 }}>
                  Registrar Salida — {modalSalidaUnidad.unidad.nombreUnidad}
                </h3>
                <span style={{ fontSize: '12px', color: '#64748b' }}>Fecha: {fechaHoy}</span>
              </div>
              <button
                type="button"
                onClick={() => setModalSalidaUnidad(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleGuardarSalidaManual}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#334155', marginBottom: '6px' }}>
                  Hora de Salida *
                </label>
                <input
                  type="time"
                  required
                  value={horaSalidaManual}
                  onChange={(e) => setHoraSalidaManual(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button
                  type="button"
                  onClick={() => setModalSalidaUnidad(null)}
                  style={{ padding: '9px 16px', background: '#f1f5f9', color: '#334155', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingSalida}
                  style={{
                    padding: '9px 18px',
                    background: savingSalida ? '#c4b5fd' : '#7c3aed',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '600',
                    cursor: savingSalida ? 'not-allowed' : 'pointer'
                  }}
                >
                  {savingSalida ? 'Guardando...' : 'Confirmar Salida'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}