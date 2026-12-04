import React from 'react';
import LevelSelector from './LevelSelector';
import TireSelector from './TireSelector';

export default function InspectionUnitView({ inspeccion, onNivelChange, onLlantaChange }) {
  return (
    <div style={{
      background: '#faf5ff',
      border: '1px solid #ddd6fe',
      borderRadius: '12px',
      padding: '16px',
      width: '100%',
      boxSizing: 'border-box'
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '12px', 
            fontWeight: '700', 
            color: '#5b21b6', 
            marginBottom: '8px', 
            textTransform: 'uppercase', 
            letterSpacing: '0.03em' 
          }}>
            1. Niveles de Líquidos (0% - 100%)
          </label>
          <LevelSelector 
            levels={inspeccion.niveles} 
            onChange={onNivelChange} 
          />
        </div>

        <div>
          <label style={{ 
            display: 'block', 
            fontSize: '12px', 
            fontWeight: '700', 
            color: '#5b21b6', 
            marginBottom: '8px', 
            textTransform: 'uppercase', 
            letterSpacing: '0.03em' 
          }}>
            2. Estado de Llantas (30% - 100%)
          </label>
          <TireSelector 
            tires={inspeccion.llantas} 
            onChange={onLlantaChange} 
          />
        </div>
      </div>
    </div>
  );
}