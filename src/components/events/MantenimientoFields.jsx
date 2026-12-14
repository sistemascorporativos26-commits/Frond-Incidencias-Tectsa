import React from 'react';

// Valores exactos esperados por el backend en evento.tipoMantenimiento
const TIPOS_MANTENIMIENTO = [
  { value: 1, label: 'Agencia' },
  { value: 2, label: 'Carrocería' },
  { value: 3, label: 'Eléctrico' },
  { value: 4, label: 'Muelles' },
  { value: 5, label: 'Hojalatero' },
  { value: 6, label: 'Llantas' },
  { value: 7, label: 'Mecánico' },
];

export default function MantenimientoFields({ data, onChange }) {
  return (
    <div style={{ background: '#f8fafc', padding: '16px', borderRadius: '12px', border: '1px solid #e2e8f0', marginTop: '16px' }}>
      <h4 style={{ color: '#5b21b6', fontSize: '15px', fontWeight: '700', marginBottom: '14px', marginTop: 0 }}>
        Detalles del Mantenimiento
      </h4>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Tipo de Mantenimiento *
          </label>
          <select
            value={data.tipoMantenimiento || ''}
            onChange={(e) => onChange('tipoMantenimiento', e.target.value === '' ? '' : Number(e.target.value))}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
            required
          >
            <option value="">-- Seleccione una opción --</option>
            {TIPOS_MANTENIMIENTO.map((tipo) => (
              <option key={tipo.value} value={tipo.value}>
                {tipo.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Responsable *
          </label>
          <input
            type="text"
            required
            placeholder="Nombre del técnico o taller"
            value={data.responsable || ''}
            onChange={(e) => onChange('responsable', e.target.value)}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Estatus del Mantenimiento *
          </label>
          <select
            value={data.estatus ?? 1}
            onChange={(e) => onChange('estatus', Number(e.target.value))}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
          >
            <option value={1}>Pendiente</option>
            <option value={2}>En Proceso</option>
            <option value={3}>Finalizado</option>
          </select>
        </div>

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
            Hora Entrada *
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
            Hora Salida (Opcional)
          </label>
          <input
            type="datetime-local"
            value={data.horaSalida || ''}
            onChange={(e) => onChange('horaSalida', e.target.value)}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
          />
        </div>
      </div>

      <div style={{ marginTop: '16px' }}>
        <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
          Descripción *
        </label>
        <textarea
          required
          rows={3}
          placeholder="Descripción técnica del trabajo..."
          value={data.descripcion || ''}
          onChange={(e) => onChange('descripcion', e.target.value)}
          style={{ width: '100%', padding: '10px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff', resize: 'vertical' }}
        />
      </div>
    </div>
  );
}