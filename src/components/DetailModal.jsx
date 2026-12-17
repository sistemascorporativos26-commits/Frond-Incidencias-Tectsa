import React, { useMemo, useState, useEffect } from 'react';
import { apiService } from '../services/apiService';

const EVENT_LABELS = {
  1: { label: 'Incidencia Operativa', color: '#7c3aed' },
  2: { label: 'Mantenimiento', color: '#5b21b6' },
};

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

const TIPO_MANTENIMIENTO_LABELS = {
  1: 'Agencia',
  2: 'Carrocería',
  3: 'Eléctrico',
  4: 'Muelles',
  5: 'Hojalatero',
  6: 'Llantas',
  7: 'Mecánico',
};

const ESTATUS_MANTENIMIENTO_LABELS = {
  1: 'Pendiente',
  2: 'En Proceso',
  3: 'Finalizado',
};

const RESPONSABILIDAD_LABELS = {
  0: 'Por determinar',
  1: 'Nosotros',
  2: 'Tercero',
  3: 'Compartida',
};

const METODO_SOLUCION_LABELS = {
  0: 'Pendiente',
  1: 'Forma directa',
  2: 'Póliza de seguro',
  3: 'Pago efectivo',
  4: 'Pase a taller',
};

const ESTATUS_CHOQUE_LABELS = {
  1: 'Pendiente',
  2: 'En proceso',
  3: 'Finalizado',
};

const getRecordId = (record) => record?.id || record?.Id || record?._id;

