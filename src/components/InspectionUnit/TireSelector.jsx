import React from 'react';

export default function TireSelector({ tires = {}, onChange }) {
  const items = [
    { key: 'delanteraIzquierda', label: 'Delantera Izquierda', allowNull: false },
    { key: 'delanteraDerecha', label: 'Delantera Derecha', allowNull: false },
    { key: 'traseraIzquierda', label: 'Trasera Izquierda', allowNull: false },
    { key: 'traseraDerecha', label: 'Trasera Derecha', allowNull: false },
    { key: 'refaccion', label: 'Refacción', allowNull: true },
  ];

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
      gap: '10px',
      width: '100%',
      boxSizing: 'border-box'
    }}>
      {items.map(({ key, label, allowNull }) => {
        const rawValue = tires[key];
        const isNull = allowNull && (rawValue === null || rawValue === undefined);
        const valorActual = isNull ? 100 : Number(rawValue ?? 100);
        const porcentajeVisual = ((valorActual - 30) / (100 - 30)) * 100;

        return (
          <div
            key={key}
            style={{
              background: '#f5f3ff',
              padding: '10px 12px',
              borderRadius: '10px',
              border: '1px solid #ddd6fe',
              boxSizing: 'border-box',
              minWidth: 0
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#7c3aed' }}>
                  <circle cx="12" cy="12" r="10" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <label style={{ fontSize: '12px', fontWeight: '700', color: '#5b21b6', margin: 0 }}>
                  {label}
                </label>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {allowNull && (
                  <button
                    type="button"
                    onClick={() => onChange(key, isNull ? 100 : null)}
                    style={{
                      fontSize: '10px',
                      fontWeight: '700',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      border: '1px solid #c4b5fd',
                      background: isNull ? '#7c3aed' : '#fff',
                      color: isNull ? '#fff' : '#5b21b6',
                      cursor: 'pointer'
                    }}
                  >
                    {isNull ? 'Sin refacción' : 'Marcar S/R'}
                  </button>
                )}
                <span style={{ fontSize: '12px', fontWeight: '800', color: '#7c3aed', background: '#ede9fe', padding: '1px 6px', borderRadius: '4px' }}>
                  {isNull ? 'N/A ' : `${valorActual}%`}
                </span>
              </div>
            </div>

            {!isNull && (
              <div>
                <input
                  type="range"
                  min="30"
                  max="100"
                  step="5"
                  value={valorActual}
                  onChange={(e) => onChange(key, Number(e.target.value))}
                  style={{
                    width: '100%',
                    accentColor: '#7c3aed',
                    cursor: 'pointer',
                    height: '6px',
                    borderRadius: '3px',
                    background: `linear-gradient(to right, ${valorActual <= 40 ? '#ef4444' : valorActual <= 60 ? '#f59e0b' : '#7c3aed'} ${porcentajeVisual}%, #e2e8f0 ${porcentajeVisual}%)`
                  }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#64748b', marginTop: '2px' }}>
                  <span>30%</span>
                  <span>65%</span>
                  <span>100%</span>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}