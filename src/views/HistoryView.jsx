import React, { useState, useEffect, useMemo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { apiService } from '../services/apiService';
import DetailModal from '../components/DetailModal';
import { obtenerAcciones } from '../hooks/usePermisos';
import { FileText, Truck, User, AlertCircle, Wrench, CheckCircle, Clock } from 'lucide-react';

const TABS = [
  { key: 'incidencias', label: 'Incidencias Operativas', typeId: 1 },
  { key: 'mantenimientos', label: 'Mantenimientos', typeId: 2 },
];

const INCIDENCIA_LABELS = {
  1: 'Choque',
  2: 'Talacha',
  3: 'Verificación',
  4: 'Curso',
  5: 'Bloqueo GPS',
  6: 'Alta / Reingreso',
  7: 'Baja Operador',
  8: 'Servicios Públicos',
  9: 'Antidoping',
  10: 'Otro',
};

const MANTENIMIENTO_LABELS = {
  1: 'Agencia',
  2: 'Carrocería',
  3: 'Eléctrico',
  4: 'Muelles',
  5: 'Hojalatero',
  6: 'Llantas',
  7: 'Mecánico',
};

const ESTATUS_MANTENIMIENTO_OPTIONS = [
  { value: 1, label: 'Pendiente' },
  { value: 2, label: 'En proceso' },
  { value: 3, label: 'Finalizado' },
];

const RESPONSABILIDAD_MAP = {
  0: 'Por determinar',
  1: 'Nosotros',
  2: 'Tercero',
  3: 'Compartida',
};

const METODO_SOLUCION_MAP = {
  0: 'Pendiente',
  1: 'Forma directa',
  2: 'Póliza de seguro',
  3: 'Pago efectivo',
  4: 'Pase a taller',
};

const ESTATUS_CHOQUE_MAP = {
  1: 'Pendiente',
  2: 'En proceso',
  3: 'Finalizado',
};

const getLocalDateTimeInput = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const normalizeLocalDateTime = (val) => {
  const base = val || '';
  return base && (base.length === 16 ? `${base}:00` : base) || null;
};

const parseHoraLiteral = (valor) => {
  if (!valor) return null;
  // Quita la 'Z' o el offset (+/-HH:mm) para que la hora en el string no se desplace por zona horaria
  const limpio = String(valor).trim().replace(/(Z|[+-]\d{2}:?\d{2})$/i, '');
  const fecha = new Date(limpio);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
};

const formatHora = (valor) => {
  const fecha = parseHoraLiteral(valor);
  if (!fecha) return valor ? String(valor) : '--:--';
  return fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatFechaHora = (valor) => {
  if (!valor) return 'Sin registro';
  const fecha = parseHoraLiteral(valor);
  if (!fecha) return String(valor);
  return fecha.toLocaleString();
};

const getRecordId = (record) => record?.id || record?.Id || record?._id;

export default function HistoryView({
  onSelectRecord,
  operadores = [],
  unidades = [],
  rutas = [],
  acciones,
  puedeEditar: puedeEditarProp,
  puedeEliminar: puedeEliminarProp,
  puedeCrear: puedeCrearProp,
}) {
  const accionesResueltas = acciones || obtenerAcciones(null, 'historial');
  const canCreate = Boolean(puedeCrearProp ?? accionesResueltas?.crear);
  const canEdit = Boolean(puedeEditarProp ?? accionesResueltas?.editar);
  const canDelete = Boolean(puedeEliminarProp ?? accionesResueltas?.eliminar);

  const [activeTab, setActiveTab] = useState('incidencias');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [pagina, setPagina] = useState(1);
      const [paginacion, setPaginacion] = useState({
      paginaActual: 1,
      tamañoPagina: 50,
      totalRegistros: 0,
      totalPaginas: 1,
      tienePaginaAnterior: false,
      tienePaginaSiguiente: false,
    });

  // Estado local para el Modal de Detalle
  const [localSelectedRecord, setLocalSelectedRecord] = useState(null);

  // Estados para el cierre directo de eventos activos
  const [closingId, setClosingId] = useState(null);
  const [horaSalidaInput, setHoraSalidaInput] = useState(() => getLocalDateTimeInput());
  const [vueltasPerdidasInput, setVueltasPerdidasInput] = useState(0);
  const [saving, setSaving] = useState(false);

  // Estado para cambio de estatus en mantenimiento por ID de registro
  const [updatingEstatusId, setUpdatingEstatusId] = useState(null);

  const operadoresMap = useMemo(() => {
    const map = new Map();
    operadores.forEach(op => {
      const id = op.id || op.Id || op.operadorId || op.OperadorId || op._id;
      id && map.set(String(id).trim(), op);
    });
    return map;
  }, [operadores]);

  const unidadesMap = useMemo(() => {
    const map = new Map();
    unidades.forEach(un => {
      const id = un.id || un.Id || un.unidadId || un.UnidadId || un._id;
      id && map.set(String(id).trim(), un);
    });
    return map;
  }, [unidades]);

  const rutasMap = useMemo(() => {
    const map = new Map();
    rutas.forEach(ru => {
      const id = ru.id || ru.Id || ru.rutaId || ru.RutaId || ru._id;
      id && map.set(String(id).trim(), ru);
    });
    return map;
  }, [rutas]);

  const getNombreOperador = (opId) => {
    const op = opId ? operadoresMap.get(String(opId).trim()) : null;
    return !opId
      ? 'Sin Operador Asignado'
      : (op ? (op.nombre || op.Nombre || op.nombreCompleto || op.nombreOperador || opId) : opId);
  };

  const getNombreUnidad = (unId) => {
    const un = unId ? unidadesMap.get(String(unId).trim()) : null;
    return !unId
      ? 'Sin Unidad Asignada'
      : (un ? (un.nombreUnidad || un.NombreUnidad || un.nombre || un.numeroUnidad || un.placa || unId) : unId);
  };

  const getNombreRuta = (record) => {
    const rId = record.rutaId || record.RutaId;
    const ruPorId = rId ? rutasMap.get(String(rId).trim()) : null;
    const ruPorNombre = !ruPorId && record.ruta ? rutasMap.get(String(record.ruta).trim()) : null;

    return (
      (ruPorId && (ruPorId.nombre || ruPorId.Nombre || ruPorId.nombreRuta || ruPorId.ruta || record.ruta || rId)) ||
      (ruPorNombre && (ruPorNombre.nombre || ruPorNombre.Nombre || ruPorNombre.nombreRuta || record.ruta)) ||
      record.ruta ||
      'Ruta General'
    );
  };

  // Soporta el nuevo objeto `evento` y conserva fallback a `incidencia` / `mantenimiento`
  const getEventoData = (record) => {
    const tipoNum = Number(record.tipoEvento);
    return (
      record.evento ||
      ((tipoNum === 1 || record.incidencia) && { ...(record.incidencia || {}), tipoEvento: 1 }) ||
      ((tipoNum === 2 || record.mantenimiento) && { ...(record.mantenimiento || {}), tipoEvento: 2 }) ||
      null
    );
  };

  const isMantenimientoRecord = (record) => {
    const ev = getEventoData(record);
    return Number(ev?.tipoEvento ?? record.tipoEvento) === 2 || Boolean(record.mantenimiento);
  };

  const isChoqueEvent = (ev) => {
    return Boolean(ev && (Number(ev.tipoIncidencia) === 1 || ev.detalles || ev.choque));
  };

  const getTipoEventoLabel = (record) => {
    return isMantenimientoRecord(record) ? 'Mantenimiento' : 'Incidencia Operativa';
  };

  const getClasificacionLabel = (record) => {
    const ev = getEventoData(record);
    const esMant = isMantenimientoRecord(record);
    const tipoMant = ev?.tipoMantenimiento;
    const tipoInc = ev?.tipoIncidencia;
    const baseInc = INCIDENCIA_LABELS[Number(tipoInc)] || ev?.nombreIncidencia || 'Incidencia Operativa';

    return !ev
      ? 'Evento Operativo'
      : (esMant
          ? (MANTENIMIENTO_LABELS[Number(tipoMant)] || tipoMant || 'Mantenimiento')
          : (isChoqueEvent(ev) ? `${baseInc} [Choque]` : baseInc));
  };

  const buildUpdatePayload = (record, nextEvento) => {
    const esInc = Number(nextEvento.tipoEvento) === 1;
    const inspeccionActual = record.inspeccion || {
      niveles: { nivelAceite: 100, nivelGasolina: 100, nivelAnticongelante: 100 },
      llantas: { delanteraIzquierda: 100, delanteraDerecha: 100, traseraIzquierda: 100, traseraDerecha: 100, refaccion: null },
      kilometraje: 0,
      unidadLimpia: true,
      documentacion: esInc ? { tieneTarjeton: true, tienePoliza: true, tieneLicencia: true } : null,
    };

    return {
      ruta: record.ruta || getNombreRuta(record),
      operadorId: record.operadorId || record.OperadorId,
      unidadId: record.unidadId || record.UnidadId,
      inspeccion: {
        ...inspeccionActual,
        documentacion: esInc
          ? (inspeccionActual.documentacion ?? { tieneTarjeton: true, tienePoliza: true, tieneLicencia: true })
          : null,
      },
      evento: nextEvento,
    };
  };

  const persistRecordUpdate = async (record, nextEvento, fallbackAction) => {
    const recordId = getRecordId(record);
    const fullPayload = buildUpdatePayload(record, nextEvento);

    const updater =
      (typeof apiService.actualizarRegistro === 'function' && (() => apiService.actualizarRegistro(recordId, fullPayload))) ||
      (typeof apiService.updateRegistroOperativo === 'function' && (() => apiService.updateRegistroOperativo(recordId, fullPayload))) ||
      (typeof fallbackAction === 'function' && (() => fallbackAction(recordId, fullPayload))) ||
      (() => Promise.reject(new Error('No se encontró un método de actualización en apiService.')));

    return updater();
  };


  // Cargar registros por tipo
 const loadTabData = useCallback(async () => {
  setLoading(true);
  const tabConfig = TABS.find(t => t.key === activeTab);
  try {
    if (!tabConfig) {
      setRecords([]);
      return;
    }

    const data = typeof apiService.getRegistrosPorTipoPaginado === 'function'
      ? await apiService.getRegistrosPorTipoPaginado(tabConfig.typeId, pagina)
      : await apiService.getRegistrosPorTipo(tabConfig.typeId);

    const list = Array.isArray(data) ? data : (data?.datos || []);
    setRecords(list);

    setPaginacion({
      paginaActual: data?.paginaActual ?? pagina,
      tamañoPagina: data?.tamañoPagina ?? list.length,
      totalRegistros: data?.totalRegistros ?? list.length,
      totalPaginas: Math.max(1, data?.totalPaginas ?? 1),
      tienePaginaAnterior: Boolean(data?.tienePaginaAnterior),
      tienePaginaSiguiente: Boolean(data?.tienePaginaSiguiente),
    });
  } catch (err) {
    console.error(`Error al cargar registros para ${activeTab}:`, err);
    setRecords([]);
  } finally {
    setLoading(false);
  }
}, [activeTab, pagina]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const handleOpenDetail = (record) => {
    setLocalSelectedRecord(record);
    typeof onSelectRecord === 'function' && onSelectRecord(record);
  };

  const handleCerrarEvento = async (record) => {
    const ev = getEventoData(record);
    const permitido = canEdit && Boolean(ev);

    permitido && setSaving(true);
    permitido && (await (async () => {
      try {
        const nextEvento = {
          ...ev,
          horaSalida: normalizeLocalDateTime(horaSalidaInput) || normalizeLocalDateTime(getLocalDateTimeInput()),
          vueltasPerdidas: Number(vueltasPerdidasInput ?? 0),
        };

        await persistRecordUpdate(record, nextEvento, (id, fullPayload) =>
          apiService.actualizarSalidaRegistro?.(id, {
            horaSalida: nextEvento.horaSalida,
            vueltasPerdidas: nextEvento.vueltasPerdidas,
            evento: nextEvento,
            datos: fullPayload,
          })
        );

        setClosingId(null);
        await loadTabData();
      } catch (err) {
        alert(`Error al actualizar en la API: ${err.message}`);
      } finally {
        setSaving(false);
      }
    })());
  };

  const handleCambiarEstatusMantenimiento = async (record, nuevoEstatus) => {
    const recordId = getRecordId(record);
    const ev = getEventoData(record);
    const permitido = canEdit && Boolean(ev);
    const estatusNum = Number(nuevoEstatus);

    permitido && setUpdatingEstatusId(recordId);
    permitido && (await (async () => {
      try {
        const nextEvento = {
          ...ev,
          tipoEvento: 2,
          estatus: estatusNum,
        };

        await persistRecordUpdate(record, nextEvento, (id, fullPayload) =>
          apiService.actualizarEstatusMantenimiento?.(id, {
            estatus: estatusNum,
            evento: nextEvento,
            datos: fullPayload,
          })
        );

        setRecords(prev =>
          prev.map(item => {
            const coincide = getRecordId(item) === recordId;
            return !coincide ? item : {
              ...item,
              evento: item.evento ? { ...item.evento, estatus: estatusNum } : undefined,
              mantenimiento: item.mantenimiento ? { ...item.mantenimiento, estatus: estatusNum } : undefined,
            };
          })
        );
      } catch (err) {
        alert(`Error al actualizar estatus de mantenimiento: ${err.message}`);
      } finally {
        setUpdatingEstatusId(null);
      }
    })());
  };

  // Filtrado de búsqueda usando los nombres resueltos desde las props
  const filteredRecords = records.filter((r) => {
    const opNombre = getNombreOperador(r.operadorId || r.OperadorId).toLowerCase();
    const unNombre = getNombreUnidad(r.unidadId || r.UnidadId).toLowerCase();
    const ruNombre = getNombreRuta(r).toLowerCase();
    const clasificacion = getClasificacionLabel(r).toLowerCase();
    const term = search.toLowerCase();
    const recId = String(getRecordId(r) || '').toLowerCase();

    return (
      ruNombre.includes(term) ||
      opNombre.includes(term) ||
      unNombre.includes(term) ||
      clasificacion.includes(term) ||
      recId.includes(term)
    );
  });

  const handleExportExcel = () => {
    const sinDatos = filteredRecords.length === 0;
    sinDatos && alert('No hay datos disponibles para exportar.');

    !sinDatos && (() => {
      const fechaHoy = getLocalDateTimeInput().slice(0, 10);

      if (activeTab === 'incidencias') {
        const filasIncidencias = filteredRecords.map((r) => {
          const ev = getEventoData(r) || {};
          const insp = r.inspeccion || r.Inspeccion || {};
          const niv = insp.niveles || insp.Niveles || r.niveles || {};
          const ll = insp.llantas || insp.Llantas || r.llantas || {};
          const doc = insp.documentacion || insp.Documentacion || {};
          const det = ev.detalles || ev.choque || r.incidencia?.choque || null;
          const esChoque = Number(ev.tipoIncidencia) === 1 || Boolean(det);
          const limpiaVal = insp.unidadLimpia ?? insp.UnidadLimpia;
          const refVal = ll.refaccion ?? ll.Refaccion;
          const tarjetonVal = doc.tieneTarjeton ?? doc.TieneTarjeton;
          const polizaVal = doc.tienePoliza ?? doc.TienePoliza;
          const licenciaVal = doc.tieneLicencia ?? doc.TieneLicencia;

          return {
            'ID Registro': getRecordId(r) || '',
            'Fecha Registro': (r.fechaRegistro || r.FechaRegistro) ? formatFechaHora(r.fechaRegistro || r.FechaRegistro) : 'N/A',
            'Ruta': getNombreRuta(r),
            'Unidad': getNombreUnidad(r.unidadId || r.UnidadId),
            'Operador': getNombreOperador(r.operadorId || r.OperadorId),

            // Inspección
            'Kilometraje': insp.kilometraje ?? insp.Kilometraje ?? '',
            'Unidad Limpia': limpiaVal === true ? 'Sí' : (limpiaVal === false ? 'No' : ''),
            'Nivel Aceite (%)': niv.nivelAceite ?? niv.NivelAceite ?? '',
            'Nivel Gasolina (%)': niv.nivelGasolina ?? niv.NivelGasolina ?? '',
            'Nivel Anticongelante (%)': niv.nivelAnticongelante ?? niv.NivelAnticongelante ?? '',
            'Llanta Delantera Izquierda (%)': ll.delanteraIzquierda ?? ll.DelanteraIzquierda ?? '',
            'Llanta Delantera Derecha (%)': ll.delanteraDerecha ?? ll.DelanteraDerecha ?? '',
            'Llanta Trasera Izquierda (%)': ll.traseraIzquierda ?? ll.TraseraIzquierda ?? '',
            'Llanta Trasera Derecha (%)': ll.traseraDerecha ?? ll.TraseraDerecha ?? '',
            'Llanta Refacción (%)': (refVal === null || refVal === undefined) ? 'N/A (null)' : refVal,
            'Tiene Tarjetón': tarjetonVal === true ? 'Sí' : (tarjetonVal === false ? 'No' : ''),
            'Tiene Póliza': polizaVal === true ? 'Sí' : (polizaVal === false ? 'No' : ''),
            'Tiene Licencia': licenciaVal === true ? 'Sí' : (licenciaVal === false ? 'No' : ''),

            // Incidencia
            'Tipo de Evento': getTipoEventoLabel(r),
            'Tipo de Incidencia': INCIDENCIA_LABELS[Number(ev.tipoIncidencia)] || ev.nombreIncidencia || 'Incidencia Operativa',
            'Descripción': ev.descripcion || '',
            'Vueltas Perdidas': ev.vueltasPerdidas ?? 0,
            'Hora Entrada': formatFechaHora(ev.horaEntrada),
            'Hora Salida': formatFechaHora(ev.horaSalida),
            'Estado': ev.horaSalida ? 'Finalizado' : 'Activo',

            // Detalles de choque
            'Es Choque': esChoque ? 'Sí' : 'No',
            'Responsabilidad': (esChoque && det) ? (RESPONSABILIDAD_MAP[Number(det.responsabilidad)] ?? det.responsabilidad) : 'N/A',
            'Método de Solución': (esChoque && det) ? (METODO_SOLUCION_MAP[Number(det.metodoSolucion)] ?? det.metodoSolucion) : 'N/A',
            'Estatus Choque': (esChoque && det) ? (ESTATUS_CHOQUE_MAP[Number(det.estatus)] ?? det.estatus) : 'N/A',
            'Cantidad Imágenes': (esChoque && det) ? (det.imagenesUrls?.length ?? det.imagenesIds?.length ?? 0) : 0,
          };
        });

        const worksheet = XLSX.utils.json_to_sheet(filasIncidencias);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'INCIDENCIAS');
        XLSX.writeFile(workbook, `Reporte_Incidencias_${fechaHoy}.xlsx`);
      }

      activeTab !== 'incidencias' && (() => {
        const filasMantenimientos = filteredRecords.map((r) => {
          const ev = getEventoData(r) || {};
          const insp = r.inspeccion || r.Inspeccion || {};
          const niv = insp.niveles || insp.Niveles || r.niveles || {};
          const ll = insp.llantas || insp.Llantas || r.llantas || {};
          const estatusLabel = ESTATUS_MANTENIMIENTO_OPTIONS.find(
            (o) => o.value === Number(ev.estatus)
          )?.label;
          const limpiaVal = insp.unidadLimpia ?? insp.UnidadLimpia;
          const refVal = ll.refaccion ?? ll.Refaccion;

          return {
            'ID Registro': getRecordId(r) || '',
            'Fecha Registro': (r.fechaRegistro || r.FechaRegistro) ? formatFechaHora(r.fechaRegistro || r.FechaRegistro) : 'N/A',
            'Ruta': getNombreRuta(r),
            'Unidad': getNombreUnidad(r.unidadId || r.UnidadId),
            'Operador': getNombreOperador(r.operadorId || r.OperadorId),

            // Inspección (en mantenimiento documentacion es null)
            'Kilometraje': insp.kilometraje ?? insp.Kilometraje ?? '',
            'Unidad Limpia': limpiaVal === true ? 'Sí' : (limpiaVal === false ? 'No' : ''),
            'Nivel Aceite (%)': niv.nivelAceite ?? niv.NivelAceite ?? '',
            'Nivel Gasolina (%)': niv.nivelGasolina ?? niv.NivelGasolina ?? '',
            'Nivel Anticongelante (%)': niv.nivelAnticongelante ?? niv.NivelAnticongelante ?? '',
            'Llanta Delantera Izquierda (%)': ll.delanteraIzquierda ?? ll.DelanteraIzquierda ?? '',
            'Llanta Delantera Derecha (%)': ll.delanteraDerecha ?? ll.DelanteraDerecha ?? '',
            'Llanta Trasera Izquierda (%)': ll.traseraIzquierda ?? ll.TraseraIzquierda ?? '',
            'Llanta Trasera Derecha (%)': ll.traseraDerecha ?? ll.TraseraDerecha ?? '',
            'Llanta Refacción (%)': (refVal === null || refVal === undefined) ? 'N/A (null)' : refVal,

            // Mantenimiento
            'Tipo de Evento': getTipoEventoLabel(r),
            'Tipo de Mantenimiento': MANTENIMIENTO_LABELS[Number(ev.tipoMantenimiento)] || ev.tipoMantenimiento || '',
            'Responsable': ev.responsable || '',
            'Estatus': estatusLabel || ev.estatus || '',
            'Descripción': ev.descripcion || '',
            'Vueltas Perdidas': ev.vueltasPerdidas ?? 0,
            'Hora Entrada': formatFechaHora(ev.horaEntrada),
            'Hora Salida': formatFechaHora(ev.horaSalida),
            'Estado': ev.horaSalida ? 'Finalizado' : 'Activo',
          };
        });

        const worksheet = XLSX.utils.json_to_sheet(filasMantenimientos);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'MANTENIMIENTOS');
        XLSX.writeFile(workbook, `Reporte_Mantenimientos_${fechaHoy}.xlsx`);
      })();
    })();
  };

  return (
    <div
      style={{
        background: '#ffffff',
        padding: 'clamp(14px, 3vw, 24px)',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        width: '100%',
        maxWidth: '100%',
        minWidth: 0,
        boxSizing: 'border-box',
        overflowX: 'clip',
      }}
    >
      {/* CABECERA */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px',
          minWidth: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: '1 1 240px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              backgroundColor: '#ede9fe',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <FileText size={22} color="#7c3aed" />
          </div>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ color: '#1e293b', margin: 0, fontSize: 'clamp(17px, 2.2vw, 20px)', fontWeight: '700', lineHeight: 1.25 }}>
              Historial y Gestión Operativa
            </h3>
            <p style={{ color: '#64748b', fontSize: '13px', margin: '2px 0 0 0', lineHeight: 1.35 }}>
              Seguimiento detallado de unidades, operadores y eventos.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportExcel}
          style={{
            backgroundColor: '#7c3aed',
            color: '#ffffff',
            border: 'none',
            padding: '9px 16px',
            borderRadius: '8px',
            fontWeight: '600',
            cursor: 'pointer',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            flexShrink: 0,
          }}
        >
          Exportar a Excel
        </button>
      </div>

      {/* PESTAÑAS */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          marginBottom: '20px',
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: '12px',
          flexWrap: 'wrap',
        }}
      >
        {TABS.map((tab) => (
          <button
            type="button"
            key={tab.key}
            onClick={() => {
              setActiveTab(tab.key);
              setPagina(1);
              setClosingId(null);
            }}
            style={{
              padding: '9px 16px',
              borderRadius: '8px',
              border: activeTab === tab.key ? '1px solid #7c3aed' : '1px solid #cbd5e1',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '13px',
              backgroundColor: activeTab === tab.key ? '#ede9fe' : '#ffffff',
              color: activeTab === tab.key ? '#5b21b6' : '#475569',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s',
              maxWidth: '100%',
            }}
          >
            {tab.key === 'incidencias' ? <AlertCircle size={16} /> : <Wrench size={16} />}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* BUSCADOR */}
      <div style={{ marginBottom: '20px' }}>
        <input
          type="text"
          placeholder="Buscar por ruta, operador, unidad o clasificación..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%',
            maxWidth: '380px',
            padding: '10px 14px',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            fontSize: '13px',
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      </div>

      {/* LISTADO PRINCIPAL */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#7c3aed', fontWeight: '600', fontSize: '14px' }}>
          Cargando registros...
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '16px', minWidth: 0 }}>
          {filteredRecords.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                color: '#64748b',
                padding: '40px 16px',
                background: '#f8fafc',
                borderRadius: '10px',
                border: '1px dashed #cbd5e1',
                fontSize: '14px',
              }}
            >
              No se encontraron registros en esta sección.
            </div>
          ) : (
            filteredRecords.map((r) => {
              const recId = getRecordId(r);
              const subData = getEventoData(r);
              const isActive = Boolean(subData && !subData.horaSalida);
              const esMantenimiento = isMantenimientoRecord(r);
              const estatusActualLabel =
                ESTATUS_MANTENIMIENTO_OPTIONS.find(
                  (opt) => opt.value === Number(subData?.estatus ?? 1)
                )?.label || 'Pendiente';

              return (
                <div
                  key={recId}
                  style={{
                    background: '#ffffff',
                    border: isActive ? '1.5px solid #7c3aed' : '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: 'clamp(12px, 2.5vw, 16px) clamp(14px, 2.8vw, 20px)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02)',
                    minWidth: 0,
                    maxWidth: '100%',
                    boxSizing: 'border-box',
                  }}
                >
                  {/* FILA 1: RUTA, UNIDAD, OPERADOR + ESTATUS Y ESTADO DEL EVENTO */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                      borderBottom: '1px solid #f1f5f9',
                      paddingBottom: '12px',
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        gap: '14px 22px',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        minWidth: 0,
                        flex: '1 1 320px',
                      }}
                    >
                      {/* RUTA */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: '1 1 150px' }}>
                        <div style={{ padding: '8px', backgroundColor: '#f5f3ff', borderRadius: '8px', color: '#7c3aed', flexShrink: 0 }}>
                          <AlertCircle size={18} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', display: 'block', textTransform: 'uppercase' }}>
                            Ruta / Recorrido
                          </span>
                          <span style={{ fontSize: '14px', fontWeight: '700', color: '#1e293b', display: 'block', overflowWrap: 'anywhere' }}>
                            {getNombreRuta(r)}
                          </span>
                        </div>
                      </div>

                      {/* UNIDAD */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: '1 1 130px' }}>
                        <div style={{ padding: '8px', backgroundColor: '#f1f5f9', borderRadius: '8px', color: '#334155', flexShrink: 0 }}>
                          <Truck size={18} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', display: 'block', textTransform: 'uppercase' }}>
                            Unidad
                          </span>
                          <span style={{ fontSize: '14px', fontWeight: '700', color: '#1e293b', display: 'block', overflowWrap: 'anywhere' }}>
                            {getNombreUnidad(r.unidadId || r.UnidadId)}
                          </span>
                        </div>
                      </div>

                      {/* OPERADOR */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: '1 1 160px' }}>
                        <div style={{ padding: '8px', backgroundColor: '#f1f5f9', borderRadius: '8px', color: '#334155', flexShrink: 0 }}>
                          <User size={18} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', display: 'block', textTransform: 'uppercase' }}>
                            Operador / Usuario
                          </span>
                          <span style={{ fontSize: '14px', fontWeight: '700', color: '#1e293b', display: 'block', overflowWrap: 'anywhere' }}>
                            {getNombreOperador(r.operadorId || r.OperadorId)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', minWidth: 0 }}>
                      {esMantenimiento && subData && canEdit && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <label
                            htmlFor={`estatus-${recId}`}
                            style={{ fontSize: '11px', fontWeight: '700', color: '#5b21b6', textTransform: 'uppercase' }}
                          >
                            Estatus:
                          </label>
                          <select
                            id={`estatus-${recId}`}
                            disabled={updatingEstatusId === recId}
                            value={Number(subData.estatus ?? 1)}
                            onChange={(e) => handleCambiarEstatusMantenimiento(r, e.target.value)}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '8px',
                              border: '1px solid #c4b5fd',
                              backgroundColor: '#f5f3ff',
                              color: '#5b21b6',
                              fontWeight: '700',
                              fontSize: '12px',
                              cursor: updatingEstatusId === recId ? 'wait' : 'pointer',
                              maxWidth: '100%',
                            }}
                          >
                            {ESTATUS_MANTENIMIENTO_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {esMantenimiento && subData && !canEdit && (
                        <span
                          style={{
                            background: '#f5f3ff',
                            color: '#5b21b6',
                            padding: '5px 10px',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: '700',
                            border: '1px solid #ddd6fe',
                          }}
                        >
                          Estatus: {estatusActualLabel}
                        </span>
                      )}

                      {isActive ? (
                        <span
                          style={{
                            background: '#ede9fe',
                            color: '#5b21b6',
                            padding: '5px 10px',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: '700',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Clock size={14} /> Evento Activo
                        </span>
                      ) : (
                        <span
                          style={{
                            background: '#f5f3ff',
                            color: '#6d28d9',
                            padding: '5px 10px',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: '700',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <CheckCircle size={14} /> Finalizado
                        </span>
                      )}
                    </div>
                  </div>

                  {/* FILA 2: DATOS DEL EVENTO + ACCIONES EN LA MISMA FILA */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '14px',
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
                        gap: '12px 14px',
                        flex: '1 1 260px',
                        minWidth: 0,
                        alignItems: 'start',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', display: 'block', textTransform: 'uppercase' }}>
                          Tipo de Evento
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#7c3aed', display: 'block', overflowWrap: 'anywhere' }}>
                          {getTipoEventoLabel(r)}
                        </span>
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', display: 'block', textTransform: 'uppercase' }}>
                          Clasificación
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#7c3aed', display: 'block', overflowWrap: 'anywhere' }}>
                          {getClasificacionLabel(r)}
                        </span>
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', display: 'block', textTransform: 'uppercase' }}>
                          Hora Entrada
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: '600', color: '#334155', display: 'block' }}>
                          {formatHora(subData?.horaEntrada)}
                        </span>
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', display: 'block', textTransform: 'uppercase' }}>
                          Hora Salida
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: '600', color: '#334155', display: 'block' }}>
                          {formatHora(subData?.horaSalida)}
                        </span>
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', display: 'block', textTransform: 'uppercase' }}>
                          Vueltas Perdidas
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#1e293b', display: 'block' }}>
                          {subData?.vueltasPerdidas ?? 0}
                        </span>
                      </div>
                    </div>

                    {/* Botones de Acción */}
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', maxWidth: '100%' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(r)}
                        style={{
                          background: '#f1f5f9',
                          border: '1px solid #cbd5e1',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: '600',
                          color: '#334155',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Ver Detalle
                      </button>
                      {isActive && canEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setClosingId(closingId === recId ? null : recId);
                            setHoraSalidaInput(getLocalDateTimeInput());
                            setVueltasPerdidasInput(subData?.vueltasPerdidas ?? 0);
                          }}
                          style={{
                            background: '#7c3aed',
                            color: '#fff',
                            border: 'none',
                            padding: '8px 14px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            fontWeight: '600',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          Cerrar Evento
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Panel de Cierre Rápido */}
                  {closingId === recId && canEdit && (
                    <div
                      style={{
                        width: '100%',
                        marginTop: '4px',
                        background: '#f5f3ff',
                        padding: '14px',
                        borderRadius: '10px',
                        border: '1px solid #ddd6fe',
                        boxSizing: 'border-box',
                      }}
                    >
                      <h4 style={{ margin: '0 0 10px 0', fontSize: '13px', fontWeight: '700', color: '#5b21b6' }}>
                        Finalizar Evento Operativo
                      </h4>
                      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                        <div style={{ flex: '1 1 190px', minWidth: 0 }}>
                          <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#5b21b6', marginBottom: '4px' }}>
                            HORA DE SALIDA
                          </label>
                          <input
                            type="datetime-local"
                            value={horaSalidaInput}
                            onChange={(e) => setHoraSalidaInput(e.target.value)}
                            style={{
                              width: '100%',
                              padding: '8px',
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                              fontSize: '13px',
                              background: '#fff',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                        <div style={{ flex: '1 1 130px', minWidth: 0 }}>
                          <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', color: '#5b21b6', marginBottom: '4px' }}>
                            VUELTAS PERDIDAS
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            placeholder="0"
                            value={
                              vueltasPerdidasInput === 0 || vueltasPerdidasInput === ''
                                ? ''
                                : vueltasPerdidasInput
                            }
                            onChange={(e) => {
                              const soloNumeros = e.target.value.replace(/\D/g, '');
                              setVueltasPerdidasInput(soloNumeros === '' ? '' : Number(soloNumeros));
                            }}
                            onBlur={(e) => {
                              const limpio = Number(String(e.target.value).replace(/\D/g, '') || 0);
                              setVueltasPerdidasInput(limpio);
                            }}
                            style={{
                              width: '100%',
                              padding: '8px',
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                              fontSize: '13px',
                              background: '#fff',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleCerrarEvento(r)}
                          style={{
                            background: '#7c3aed',
                            color: '#fff',
                            border: 'none',
                            padding: '9px 16px',
                            borderRadius: '8px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            fontSize: '13px',
                          }}
                        >
                          {saving ? 'Guardando...' : 'Confirmar Cierre'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setClosingId(null)}
                          style={{
                            background: '#f1f5f9',
                            color: '#334155',
                            border: 'none',
                            padding: '9px 16px',
                            borderRadius: '8px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            fontSize: '13px',
                          }}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* PAGINACIÓN */}
      {!loading && paginacion.totalRegistros > 0 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginTop: '20px',
            paddingTop: '14px',
            borderTop: '1px solid #e2e8f0',
            fontSize: '13px',
            color: '#475569',
            minWidth: 0,
          }}
        >
          <span style={{ overflowWrap: 'anywhere' }}>
            Mostrando <strong>{records.length}</strong> de <strong>{paginacion.totalRegistros}</strong> registros · Página{' '}
            <strong>{paginacion.paginaActual}</strong> de <strong>{paginacion.totalPaginas}</strong>
          </span>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={!paginacion.tienePaginaAnterior || pagina <= 1}
              onClick={() => setPagina((prev) => Math.max(1, prev - 1))}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                backgroundColor: !paginacion.tienePaginaAnterior || pagina <= 1 ? '#f8fafc' : '#ffffff',
                color: !paginacion.tienePaginaAnterior || pagina <= 1 ? '#94a3b8' : '#334155',
                fontWeight: '600',
                cursor: !paginacion.tienePaginaAnterior || pagina <= 1 ? 'not-allowed' : 'pointer',
              }}
            >
              Anterior
            </button>

            <button
              type="button"
              disabled={!paginacion.tienePaginaSiguiente || pagina >= paginacion.totalPaginas}
              onClick={() => setPagina((prev) => prev + 1)}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor:
                  !paginacion.tienePaginaSiguiente || pagina >= paginacion.totalPaginas ? '#ddd6fe' : '#7c3aed',
                color: '#ffffff',
                fontWeight: '600',
                cursor:
                  !paginacion.tienePaginaSiguiente || pagina >= paginacion.totalPaginas ? 'not-allowed' : 'pointer',
              }}
            >
              Siguiente
            </button>
          </div>
        </div>
      )}

      {/* MODAL DE DETALLE */}
      {localSelectedRecord && (
        <DetailModal
          record={localSelectedRecord}
          onClose={() => setLocalSelectedRecord(null)}
          operadores={operadores}
          unidades={unidades}
          rutas={rutas}
          puedeEditar={canEdit}
          puedeEliminar={canDelete}
          puedeCrear={canCreate}
        />
      )}
    </div>
  );
}