const parseFechaHoraLiteral = (valor) => {
  if (!valor) return null;
  const limpio = String(valor).trim().replace(/(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/i, '');
  const fecha = new Date(limpio);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
};

const formatFechaHoraDetalle = (valor, fallback = 'N/A') => {
  if (!valor) return fallback;
  const fecha = parseFechaHoraLiteral(valor);
  return fecha ? fecha.toLocaleString() : String(valor);
};

export default function DetailModal({ record, onClose, operadores = [], unidades = [], rutas = [] }) {
  const [imageUrls, setImageUrls] = useState([]);
  const [loadingImages, setLoadingImages] = useState(false);

  const opEncontrado = useMemo(() => {
    if (!record) return null;
    const targetId = String(record.operadorId || record.OperadorId || '').trim();
    return operadores.find(o => String(o.id || o.Id || o.operadorId || o.OperadorId || o._id || '').trim() === targetId) || null;
  }, [operadores, record]);

  const unidadEncontrada = useMemo(() => {
    if (!record) return null;
    const targetId = String(record.unidadId || record.UnidadId || '').trim();
    return unidades.find(u => String(u.id || u.Id || u.unidadId || u.UnidadId || u._id || '').trim() === targetId) || null;
  }, [unidades, record]);

  const nombreRuta = useMemo(() => {
    if (!record) return '';
    const rId = record.rutaId || record.RutaId;
    if (rId) {
      const ru = rutas.find(r => String(r.id || r.Id || r.rutaId || r.RutaId || r._id || '').trim() === String(rId).trim());
      if (ru) return ru.nombre || ru.Nombre || ru.nombreRuta || record.ruta || rId;
    }
    return record.ruta || 'Ruta General';
  }, [rutas, record]);

  const evento = useMemo(() => {
    if (!record) return null;
    if (record.evento) return record.evento;
    const tipoNum = Number(record.tipoEvento);
    if (tipoNum === 1 || record.incidencia) {
      return { ...(record.incidencia || {}), tipoEvento: 1 };
    }
    if (tipoNum === 2 || record.mantenimiento) {
      return { ...(record.mantenimiento || {}), tipoEvento: 2 };
    }
    return null;
  }, [record]);

  const tipoEventoNum = Number(evento?.tipoEvento ?? record?.tipoEvento);
  const esIncidencia = tipoEventoNum === 1 || Boolean(record?.incidencia && !evento);
  const esMantenimiento = tipoEventoNum === 2 || Boolean(record?.mantenimiento && !evento);

  const detallesChoque = useMemo(() => {
    if (!evento) return null;
    if (evento.detalles) return evento.detalles;
    if (evento.choque) return evento.choque;
    if (record?.incidencia?.choque) return record.incidencia.choque;
    return null;
  }, [evento, record]);

  const imagenesFuente = useMemo(() => {
    const fuente = detallesChoque || record?.incidencia?.choque;
    if (!fuente) return [];
    if (Array.isArray(fuente.imagenesUrls) && fuente.imagenesUrls.length > 0) {
      return fuente.imagenesUrls;
    }
    if (Array.isArray(fuente.imagenesIds) && fuente.imagenesIds.length > 0) {
      return fuente.imagenesIds;
    }
    return [];
  }, [detallesChoque, record]);

  useEffect(() => {
    let active = true;
    const createdObjectUrls = [];

    const fetchImageFn =
      typeof apiService.obtenerImagenChoque === 'function'
        ? apiService.obtenerImagenChoque
        : (typeof apiService.obtenerImagen === 'function' ? apiService.obtenerImagen : null);

    const cargarImagenes = async () => {
      if (!imagenesFuente.length || !fetchImageFn) {
        setImageUrls([]);
        return;
      }

      setLoadingImages(true);
      try {
        const resultados = await Promise.all(
          imagenesFuente.map(async (item) => {
            try {
              const src = await fetchImageFn(item);
              if (typeof src === 'string' && src.startsWith('blob:')) {
                createdObjectUrls.push(src);
              }
              return src || null;
            } catch (err) {
              console.error('Error al obtener imagen de choque:', err);
              return null;
            }
          })
        );

        if (active) {
          setImageUrls(resultados.filter(Boolean));
        }
      } finally {
        if (active) {
          setLoadingImages(false);
        }
      }
    };

    cargarImagenes();

    return () => {
      active = false;
      createdObjectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imagenesFuente]);

  if (!record) return null;

  const recId = getRecordId(record);
  const opId = record.operadorId || record.OperadorId;
  const unId = record.unidadId || record.UnidadId;

  const nombreOperador = opEncontrado
    ? (opEncontrado.nombre || opEncontrado.Nombre || opEncontrado.nombreOperador)
    : opId;

  const nombreUnidad = unidadEncontrada
    ? (unidadEncontrada.nombreUnidad || unidadEncontrada.NombreUnidad || unidadEncontrada.numeroUnidad || unidadEncontrada.placa)
    : unId;

  const eventInfo = EVENT_LABELS[tipoEventoNum] || { label: 'Evento Operativo', color: '#5b21b6' };
  const inspeccion = record.inspeccion || null;
  const niveles = inspeccion?.niveles || record.niveles || null;
  const llantas = inspeccion?.llantas || record.llantas || null;
  const documentacion = inspeccion?.documentacion || null;

  const tipoIncidenciaNum = Number(evento?.tipoIncidencia);
  const esChoque = esIncidencia && (tipoIncidenciaNum === 1 || Boolean(detallesChoque));
  const incidenciaLabel =
    INCIDENCIA_LABELS[tipoIncidenciaNum] ||
    evento?.nombreIncidencia ||
    'Incidencia Operativa';

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
        padding: '16px',
        backdropFilter: 'blur(4px)'
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '720px',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 20px 25px -5px rgba(0,0,0,0.12)',
          padding: '24px',
          border: '1px solid #e2e8f0'
        }}
      >
        {/* Cabecera */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
          <div>
            <h3 style={{ margin: 0, color: '#1e293b', fontSize: '18px', fontWeight: '700' }}>Detalle Completo del Registro</h3>
            <span style={{ fontSize: '12px', color: '#64748b' }}>ID: {recId} | Ruta: <strong>{nombreRuta}</strong></span>
          </div>
          <button
            onClick={onClose}
            style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', color: '#475569', fontSize: '14px', cursor: 'pointer', fontWeight: '700' }}
          >
            x
          </button>
        </div>

        {/* 1. INFORMACIÓN DEL OPERADOR */}
        <div style={{ marginBottom: '16px' }}>
          <h4 style={{ color: '#5b21b6', fontSize: '12px', textTransform: 'uppercase', marginBottom: '8px', fontWeight: '700', letterSpacing: '0.5px' }}>
1. Información del Operador
          </h4>
          <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '13px', display: 'grid', gap: '8px' }}>
            <div><strong>Nombre:</strong> {nombreOperador}</div>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <span>Licencia Vigente: <strong style={{ color: opEncontrado?.cuentaConLicencia ? '#5b21b6' : '#64748b' }}>{opEncontrado?.cuentaConLicencia ? 'Sí' : 'No'}</strong></span>
              {opEncontrado?.vencimientoLicencia && <span>Vencimiento: <strong>{new Date(opEncontrado.vencimientoLicencia).toLocaleDateString()}</strong></span>}
              <span>Tarjetón: <strong style={{ color: opEncontrado?.cuentaConTarjeton ? '#5b21b6' : '#64748b' }}>{opEncontrado?.cuentaConTarjeton ? 'Sí' : 'No'}</strong></span>
            </div>
          </div>
        </div>

        {/* 2. INFORMACIÓN DE LA UNIDAD */}
        <div style={{ marginBottom: '16px' }}>
          <h4 style={{ color: '#5b21b6', fontSize: '12px', textTransform: 'uppercase', marginBottom: '8px', fontWeight: '700', letterSpacing: '0.5px' }}>
