import React from 'react';

// Valores exactos esperados por el backend en evento.tipoIncidencia
const INCIDENCIA_OPTIONS = [
  { value: 1, label: 'Choque' },
  { value: 2, label: 'Talacha' },
  { value: 3, label: 'Verificación' },
  { value: 4, label: 'Curso' },
  { value: 5, label: 'Bloqueo GPS' },
  { value: 6, label: 'Alta / Reingreso' },
  { value: 7, label: 'Baja Operador' },
  { value: 8, label: 'Servicios Públicos' },
  { value: 9, label: 'Antidoping' },
  { value: 10, label: 'Otro' }
];

export default function IncidenciaFields({ data, onChange, imagenesFiles = [], onImagenesChange }) {
  const tipoIncidenciaNum = data.tipoIncidencia ? Number(data.tipoIncidencia) : '';
  const esChoque = tipoIncidenciaNum === 1;
  const esOtro = tipoIncidenciaNum === 10;

  const detallesData = data.detalles || {
    tipoDetalle: 1,
    responsabilidad: 1,
    metodoSolucion: 2,
    estatus: 1
  };

  const handleTipoChange = (valorRaw) => {
    const nuevoTipo = valorRaw === '' ? '' : Number(valorRaw);
    onChange('tipoIncidencia', nuevoTipo);

    if (nuevoTipo === 1) {
      onChange('detalles', {
        tipoDetalle: 1,
        responsabilidad: 1,
        metodoSolucion: 2,
        estatus: 1
      });
    } else {
      onChange('detalles', null);
      if (onImagenesChange) onImagenesChange([]);
    }

    if (nuevoTipo !== 10) {
      onChange('motivoOtro', '');
    }
  };

  const handleDetalleChange = (field, value) => {
    onChange('detalles', {
      ...detallesData,
      tipoDetalle: 1,
      [field]: Number(value)
    });
  };

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0 && onImagenesChange) {
      onImagenesChange([...imagenesFiles, ...selectedFiles]);
    }
    e.target.value = '';
  };

  const handleRemoveFile = (indexToRemove) => {
    if (onImagenesChange) {
      onImagenesChange(imagenesFiles.filter((_, idx) => idx !== indexToRemove));
    }
  };

  return (
    <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginTop: '16px' }}>
      <h4 style={{ color: '#5b21b6', fontSize: '15px', fontWeight: '700', marginBottom: '14px', marginTop: 0 }}>
        Detalles de Incidencia Operativa
      </h4>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        {/* CATÁLOGO DE INCIDENCIAS (1..10) */}
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Tipo de Incidencia *
          </label>
          <select
            value={tipoIncidenciaNum}
            onChange={(e) => handleTipoChange(e.target.value)}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
            required
          >
            <option value="">-- Seleccione una opción --</option>
            {INCIDENCIA_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* REFERENCIA VISUAL CUANDO ES "OTRO" (10) */}
        {esOtro && (
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
              Especificación de "Otro" (incluir en descripción)
            </label>
            <input
              type="text"
              placeholder="Ej. falla de unidad no catalogada..."
              value={data.motivoOtro || ''}
              onChange={(e) => onChange('motivoOtro', e.target.value)}
              style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
            />
          </div>
        )}

       <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Vueltas Perdidas
          </label>
          <input
            type="text"
            inputMode="numeric"
            placeholder="0"
            value={
              data.vueltasPerdidas === 0 ||
              data.vueltasPerdidas === '' ||
              data.vueltasPerdidas === null ||
              data.vueltasPerdidas === undefined
                ? ''
                : data.vueltasPerdidas
            }
            onChange={(e) => {
              const soloNumeros = e.target.value.replace(/\D/g, '');
              onChange('vueltasPerdidas', soloNumeros === '' ? '' : Number(soloNumeros));
            }}
            onBlur={(e) => {
              const limpio = Number(String(e.target.value).replace(/\D/g, '') || 0);
              onChange('vueltasPerdidas', limpio);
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
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Hora de Entrada *
          </label>
          <input
            type="datetime-local"
            required
            value={data.horaEntrada || ''}
            onChange={(e) => onChange('horaEntrada', e.target.value)}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Hora de Salida (Opcional)
          </label>
          <input
            type="datetime-local"
            value={data.horaSalida || ''}
            onChange={(e) => onChange('horaSalida', e.target.value)}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
          />
        </div>
      </div>

      {/* SECCIÓN EXCLUSIVA PARA CHOQUE (tipoIncidencia === 1 -> detalles con tipoDetalle: 1) */}
      {esChoque && (
        <div style={{ marginTop: '20px', padding: '16px', background: '#faf5ff', borderRadius: '10px', border: '1px solid #ddd6fe' }}>
          <h5 style={{ color: '#5b21b6', fontSize: '14px', fontWeight: '700', margin: '0 0 12px 0' }}>
            Detalles del Choque (ChoqueDetalle)
          </h5>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                Responsabilidad *
              </label>
              <select
                value={detallesData.responsabilidad}
                onChange={(e) => handleDetalleChange('responsabilidad', e.target.value)}
                style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
              >
                <option value={1}>Nosotros</option>
                <option value={2}>Tercero</option>
                <option value={3}>Compartida</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                Método de Solución *
              </label>
              <select
                value={detallesData.metodoSolucion}
                onChange={(e) => handleDetalleChange('metodoSolucion', e.target.value)}
                style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
              >
                <option value={1}>Forma directa</option>
                <option value={2}>Póliza de seguro</option>
                <option value={3}>Pago en efectivo</option>
                <option value={4}>Pase a taller</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
                Estatus del Choque *
              </label>
              <select
                value={detallesData.estatus}
                onChange={(e) => handleDetalleChange('estatus', e.target.value)}
                style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
              >
                <option value={1}>Pendiente</option>
                <option value={2}>En proceso</option>
                <option value={3}>Finalizado</option>
              </select>
            </div>
          </div>

          {/* CARGA DE FOTOGRAFÍAS (MULTIPART: imagenes) */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
              Fotografías del Choque (campo multipart: imagenes)
            </label>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileChange}
              style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
            />
            {imagenesFiles.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
                {imagenesFiles.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    style={{
                      background: '#ede9fe',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: '#5b21b6',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      border: '1px solid #ddd6fe'
                    }}
                  >
                    <span>{file.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(index)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#7c3aed',
                        fontWeight: '700',
                        cursor: 'pointer',
                        padding: '0 2px'
                      }}
                    >
                      x
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* DESCRIPCIÓN COMÚN A TODAS LAS INCIDENCIAS */}
      <div style={{ marginTop: '16px' }}>
        <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
          Descripción *
        </label>
        <textarea
          required
          rows={3}
          placeholder="Describa a detalle lo sucedido en la incidencia..."
          value={data.descripcion || ''}
          onChange={(e) => onChange('descripcion', e.target.value)}
          style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff', resize: 'vertical' }}
        />
      </div>
    </div>
  );
}