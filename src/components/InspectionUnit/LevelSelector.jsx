import React from 'react';

export default function LevelSelector({ levels, onChange }) {
  const items = [
    { key: 'nivelAceite', label: 'Nivel de Aceite' },
    { key: 'nivelGasolina', label: 'Nivel de Gasolina' },
    { key: 'nivelAnticongelante', label: 'Nivel de Anticongelante' },
  ];

  return (
    <div style={{ 
      display: 'grid', 
      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', 
      gap: '10px',
      width: '100%',
      boxSizing: 'border-box'
    }}>
      {items.map(({ key, label }) => {
        const valorActual = levels[key] !== undefined ? levels[key] : 100.0;

        return (
          <div 
            key={key} 
            style={{ 
              background: '#f5f3ff', 
              padding: '10px 12px', // Altura reducida
              borderRadius: '10px', 
              border: '1px solid #ddd6fe',
              boxSizing: 'border-box',
              minWidth: 0
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#7c3aed' }}>
                  <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                </svg>
                <label style={{ fontSize: '12px', fontWeight: '700', color: '#5b21b6', margin: 0 }}>
                  {label}
                </label>
              </div>
              <span style={{ fontSize: '12px', fontWeight: '800', color: '#7c3aed', background: '#ede9fe', padding: '1px 6px', borderRadius: '4px' }}>
                {valorActual}%
              </span>
            </div>

            {/* Slider compacto con progreso integrado */}
            <div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={valorActual}
                onChange={(e) => onChange(key, parseFloat(e.target.value))}
                style={{
                  width: '100%',
                  accentColor: '#7c3aed',
                  cursor: 'pointer',
                  height: '6px',
                  borderRadius: '3px',
                  background: `linear-gradient(to right, ${valorActual <= 20 ? '#ef4444' : valorActual <= 50 ? '#f59e0b' : '#7c3aed'} ${valorActual}%, #e2e8f0 ${valorActual}%)`
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#64748b', marginTop: '2px' }}>
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}