2. Información de la Unidad
          </h4>
          <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '13px', display: 'grid', gap: '8px' }}>
            <div><strong>Unidad:</strong> {nombreUnidad}</div>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <span>Verificación: <strong style={{ color: unidadEncontrada?.cuentaConVerificacion ? '#5b21b6' : '#64748b' }}>{unidadEncontrada?.cuentaConVerificacion ? 'Sí' : 'No'}</strong></span>
              <span>Tarjeta Circulación: <strong style={{ color: unidadEncontrada?.cuentaConTarjetaCirculacion ? '#5b21b6' : '#64748b' }}>{unidadEncontrada?.cuentaConTarjetaCirculacion ? 'Sí' : 'No'}</strong></span>
              <span>Póliza Seguro: <strong style={{ color: unidadEncontrada?.cuentaConPolizaSeguro ? '#5b21b6' : '#64748b' }}>{unidadEncontrada?.cuentaConPolizaSeguro ? 'Sí' : 'No'}</strong></span>
              {unidadEncontrada?.vencimientoPolizaSeguro && <span>Vencimiento Seguro: <strong>{new Date(unidadEncontrada.vencimientoPolizaSeguro).toLocaleDateString()}</strong></span>}
            </div>
          </div>
        </div>

        {/* 3. INSPECCIÓN: GENERAL, NIVELES Y LLANTAS */}
        {(inspeccion || niveles || llantas) && (
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ color: '#5b21b6', fontSize: '12px', textTransform: 'uppercase', marginBottom: '8px', fontWeight: '700', letterSpacing: '0.5px' }}>
3. Inspección de la Unidad
            </h4>
            <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '13px', display: 'grid', gap: '12px' }}>
              {inspeccion && (
                <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', borderBottom: (niveles || llantas) ? '1px solid #e2e8f0' : 'none', paddingBottom: (niveles || llantas) ? '10px' : 0 }}>
                  {inspeccion.kilometraje !== undefined && inspeccion.kilometraje !== null && (
                    <span>Kilometraje: <strong>{Number(inspeccion.kilometraje).toLocaleString()} km</strong></span>
                  )}
                  {inspeccion.unidadLimpia !== undefined && inspeccion.unidadLimpia !== null && (
                    <span>Unidad Limpia: <strong>{inspeccion.unidadLimpia ? 'Sí' : 'No'}</strong></span>
                  )}
                  {documentacion && (
                    <span>
                      Documentación:{' '}
                      <strong>
                        {[
                          documentacion.tieneTarjeton ? 'Tarjetón' : null,
                          documentacion.tienePoliza ? 'Póliza' : null,
                          documentacion.tieneLicencia ? 'Licencia' : null,
                        ].filter(Boolean).join(', ') || 'Sin documentos marcados'}
                      </strong>
                    </span>
                  )}
                  {esMantenimiento && documentacion === null && (
                    <span style={{ color: '#64748b' }}>Documentación: <strong>No aplica (Mantenimiento)</strong></span>
                  )}
                </div>
              )}

              {niveles && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', textAlign: 'center' }}>
                  <div><div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>ACEITE</div><strong>{niveles.nivelAceite}%</strong></div>
                  <div><div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>GASOLINA</div><strong>{niveles.nivelGasolina}%</strong></div>
                  <div><div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>ANTICONGELANTE</div><strong>{niveles.nivelAnticongelante}%</strong></div>
                </div>
              )}

              {llantas && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px', borderTop: niveles ? '1px solid #e2e8f0' : 'none', paddingTop: niveles ? '10px' : 0, textAlign: 'center' }}>
                  <div><div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>DEL. IZQ</div><strong>{llantas.delanteraIzquierda}%</strong></div>
                  <div><div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>DEL. DER</div><strong>{llantas.delanteraDerecha}%</strong></div>
                  <div><div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>TRAS. IZQ</div><strong>{llantas.traseraIzquierda}%</strong></div>
                  <div><div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>TRAS. DER</div><strong>{llantas.traseraDerecha}%</strong></div>
                  <div>
                    <div style={{ color: '#64748b', fontSize: '11px', fontWeight: '600' }}>REFACCIÓN</div>
                    <strong>{llantas.refaccion === null || llantas.refaccion === undefined ? 'N/A' : `${llantas.refaccion}%`}</strong>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. DATOS DEL EVENTO */}
        <div style={{ marginBottom: '20px' }}>
          <h4 style={{ color: '#5b21b6', fontSize: '12px', textTransform: 'uppercase', marginBottom: '8px', fontWeight: '700', letterSpacing: '0.5px' }}>
