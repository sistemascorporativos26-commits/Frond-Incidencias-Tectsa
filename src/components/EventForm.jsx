import React, { useState, useMemo } from 'react';
import InspectionUnitView from './InspectionUnit/InspectionUnitView';
import IncidenciaFields from './events/IncidenciaFields';
import MantenimientoFields from './events/MantenimientoFields';
import { obtenerAcciones } from '../hooks/usePermisos';
import { Book, Save } from 'lucide-react';

const formatDateTimeLocal = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const normalizeIsoLocal = (val) => (!val ? null : val.length === 16 ? `${val}:00` : val);

export default function EventForm({
  onSubmit,
  loading,
  rutas = [],
  operadores = [],
  unidades = [],
  acciones,
  puedeCrear: puedeCrearProp,
  puedeEditar: puedeEditarProp,
  puedeEliminar: puedeEliminarProp
}) {
  const accionesResueltas = acciones || obtenerAcciones(null, 'registro');
  const canCreate = Boolean(puedeCrearProp ?? accionesResueltas?.crear);

  const [formData, setFormData] = useState({
    rutaId: '',
    ruta: '',
    operadorId: '',
    unidadId: '',
    tipoEvento: 1, // 1: IncidenciaOperativa, 2: Mantenimiento
    inspeccion: {
      niveles: {
        nivelAceite: 100,
        nivelGasolina: 80,
        nivelAnticongelante: 90,
      },
      llantas: {
        delanteraIzquierda: 100,
        delanteraDerecha: 100,
        traseraIzquierda: 90,
        traseraDerecha: 90,
        refaccion: null,
      },
      kilometraje: 0,
      unidadLimpia: true,
      documentacion: {
        tieneTarjeton: true,
        tienePoliza: true,
        tieneLicencia: true,
      }
    },
    incidencia: {
      tipoIncidencia: 1,
      motivoOtro: '',
      descripcion: '',
      vueltasPerdidas: 0,
      horaEntrada: formatDateTimeLocal(),
      horaSalida: '',
      detalles: {
        tipoDetalle: 1,
        responsabilidad: 1,
        metodoSolucion: 2,
        estatus: 1
      }
    },
    mantenimiento: {
      tipoMantenimiento: 7,
      responsable: '',
      estatus: 1,
      descripcion: '',
      vueltasPerdidas: 0,
      horaEntrada: formatDateTimeLocal(),
      horaSalida: '',
    },
  });

  const [imagenesFiles, setImagenesFiles] = useState([]);

  // 1. Filtrar Unidades exclusivamente por la Ruta seleccionada
  const unidadesFiltradas = useMemo(() => {
    return !formData.rutaId
      ? []
      : unidades.filter(un => {
          const unRutaId = un.rutaId ?? un.RutaId ?? un.idRuta ?? un.IdRuta ?? un.ruta?.id ?? un.ruta?.Id;
          return unRutaId != null && String(unRutaId) === String(formData.rutaId);
        });
  }, [unidades, formData.rutaId]);

  // 2. Filtrar Operadores asignados a la Unidad seleccionada
  const operadoresFiltrados = useMemo(() => {
    return !formData.unidadId
      ? []
      : operadores.filter(op => {
          const unidadesAsignadas = op.unidadesIds ?? op.UnidadesIds ?? op.unidadIds ?? op.UnidadIds ?? [];
          return Array.isArray(unidadesAsignadas) &&
            unidadesAsignadas.some(id => String(id) === String(formData.unidadId));
        });
  }, [operadores, formData.unidadId]);

  const handleNivelChange = (key, val) => {
    setFormData(prev => ({
      ...prev,
      inspeccion: {
        ...prev.inspeccion,
        niveles: { ...prev.inspeccion.niveles, [key]: Number(val) }
      }
    }));
  };

  const handleLlantaChange = (key, val) => {
    setFormData(prev => ({
      ...prev,
      inspeccion: {
        ...prev.inspeccion,
        llantas: {
          ...prev.inspeccion.llantas,
          [key]: val === null ? null : Number(val)
        }
      }
    }));
  };

  const handleInspeccionFieldChange = (field, val) => {
    setFormData(prev => ({
      ...prev,
      inspeccion: {
        ...prev.inspeccion,
        [field]: val
      }
    }));
  };

  const handleDocumentacionChange = (key, checked) => {
    setFormData(prev => ({
      ...prev,
      inspeccion: {
        ...prev.inspeccion,
        documentacion: {
          ...(prev.inspeccion.documentacion || { tieneTarjeton: true, tienePoliza: true, tieneLicencia: true }),
          [key]: Boolean(checked)
        }
      }
    }));
  };

  const handleSubObjectChange = (domain, field, value) => {
    setFormData(prev => ({
      ...prev,
      [domain]: { ...prev[domain], [field]: value }
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    canCreate && (() => {
      const tipoEventoNum = Number(formData.tipoEvento);
      const esIncidencia = tipoEventoNum === 1;
      const tipoIncidenciaNum = Number(formData.incidencia.tipoIncidencia);
      const esChoque = esIncidencia && tipoIncidenciaNum === 1;

      const inspeccionPayload = {
        niveles: {
          nivelAceite: Number(formData.inspeccion.niveles.nivelAceite),
          nivelGasolina: Number(formData.inspeccion.niveles.nivelGasolina),
          nivelAnticongelante: Number(formData.inspeccion.niveles.nivelAnticongelante)
        },
        llantas: {
          delanteraIzquierda: Number(formData.inspeccion.llantas.delanteraIzquierda),
          delanteraDerecha: Number(formData.inspeccion.llantas.delanteraDerecha),
          traseraIzquierda: Number(formData.inspeccion.llantas.traseraIzquierda),
          traseraDerecha: Number(formData.inspeccion.llantas.traseraDerecha),
          refaccion: formData.inspeccion.llantas.refaccion === null || formData.inspeccion.llantas.refaccion === undefined
            ? null
            : Number(formData.inspeccion.llantas.refaccion)
        },
        kilometraje: Number(formData.inspeccion.kilometraje || 0),
        unidadLimpia: Boolean(formData.inspeccion.unidadLimpia),
        documentacion: esIncidencia
          ? {
              tieneTarjeton: Boolean(formData.inspeccion.documentacion?.tieneTarjeton),
              tienePoliza: Boolean(formData.inspeccion.documentacion?.tienePoliza),
              tieneLicencia: Boolean(formData.inspeccion.documentacion?.tieneLicencia)
            }
          : null
      };

      const descripcionIncidencia =
        tipoIncidenciaNum === 10 && formData.incidencia.motivoOtro?.trim()
          ? `[Otro: ${formData.incidencia.motivoOtro.trim()}] ${formData.incidencia.descripcion}`
          : formData.incidencia.descripcion;

      const eventoPayload = esIncidencia
        ? {
            tipoEvento: 1,
            descripcion: descripcionIncidencia,
            vueltasPerdidas: Number(formData.incidencia.vueltasPerdidas || 0),
            horaEntrada: normalizeIsoLocal(formData.incidencia.horaEntrada),
            horaSalida: normalizeIsoLocal(formData.incidencia.horaSalida),
            tipoIncidencia: tipoIncidenciaNum,
            detalles: esChoque
              ? {
                  tipoDetalle: 1,
                  responsabilidad: Number(formData.incidencia.detalles?.responsabilidad ?? 1),
                  metodoSolucion: Number(formData.incidencia.detalles?.metodoSolucion ?? 2),
                  estatus: Number(formData.incidencia.detalles?.estatus ?? 1)
                }
              : null
          }
        : {
            tipoEvento: 2,
            descripcion: formData.mantenimiento.descripcion,
            vueltasPerdidas: Number(formData.mantenimiento.vueltasPerdidas || 0),
            horaEntrada: normalizeIsoLocal(formData.mantenimiento.horaEntrada),
            horaSalida: normalizeIsoLocal(formData.mantenimiento.horaSalida),
            tipoMantenimiento: Number(formData.mantenimiento.tipoMantenimiento),
            responsable: formData.mantenimiento.responsable,
            estatus: Number(formData.mantenimiento.estatus)
          };

      const datosJson = {
        ruta: formData.ruta,
        operadorId: formData.operadorId,
        unidadId: formData.unidadId,
        inspeccion: inspeccionPayload,
        evento: eventoPayload
      };

      const multipartPayload = new FormData();
      multipartPayload.append('datos', JSON.stringify(datosJson));

      esChoque &&
        imagenesFiles.length > 0 &&
        imagenesFiles.forEach((file) => {
          multipartPayload.append('imagenes', file);
        });

      onSubmit(multipartPayload);
    })();
  };

  return (
    <form onSubmit={handleSubmit} style={{ background: '#ffffff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
      <div className="panel-header-icon" style={{ margin: '0 0 20px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Book size={24} color="#7c3aed" />
        <div>
          <h3 style={{ color: '#1e293b', margin: 0, fontSize: '20px', fontWeight: '700' }}>
            Registrar Nuevo Evento Operativo
          </h3>
        </div>
      </div>

      {/* SELECTORES PRINCIPALES EN CASCADA: RUTA -> UNIDAD -> OPERADOR */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Ruta / Recorrido *
          </label>
          <select
            value={formData.rutaId}
            onChange={(e) => {
              const selectedId = e.target.value;
              const foundRuta = rutas.find(r => String(r.id ?? r.Id ?? r._id) === String(selectedId));
              setFormData({
                ...formData,
                rutaId: selectedId,
                ruta: foundRuta ? (foundRuta.nombre || foundRuta.nombreRuta || '') : '',
                unidadId: '',
                operadorId: ''
              });
            }}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
            required
          >
            <option value="">-- Seleccione una Ruta --</option>
            {rutas.map((ruta) => {
              const rId = ruta.id ?? ruta.Id ?? ruta._id;
              return (
                <option key={rId} value={rId}>
                  {ruta.nombre || ruta.nombreRuta}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Unidad *
          </label>
          <select
            disabled={!formData.rutaId}
            value={formData.unidadId}
            onChange={(e) => {
              setFormData({
                ...formData,
                unidadId: e.target.value,
                operadorId: ''
              });
            }}
            style={{
              width: '100%',
              padding: '9px 12px',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              fontSize: '14px',
              background: formData.rutaId ? '#fff' : '#f1f5f9'
            }}
            required
          >
            <option value="">
              {!formData.rutaId ? '-- Primero seleccione una ruta --' : '-- Seleccione una Unidad --'}
            </option>
            {unidadesFiltradas.map((un) => {
              const id = un.id ?? un.Id ?? un.unidadId ?? un._id;
              const numero = un.nombreUnidad || un.numeroUnidad || un.placa || 'Unidad General';
              return (
                <option key={id} value={id}>
                  {numero}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Operador *
          </label>
          <select
            disabled={!formData.unidadId}
            value={formData.operadorId}
            onChange={(e) => setFormData({ ...formData, operadorId: e.target.value })}
            style={{
              width: '100%',
              padding: '9px 12px',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              fontSize: '14px',
              background: formData.unidadId ? '#fff' : '#f1f5f9'
            }}
            required
          >
            <option value="">
              {!formData.unidadId ? '-- Primero seleccione una unidad --' : '-- Seleccione un Operador --'}
            </option>
            {operadoresFiltrados.map((op) => {
              const id = op.id ?? op.Id ?? op.operadorId ?? op._id;
              const nombre = op.nombre || op.nombreOperador || 'Sin Nombre';
              const tipo = op.tipoOperador ? ` (${op.tipoOperador})` : '';
              return (
                <option key={id} value={id}>
                  {nombre}{tipo}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Tipo de Evento *
          </label>
          <select
            value={formData.tipoEvento}
            onChange={(e) => {
              const nuevoTipoEvento = Number(e.target.value);
              setFormData({ ...formData, tipoEvento: nuevoTipoEvento });
              nuevoTipoEvento !== 1 && setImagenesFiles([]);
            }}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
          >
            <option value={1}>Incidencia Operativa</option>
            <option value={2}>Mantenimiento</option>
          </select>
        </div>
      </div>

      {/* KILOMETRAJE, UNIDAD LIMPIA Y DOCUMENTACIÓN (SOLO EN INCIDENCIA) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '16px',
        background: '#f8fafc',
        padding: '14px',
        borderRadius: '10px',
        border: '1px solid #e2e8f0',
        marginBottom: '16px'
      }}>
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Kilometraje *
          </label>
          <input
            type="text"
            inputMode="numeric"
            placeholder="Ej. 125400"
            required
            value={
              formData.inspeccion.kilometraje === 0 || formData.inspeccion.kilometraje === ''
                ? ''
                : formData.inspeccion.kilometraje
            }
            onChange={(e) => {
              const soloNumeros = e.target.value.replace(/\D/g, '');
              handleInspeccionFieldChange(
                'kilometraje',
                soloNumeros === '' ? '' : Number(soloNumeros)
              );
            }}
            onBlur={(e) => {
              const limpio = Number(String(e.target.value).replace(/\D/g, '') || 0);
              handleInspeccionFieldChange('kilometraje', limpio);
            }}
            style={{
              width: '100%',
              padding: '9px 12px',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              fontSize: '14px',
              background: '#fff',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '22px' }}>
          <input
            id="unidadLimpiaCheck"
            type="checkbox"
            checked={Boolean(formData.inspeccion.unidadLimpia)}
            onChange={(e) => handleInspeccionFieldChange('unidadLimpia', e.target.checked)}
          />
          <label htmlFor="unidadLimpiaCheck" style={{ fontSize: '13px', fontWeight: '600', color: '#334155', cursor: 'pointer' }}>
            Unidad limpia
          </label>
        </div>

        {Number(formData.tipoEvento) === 1 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', paddingTop: '22px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#334155', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <input
                type="checkbox"
                checked={Boolean(formData.inspeccion.documentacion?.tieneTarjeton)}
                onChange={(e) => handleDocumentacionChange('tieneTarjeton', e.target.checked)}
              />
              Tarjetón
            </label>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#334155', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <input
                type="checkbox"
                checked={Boolean(formData.inspeccion.documentacion?.tienePoliza)}
                onChange={(e) => handleDocumentacionChange('tienePoliza', e.target.checked)}
              />
              Póliza
            </label>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#334155', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <input
                type="checkbox"
                checked={Boolean(formData.inspeccion.documentacion?.tieneLicencia)}
                onChange={(e) => handleDocumentacionChange('tieneLicencia', e.target.checked)}
              />
              Licencia
            </label>
          </div>
        )}
      </div>

      {/* VISTA UNIFICADA DE INSPECCIÓN (NIVELES + LLANTAS) */}
      <div style={{ marginBottom: '24px' }}>
        <InspectionUnitView
          inspeccion={formData.inspeccion}
          onNivelChange={handleNivelChange}
          onLlantaChange={handleLlantaChange}
        />
      </div>

      {/* CAMPOS ESPECÍFICOS DE INCIDENCIA */}
      {Number(formData.tipoEvento) === 1 && (
        <IncidenciaFields
          data={formData.incidencia}
          onChange={(field, val) => handleSubObjectChange('incidencia', field, val)}
          imagenesFiles={imagenesFiles}
          onImagenesChange={setImagenesFiles}
        />
      )}

      {/* CAMPOS ESPECÍFICOS DE MANTENIMIENTO */}
      {Number(formData.tipoEvento) === 2 && (
        <MantenimientoFields
          data={formData.mantenimiento}
          onChange={(field, val) => handleSubObjectChange('mantenimiento', field, val)}
        />
      )}

      {/* BOTÓN DE GUARDADO */}
      {canCreate && (
        <button
          type="submit"
          disabled={loading}
          style={{
            marginTop: '24px',
            width: '100%',
            padding: '12px',
            background: '#7c3aed',
            color: '#fff',
            border: 'none',
            borderRadius: '8px',
            fontWeight: '600',
            fontSize: '15px',
            cursor: loading ? 'wait' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            boxShadow: '0 4px 12px rgba(124, 58, 237, 0.25)'
          }}
        >
          <Save size={18} />
          {loading ? 'Guardando en Servidor...' : 'Guardar Registro en API'}
        </button>
      )}

      {!canCreate && (
        <div style={{ marginTop: '20px', padding: '12px', borderRadius: '8px', background: '#f5f3ff', color: '#5b21b6', fontSize: '13px', fontWeight: '600', textAlign: 'center' }}>
          No tienes permiso para crear nuevos eventos operativos.
        </div>
      )}
    </form>
  );
}