import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ClipboardCheck,
  RefreshCw,
  UserPlus,
  LogIn,
  LogOut,
  UserX,
  Pencil,
  // Trash2, // <-- DESCOMENTAR AL HABILITAR ELIMINACIÓN
  CheckCircle2,
  AlertTriangle,
  X,
  Save,
  FileSpreadsheet,
  ChevronDown,
  Search,
  Check,
} from 'lucide-react';
import { apiService } from '../services/apiService';

const CAUSAS_INASISTENCIA = [
  'Enfermedad',
  'Problemas personales',
  'Permiso con goce de sueldo',
  'Permiso sin goce de sueldo',
  'Incapacidad',
  'Falta injustificada',
  'Vacaciones',
  'Comisión de trabajo',
  'Descanso'
];

const MOTIVOS_ASISTENCIA_SALIDA = [
  'Permiso con goce de sueldo',
  'Permiso sin goce de sueldo',
  'Salida por cita médica',
  'Salida por emergencia personal',
];

const ESTADOS_JORNADA = [
  { value: 1, label: 'Jornada Completa' },
  { value: 2, label: 'Jornada Incompleta' },
];

const getHoyIsoDate = () => {
  const ahora = new Date();
  const offsetMs = ahora.getTimezoneOffset() * 60000;
  return new Date(ahora.getTime() - offsetMs).toISOString().split('T')[0];
};

const formatHora = (valor) => {
  if (!valor) return 'Pendiente';
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime())
    ? String(valor)
    : fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const getRegistroId = (item) =>
  item?.id || item?.Id || item?.asistenciaId || item?.inasistenciaId || '';

const getTrabajadorIdItem = (item) =>
  item?.trabajadorId || item?.TrabajadorId || item?.trabajador?.id || '';

const esRegistroInasistencia = (item) => {
  if (item?._tipoRegistro === 'inasistencia') return true;
  if (item?._tipoRegistro === 'asistencia') return false;
  return item?.horaEntrada === undefined && item?.HoraEntrada === undefined;
};