4. Datos del Evento
          </h4>
          <div style={{ background: '#ffffff', padding: '16px', borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '13px' }}>

            <div style={{ marginBottom: '10px' }}>
              <strong>Tipo de Evento:</strong> <span style={{ color: eventInfo.color, fontWeight: '700' }}>{eventInfo.label}</span>
            </div>

            {esIncidencia && evento && (
              <div style={{ display: 'grid', gap: '6px' }}>
                <div><strong>Incidencia:</strong> {incidenciaLabel}</div>
                <div><strong>Vueltas Perdidas:</strong> {evento.vueltasPerdidas ?? 0}</div>
                <div><strong>Hora de Entrada:</strong> {formatFechaHoraDetalle(evento.horaEntrada)}</div>
                <div>
                  <strong>Hora de Salida:</strong>{' '}
                  <span style={{ color: evento.horaSalida ? '#5b21b6' : '#7c3aed', fontWeight: '600' }}>
                    {evento.horaSalida ? formatFechaHoraDetalle(evento.horaSalida) : 'En curso (Sin cerrar)'}
                  </span>
                </div>
                <div><strong>Descripción:</strong> {evento.descripcion || 'Sin descripción'}</div>

                {esChoque && detallesChoque && (
                  <div style={{ marginTop: '10px', padding: '14px', background: '#faf5ff', borderRadius: '10px', border: '1px solid #ddd6fe', display: 'grid', gap: '8px' }}>
                    <strong style={{ color: '#5b21b6' }}>Detalle de Choque</strong>
                    <div><strong>Responsabilidad:</strong> {RESPONSABILIDAD_LABELS[detallesChoque.responsabilidad] ?? detallesChoque.responsabilidad}</div>
                    <div><strong>Método de Solución:</strong> {METODO_SOLUCION_LABELS[detallesChoque.metodoSolucion] ?? detallesChoque.metodoSolucion}</div>
                    <div><strong>Estatus:</strong> {ESTATUS_CHOQUE_LABELS[detallesChoque.estatus] ?? detallesChoque.estatus}</div>

                    {loadingImages && (
                      <div style={{ fontSize: '12px', color: '#7c3aed' }}>Cargando fotografías...</div>
                    )}

                    {imageUrls.length > 0 && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px', marginTop: '4px' }}>
                        {imageUrls.map((src, idx) => (
                          <img
                            key={`${src}-${idx}`}
                            src={src}
                            alt={`Evidencia choque ${idx + 1}`}
                            style={{
                              width: '100%',
                              height: '130px',
                              objectFit: 'cover',
                              borderRadius: '8px',
                              border: '1px solid #ddd6fe',
                              display: 'block'
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {esMantenimiento && evento && (
              <div style={{ display: 'grid', gap: '6px' }}>
                <div><strong>Tipo Mantenimiento:</strong> {TIPO_MANTENIMIENTO_LABELS[Number(evento.tipoMantenimiento)] || evento.tipoMantenimiento}</div>
                <div><strong>Responsable:</strong> {evento.responsable || 'N/A'}</div>
                <div><strong>Estatus:</strong> {ESTATUS_MANTENIMIENTO_LABELS[Number(evento.estatus)] || evento.estatus || 'N/A'}</div>
                <div><strong>Vueltas Perdidas:</strong> {evento.vueltasPerdidas ?? 0}</div>
                <div><strong>Hora de Inicio:</strong> {formatFechaHoraDetalle(evento.horaEntrada)}</div>
                <div>
                  <strong>Hora de Fin:</strong>{' '}
                  <span style={{ color: evento.horaSalida ? '#5b21b6' : '#7c3aed', fontWeight: '600' }}>
                    {evento.horaSalida ? formatFechaHoraDetalle(evento.horaSalida) : 'En curso'}
                  </span>
                </div>
                <div><strong>Detalles:</strong> {evento.descripcion || 'Sin descripción'}</div>
              </div>
            )}

          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <button
            onClick={onClose}
            style={{ padding: '8px 20px', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '13px' }}
          >
            Cerrar Ventana
          </button>
        </div>

      </div>
    </div>
  );
}