export default function AsistenciasTrabajadoresView() {
  const [fechaConsulta, setFechaConsulta] = useState(getHoyIsoDate);
  const [registros, setRegistros] = useState([]);
  const [trabajadores, setTrabajadores] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Modal de Nuevo Registro (sin mostrar descripción; envía "Registro manual")
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tipoRegistro, setTipoRegistro] = useState('asistencia'); // 'asistencia' | 'inasistencia'
  const [trabajadorId, setTrabajadorId] = useState('');
  const [causaInasistencia, setCausaInasistencia] = useState(CAUSAS_INASISTENCIA[0]);

  // Dropdown desplegable con scroll para trabajadores dentro del modal
  const [dropdownTrabajadorOpen, setDropdownTrabajadorOpen] = useState(false);
  const [filtroTrabajador, setFiltroTrabajador] = useState('');
  const dropdownRef = useRef(null);

  // Modal de Edición (sin editar descripción; conserva su valor original)
  const [editModal, setEditModal] = useState({
    show: false,
    item: null,
    esInasistencia: false,
    estadoJornada: 1,
    motivoSelect: '',
    descripcionOriginal: '',
    causaSelect: CAUSAS_INASISTENCIA[0],
  });

  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 4000);
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownTrabajadorOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const cargarCatalogoTrabajadores = useCallback(async () => {
    try {
      const data = await apiService.getTrabajadores();
      const lista = Array.isArray(data)
        ? data
        : data?.datos || data?.items || data?.trabajadores || [];
      setTrabajadores(lista);
      if (lista.length > 0 && !trabajadorId) {
        const primerId = lista[0]?.id || lista[0]?.Id || '';
        setTrabajadorId(String(primerId));
      }
    } catch (err) {
      console.error('Error al cargar trabajadores:', err);
    }
  }, [trabajadorId]);

  const cargarDatosPorFecha = useCallback(
    async (fechaObjetivo = fechaConsulta) => {
      if (!fechaObjetivo) return;
      setLoading(true);
      try {
        const [resAsistencias, resInasistencias] = await Promise.allSettled([
          apiService.getAsistenciasTrabajadoresPorFecha(fechaObjetivo),
          apiService.getInasistenciasTrabajadoresPorFecha(fechaObjetivo),
        ]);

        let listaAsistencias = [];
        if (resAsistencias.status === 'fulfilled' && resAsistencias.value) {
          const rawA = resAsistencias.value;
          const arrA = Array.isArray(rawA) ? rawA : rawA?.datos || rawA?.items || [];
          listaAsistencias = arrA.map((a) => ({ ...a, _tipoRegistro: 'asistencia' }));
        }

        let listaInasistencias = [];
        if (resInasistencias.status === 'fulfilled' && resInasistencias.value) {
          const rawI = resInasistencias.value;
          const arrI = Array.isArray(rawI) ? rawI : rawI?.datos || rawI?.items || [];
          listaInasistencias = arrI.map((i) => ({ ...i, _tipoRegistro: 'inasistencia' }));
        }

        setRegistros([...listaAsistencias, ...listaInasistencias]);
      } catch (err) {
        console.error('Error al consultar registros del día:', err);
        showToast('Error al cargar los registros de la fecha', 'error');
      } finally {
        setLoading(false);
      }
    },
    [fechaConsulta]
  );

  useEffect(() => {
    cargarCatalogoTrabajadores();
  }, [cargarCatalogoTrabajadores]);

  useEffect(() => {
    cargarDatosPorFecha(fechaConsulta);
  }, [fechaConsulta, cargarDatosPorFecha]);

  const obtenerNombreTrabajador = (item) => {
    const directo =
      item?.nombreTrabajador ||
      item?.NombreTrabajador ||
      item?.trabajador?.nombre ||
      item?.trabajador?.Nombre;
    if (directo) return directo;

    const idItem = String(getTrabajadorIdItem(item));
    const encontrado = trabajadores.find(
      (t) => String(t?.id || t?.Id || '') === idItem
    );
    return encontrado?.nombre || encontrado?.Nombre || `ID: ${idItem || 'Desconocido'}`;
  };

  const trabajadorSeleccionadoObj = trabajadores.find(
    (tr) => String(tr?.id || tr?.Id || '') === String(trabajadorId)
  );
  const nombreTrabajadorSeleccionado =
    trabajadorSeleccionadoObj?.nombre ||
    trabajadorSeleccionadoObj?.Nombre ||
    'Selecciona un trabajador...';

  const trabajadoresFiltrados = trabajadores.filter((tr) => {
    const nombre = String(tr?.nombre || tr?.Nombre || '').toLowerCase();
    return nombre.includes(filtroTrabajador.trim().toLowerCase());
  });

  const handleAbrirModalRegistro = () => {
    setTipoRegistro('asistencia');
    setCausaInasistencia(CAUSAS_INASISTENCIA[0]);
    setFiltroTrabajador('');
    setDropdownTrabajadorOpen(false);
    if (trabajadores.length > 0 && !trabajadorId) {
      setTrabajadorId(String(trabajadores[0]?.id || trabajadores[0]?.Id || ''));
    }
    setIsModalOpen(true);
  };

  // POST: Siempre envía "Registro manual" sin exponerlo ni alterarlo al crear
  const handleRegistrar = async (e) => {
    e.preventDefault();
    const idLimpio = String(trabajadorId || '').trim();
    if (!idLimpio) {
      showToast('Selecciona un trabajador válido', 'error');
      return;
    }

    const descripcionFija = 'Registro manual';

    setSaving(true);
    try {
      if (tipoRegistro === 'asistencia') {
        await apiService.registrarAsistenciaTrabajador({
          trabajadorId: idLimpio,
          descripcion: descripcionFija,
        });
        showToast('Asistencia registrada con éxito', 'success');
      } else {
        await apiService.registrarInasistenciaTrabajador({
          trabajadorId: idLimpio,
          causa: causaInasistencia,
          descripcion: descripcionFija,
        });
        showToast('Inasistencia registrada con éxito', 'success');
      }

      setIsModalOpen(false);
      await cargarDatosPorFecha(fechaConsulta);
    } catch (err) {
      console.error('Error al guardar registro:', err);
      showToast('Error al guardar: ' + (err.message || 'Verifica los datos'), 'error');
    } finally {
      setSaving(false);
    }
  };

  // PUT /api/Asistencia/{id}/salida
  const handleRegistrarSalida = async (item) => {
    const id = getRegistroId(item);
    if (!id || saving) return;

    setSaving(true);
    try {
      await apiService.registrarSalidaAsistenciaTrabajador(id);
      showToast('Salida registrada con éxito', 'success');
      await cargarDatosPorFecha(fechaConsulta);
    } catch (err) {
      console.error('Error al registrar salida:', err);
      showToast('Error al registrar salida: ' + (err.message || ''), 'error');
    } finally {
      setSaving(false);
    }
  };

  // Abrir Modal de Edición conservando la descripción original sin permitir editarla
  const abrirModalEdicion = (item) => {
    const esInasist = esRegistroInasistencia(item);
    const descInicial = item.descripcion ?? item.Descripcion ?? '';
    const causaActual = String(item.causa ?? item.Causa ?? '').trim();

    if (esInasist) {
      setEditModal({
        show: true,
        item,
        esInasistencia: true,
        estadoJornada: 1,
        motivoSelect: '',
        descripcionOriginal: descInicial,
        causaSelect: CAUSAS_INASISTENCIA.includes(causaActual)
          ? causaActual
          : CAUSAS_INASISTENCIA[0],
      });
    } else {
      const estadoActual = Number(item.estadoJornada ?? item.EstadoJornada ?? 1);
      const motivoMatch = MOTIVOS_ASISTENCIA_SALIDA.find(
        (m) => m.toLowerCase() === causaActual.toLowerCase()
      );
      setEditModal({
        show: true,
        item,
        esInasistencia: false,
        estadoJornada: estadoActual || 1,
        motivoSelect: motivoMatch || MOTIVOS_ASISTENCIA_SALIDA[0],
        descripcionOriginal: descInicial,
        causaSelect: CAUSAS_INASISTENCIA[0],
      });
    }
  };

  // Guardar cambios de edición conservando intacta la descripción original
  const handleGuardarEdicion = async (e) => {
    e.preventDefault();
    const id = getRegistroId(editModal.item);
    if (!id || saving) return;

    setSaving(true);
    try {
      if (editModal.esInasistencia) {
        await apiService.actualizarInasistenciaTrabajador(id, {
          causa: editModal.causaSelect,
          descripcion: editModal.descripcionOriginal,
        });
        showToast('Inasistencia actualizada con éxito', 'success');
      } else {
        const esIncompleta = Number(editModal.estadoJornada) === 2;
        const causaFinal = esIncompleta ? editModal.motivoSelect || '' : '';

        await apiService.actualizarAsistenciaTrabajador(id, {
          estadoJornada: Number(editModal.estadoJornada || 1),
          descripcion: editModal.descripcionOriginal,
          causa: causaFinal,
        });
        showToast('Asistencia actualizada con éxito', 'success');
      }

      setEditModal((prev) => ({ ...prev, show: false, item: null }));
      await cargarDatosPorFecha(fechaConsulta);
    } catch (err) {
      console.error('Error al actualizar registro:', err);
      showToast('Error al actualizar: ' + (err.message || ''), 'error');
    } finally {
      setSaving(false);
    }
  };

  // Exportar tabla a archivo compatible con Excel (.xls con tabla HTML UTF-8)
  const handleExportarExcel = () => {
    if (registros.length === 0) {
      showToast('No hay registros en esta fecha para exportar', 'error');
      return;
    }

    const filasHtml = registros
      .map((item) => {
        const esInasist = esRegistroInasistencia(item);
        const estadoJornada = Number(item?.estadoJornada ?? item?.EstadoJornada ?? 1);
        const estatusTexto = esInasist
          ? 'Inasistencia'
          : estadoJornada === 2
            ? 'Jornada Incompleta'
            : 'Asistencia';
        const nombre = obtenerNombreTrabajador(item);
        const causa = item?.causa ?? item?.Causa ?? '';
        const descripcion = item?.descripcion ?? item?.Descripcion ?? '';
        const entrada = esInasist ? '' : formatHora(item?.horaEntrada || item?.HoraEntrada);
        const salida = esInasist ? '' : formatHora(item?.horaSalida || item?.HoraSalida);

        return `
          <tr>
            <td>${fechaConsulta}</td>
            <td>${nombre}</td>
            <td>${estatusTexto}</td>
            <td>${causa}</td>
            <td>${descripcion}</td>
            <td>${entrada}</td>
            <td>${salida}</td>
          </tr>
        `;
      })
      .join('');

    const tablaExcel = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8" /></head>
      <body>
        <table border="1">
          <thead>
            <tr style="background-color:#5b21b6;color:#ffffff;font-weight:bold;">
              <th>Fecha</th>
              <th>Trabajador</th>
              <th>Estatus</th>
              <th>Causa</th>
              <th>Descripción</th>
              <th>Entrada</th>
              <th>Salida</th>
            </tr>
          </thead>
          <tbody>
            ${filasHtml}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([tablaExcel], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Asistencias_Trabajadores_${fechaConsulta}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`Reporte de ${fechaConsulta} exportado a Excel`, 'success');
  };

  // ==================== [BOTÓN ELIMINAR COMENTADO PARA USO FUTURO] ====================
  /*
  const handleEliminar = async (item) => {
    const id = getRegistroId(item);
    if (!id || saving) return;

    setSaving(true);
    try {
      await apiService.eliminarAsistenciaTrabajador(id);
      showToast('Registro eliminado con éxito', 'success');
      await cargarDatosPorFecha(fechaConsulta);
    } catch (err) {
      console.error('Error al eliminar:', err);
      showToast('Error al eliminar: ' + (err.message || ''), 'error');
    } finally {
      setSaving(false);
    }
  };
  */
  // ====================================================================================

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
            background: toast.type === 'success' ? '#7c3aed' : '#4c1d95',
            color: '#fff',
            padding: '14px 20px',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(124, 58, 237, 0.25)',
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
          <ClipboardCheck size={24} color="#7c3aed" />
          <div>
            <h2 className="panel-title">Control de Asistencia e Inasistencias</h2>
            <p className="panel-desc">
              Registro diario en filas, control de jornadas y exportación a Excel.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            type="date"
            value={fechaConsulta}
            onChange={(e) => setFechaConsulta(e.target.value)}
            style={{
              padding: '9px 12px',
              borderRadius: '8px',
              border: '1px solid #ddd6fe',
              fontSize: '14px',
              background: '#faf5ff',
              color: '#4c1d95',
              fontWeight: '600',
            }}
          />

          <button
            type="button"
            onClick={() => cargarDatosPorFecha(fechaConsulta)}
            disabled={loading}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 14px',
              background: '#f5f3ff',
              color: '#5b21b6',
              border: '1px solid #ddd6fe',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: loading ? 'wait' : 'pointer',
              fontSize: '13px',
            }}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            Actualizar
          </button>

          <button
            type="button"
            onClick={handleExportarExcel}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 14px',
              background: '#ede9fe',
              color: '#5b21b6',
              border: '1px solid #c4b5fd',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '13px',
            }}
          >
            <FileSpreadsheet size={16} />
            Exportar Excel
          </button>

          <button
            type="button"
            onClick={handleAbrirModalRegistro}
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
              cursor: 'pointer',
              fontSize: '14px',
              boxShadow: '0 4px 12px rgba(124, 58, 237, 0.25)',
            }}
          >
            <UserPlus size={18} />
            Registrar Asistencia
          </button>
        </div>
      </div>

      {/* TABLA DE REGISTROS EN FILAS */}
      {loading && registros.length === 0 ? (
        <div
          style={{
            padding: '40px',
            textAlign: 'center',
            color: '#7c3aed',
            fontWeight: '600',
          }}
        >
          Consultando registros del {fechaConsulta}...
        </div>
      ) : registros.length === 0 ? (
        <div
          style={{
            padding: '40px',
            textAlign: 'center',
            color: '#64748b',
            background: '#faf5ff',
            borderRadius: '10px',
            border: '1px dashed #c4b5fd',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '15px',
              fontWeight: '600',
              color: '#4c1d95',
            }}
          >
            No hay registros de asistencia ni inasistencias para el {fechaConsulta}.
          </p>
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
              <tr
                style={{
                  borderBottom: '2px solid #ddd6fe',
                  color: '#5b21b6',
                  background: '#faf5ff',
                }}
              >
                <th style={{ padding: '12px 10px' }}>Trabajador</th>
                <th style={{ padding: '12px 10px' }}>Estatus</th>
                <th style={{ padding: '12px 10px' }}>Causa</th>
                <th style={{ padding: '12px 10px' }}>Descripción</th>
                <th style={{ padding: '12px 10px' }}>Entrada</th>
                <th style={{ padding: '12px 10px' }}>Salida</th>
                <th style={{ padding: '12px 10px', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {registros.map((item, idx) => {
                const id = getRegistroId(item) || idx;
                const esInasist = esRegistroInasistencia(item);
                const estadoJornada = Number(
                  item?.estadoJornada ?? item?.EstadoJornada ?? 1
                );
                const causaTexto = item?.causa ?? item?.Causa ?? '';
                const descTexto = item?.descripcion ?? item?.Descripcion ?? '';
                const entradaTexto = esInasist
                  ? ''
                  : formatHora(item?.horaEntrada || item?.HoraEntrada);
                const salidaTexto = esInasist
                  ? ''
                  : formatHora(item?.horaSalida || item?.HoraSalida);

                return (
                  <tr
                    key={`${esInasist ? 'ina' : 'asi'}-${id}`}
                    style={{ borderBottom: '1px solid #ede9fe' }}
                  >
                    <td
                      style={{
                        padding: '12px 10px',
                        fontWeight: '600',
                        color: '#1e293b',
                      }}
                    >
                      {obtenerNombreTrabajador(item)}
                    </td>

                    <td style={{ padding: '12px 10px' }}>
                      <span
                        style={{
                          padding: '4px 9px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: '700',
                          backgroundColor: esInasist
                            ? '#f3e8ff'
                            : estadoJornada === 2
                              ? '#ede9fe'
                              : '#f5f3ff',
                          color: esInasist
                            ? '#6b21a8'
                            : estadoJornada === 2
                              ? '#5b21b6'
                              : '#7c3aed',
                          border: '1px solid #ddd6fe',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {esInasist
                          ? 'Inasistencia'
                          : estadoJornada === 2
                            ? 'Jornada Incompleta'
                            : 'Asistencia'}
                      </span>
                    </td>

                    <td
                      style={{
                        padding: '12px 10px',
                        color: '#4c1d95',
                        fontWeight: causaTexto ? '600' : '400',
                      }}
                    >
                      {causaTexto}
                    </td>

                    <td
                      style={{
                        padding: '12px 10px',
                        color: '#475569',
                        fontSize: '13px',
                      }}
                    >
                      {descTexto}
                    </td>

                    <td
                      style={{
                        padding: '12px 10px',
                        color: '#334155',
                        fontWeight: '500',
                      }}
                    >
                      {entradaTexto}
                    </td>

                    <td
                      style={{
                        padding: '12px 10px',
                        color: '#334155',
                        fontWeight: '500',
                      }}
                    >
                      {salidaTexto}
                    </td>

                    <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                      <div
                        style={{
                          display: 'inline-flex',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        {!esInasist &&
                          (item?.horaEntrada || item?.HoraEntrada) &&
                          !(item?.horaSalida || item?.HoraSalida) && (
                            <button
                              type="button"
                              onClick={() => handleRegistrarSalida(item)}
                              disabled={saving}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '6px 10px',
                                background: '#7c3aed',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '12px',
                                fontWeight: '600',
                                cursor: 'pointer',
                              }}
                              title="Registrar Salida"
                            >
                              <LogOut size={13} /> Salida
                            </button>
                          )}

                        <button
                          type="button"
                          onClick={() => abrirModalEdicion(item)}
                          disabled={saving}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 10px',
                            background: '#f5f3ff',
                            color: '#5b21b6',
                            border: '1px solid #ddd6fe',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '600',
                            cursor: 'pointer',
                          }}
                          title="Editar Registro"
                        >
                          <Pencil size={13} /> Editar
                        </button>

                        {/* ============ [BOTÓN ELIMINAR COMENTADO] ============
                        <button
                          type="button"
                          onClick={() => handleEliminar(item)}
                          disabled={saving}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '6px 10px',
                            background: '#4c1d95',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '600',
                            cursor: 'pointer',
                          }}
                          title="Eliminar Registro"
                        >
                          <Trash2 size={13} />
                        </button>
                        ====================================================== */}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL PARA REGISTRAR ASISTENCIA / INASISTENCIA */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 9999,
            backdropFilter: 'blur(4px)',
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: '28px',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '480px',
              boxShadow: '0 25px 50px -12px rgba(76, 29, 149, 0.25)',
              border: '1px solid #ddd6fe',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
              }}
            >
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#4c1d95', margin: 0 }}>
                Registrar Asistencia o Falta
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleRegistrar}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#5b21b6',
                    marginBottom: '6px',
                  }}
                >
                  Tipo de Registro *
                </label>
                <select
                  value={tipoRegistro}
                  onChange={(e) => {
                    setTipoRegistro(e.target.value);
                    setCausaInasistencia(CAUSAS_INASISTENCIA[0]);
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    background: '#faf5ff',
                    color: '#1e293b',
                    fontWeight: '600',
                  }}
                >
                  <option value="asistencia">Asistencia</option>
                  <option value="inasistencia">Inasistencia</option>
                </select>
              </div>

              {/* DESPLEGABLE DE TRABAJADORES CON SCROLL Y CONTADOR */}
              <div ref={dropdownRef} style={{ position: 'relative' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '6px',
                  }}
                >
                  <label
                    style={{
                      fontSize: '12px',
                      fontWeight: '700',
                      color: '#5b21b6',
                    }}
                  >
                    Trabajador *
                  </label>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: '700',
                      color: '#5b21b6',
                      background: '#ede9fe',
                      padding: '2px 8px',
                      borderRadius: '999px',
                    }}
                  >
                    {trabajadores.length} registrados
                  </span>
                </div>

                {trabajadores.length > 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setDropdownTrabajadorOpen((prev) => !prev)}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: dropdownTrabajadorOpen
                          ? '1.5px solid #7c3aed'
                          : '1px solid #cbd5e1',
                        fontSize: '14px',
                        background: '#fff',
                        color: trabajadorId ? '#1e293b' : '#64748b',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontWeight: trabajadorId ? '600' : '400',
                        }}
                      >
                        {nombreTrabajadorSeleccionado}
                      </span>
                      <ChevronDown
                        size={16}
                        color="#5b21b6"
                        style={{
                          flexShrink: 0,
                          transform: dropdownTrabajadorOpen ? 'rotate(180deg)' : 'none',
                          transition: 'transform 0.15s',
                        }}
                      />
                    </button>

                    {dropdownTrabajadorOpen && (
                      <div
                        style={{
                          position: 'absolute',
                          top: 'calc(100% + 4px)',
                          left: 0,
                          right: 0,
                          zIndex: 50,
                          background: '#ffffff',
                          border: '1px solid #c4b5fd',
                          borderRadius: '10px',
                          boxShadow: '0 12px 28px rgba(76, 29, 149, 0.18)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            padding: '8px',
                            borderBottom: '1px solid #ede9fe',
                            background: '#faf5ff',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <Search size={14} color="#7c3aed" />
                          <input
                            type="text"
                            placeholder="Filtrar nombre..."
                            value={filtroTrabajador}
                            onChange={(e) => setFiltroTrabajador(e.target.value)}
                            autoFocus
                            style={{
                              width: '100%',
                              border: 'none',
                              outline: 'none',
                              background: 'transparent',
                              fontSize: '13px',
                              color: '#1e293b',
                            }}
                          />
                        </div>

                        <div
                          style={{
                            maxHeight: '230px',
                            overflowY: 'auto',
                            padding: '4px',
                          }}
                        >
                          {trabajadoresFiltrados.length === 0 ? (
                            <div
                              style={{
                                padding: '12px',
                                fontSize: '13px',
                                color: '#64748b',
                                textAlign: 'center',
                              }}
                            >
                              Sin coincidencias
                            </div>
                          ) : (
                            trabajadoresFiltrados.map((tr, i) => {
                              const id = String(tr?.id || tr?.Id || i);
                              const nombre = tr?.nombre || tr?.Nombre || id;
                              const activo = String(trabajadorId) === id;
                              return (
                                <button
                                  type="button"
                                  key={id}
                                  onClick={() => {
                                    setTrabajadorId(id);
                                    setDropdownTrabajadorOpen(false);
                                  }}
                                  style={{
                                    width: '100%',
                                    padding: '8px 10px',
                                    border: 'none',
                                    borderRadius: '6px',
                                    background: activo ? '#ede9fe' : 'transparent',
                                    color: activo ? '#4c1d95' : '#1e293b',
                                    fontWeight: activo ? '700' : '500',
                                    fontSize: '13px',
                                    textAlign: 'left',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '8px',
                                  }}
                                >
                                  <span
                                    style={{
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    {nombre}
                                  </span>
                                  {activo && <Check size={14} color="#7c3aed" />}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <input
                    type="text"
                    placeholder="ID del trabajador..."
                    value={trabajadorId}
                    onChange={(e) => setTrabajadorId(e.target.value)}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                    }}
                  />
                )}
              </div>

              {tipoRegistro === 'inasistencia' && (
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: '700',
                      color: '#5b21b6',
                      marginBottom: '6px',
                    }}
                  >
                    Causa de Inasistencia *
                  </label>
                  <select
                    value={causaInasistencia}
                    onChange={(e) => setCausaInasistencia(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                      background: '#fff',
                      color: '#1e293b',
                    }}
                  >
                    {CAUSAS_INASISTENCIA.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  justifyContent: 'flex-end',
                  marginTop: '8px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                  style={{
                    padding: '10px 16px',
                    background: '#f1f5f9',
                    color: '#334155',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '10px 20px',
                    background: saving ? '#a78bfa' : '#7c3aed',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '600',
                    cursor: saving ? 'not-allowed' : 'pointer',
                  }}
                >
                  {tipoRegistro === 'inasistencia' ? (
                    <UserX size={16} />
                  ) : (
                    <LogIn size={16} />
                  )}
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PARA EDITAR ASISTENCIA / INASISTENCIA (SIN EDITAR DESCRIPCIÓN) */}
      {editModal.show && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 9999,
            backdropFilter: 'blur(4px)',
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: '28px',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '480px',
              boxShadow: '0 25px 50px -12px rgba(76, 29, 149, 0.25)',
              border: '1px solid #ddd6fe',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
              }}
            >
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#4c1d95', margin: 0 }}>
                {editModal.esInasistencia ? 'Editar Inasistencia' : 'Editar Asistencia'}
              </h3>
              <button
                type="button"
                onClick={() =>
                  setEditModal((prev) => ({ ...prev, show: false, item: null }))
                }
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleGuardarEdicion}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
            >
              {editModal.esInasistencia ? (
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: '700',
                      color: '#5b21b6',
                      marginBottom: '6px',
                    }}
                  >
                    Causa *
                  </label>
                  <select
                    value={editModal.causaSelect}
                    onChange={(e) =>
                      setEditModal((prev) => ({
                        ...prev,
                        causaSelect: e.target.value,
                      }))
                    }
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                      background: '#fff',
                    }}
                  >
                    {CAUSAS_INASISTENCIA.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <>
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: '12px',
                        fontWeight: '700',
                        color: '#5b21b6',
                        marginBottom: '6px',
                      }}
                    >
                      Jornada
                    </label>
                    <select
                      value={editModal.estadoJornada}
                      onChange={(e) => {
                        const nuevaJornada = Number(e.target.value);
                        setEditModal((prev) => ({
                          ...prev,
                          estadoJornada: nuevaJornada,
                          motivoSelect:
                            nuevaJornada === 2
                              ? prev.motivoSelect || MOTIVOS_ASISTENCIA_SALIDA[0]
                              : '',
                        }));
                      }}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '14px',
                        background: '#fff',
                      }}
                    >
                      {ESTADOS_JORNADA.map((est) => (
                        <option key={est.value} value={est.value}>
                          {est.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {Number(editModal.estadoJornada) === 2 && (
                    <div>
                      <label
                        style={{
                          display: 'block',
                          fontSize: '12px',
                          fontWeight: '700',
                          color: '#5b21b6',
                          marginBottom: '6px',
                        }}
                      >
                        Causa de Salida Temprana / Retiro *
                      </label>
                      <select
                        value={editModal.motivoSelect || MOTIVOS_ASISTENCIA_SALIDA[0]}
                        onChange={(e) =>
                          setEditModal((prev) => ({
                            ...prev,
                            motivoSelect: e.target.value,
                          }))
                        }
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '14px',
                          background: '#fff',
                        }}
                      >
                        {MOTIVOS_ASISTENCIA_SALIDA.map((mot) => (
                          <option key={mot} value={mot}>
                            {mot}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}

              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  justifyContent: 'flex-end',
                  marginTop: '8px',
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setEditModal((prev) => ({ ...prev, show: false, item: null }))
                  }
                  disabled={saving}
                  style={{
                    padding: '10px 16px',
                    background: '#f1f5f9',
                    color: '#334155',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '10px 20px',
                    background: saving ? '#a78bfa' : '#7c3aed',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '600',
                    cursor: saving ? 'not-allowed' : 'pointer',
                  }}
                >
                  <Save size={16} />
                  {saving ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}