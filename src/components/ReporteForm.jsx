import React, {useState} from 'react';

export default function ReporteFrom({onsubmit, loading, rutas = [], operadores = [],unidades = [] }) {

  const [formData, setFormData] = useState({
    rutaId: '',
    ruta: '',
    operadorId: '',
    unidadId: '',
    tipoReporte: 'Observación', // O el valor por defecto que use tu API
    reportadoPor: '',
    recibidoPor: 'Operaciones',
    horaSuceso: new Date().toISOString().slice(0, 16),
    descripcion: '',
    estatusReporte: 'Pendiente'
  });

  // 1. Filtrar Unidades por la Ruta seleccionada
  const unidadesFiltradas = unidades.filter(un => {
    if (!formData.rutaId) return true;
    const unRutaId = un.rutaId || un.idRuta || un.ruta?.id;
    return unRutaId ? String(unRutaId) === String(formData.rutaId) : true;
  });

  // 2. Filtrar Operadores por la Unidad seleccionada
  const operadoresFiltrados = operadores.filter(op => {
    if (!formData.unidadId) return false;
    const unidadesAsignadas = op.unidadesIds || op.unidadIds || [];
    return unidadesAsignadas.some(id => String(id) === String(formData.unidadId));
  });

  const handleSubmit = (e) => {
    e.preventDefault();

    // Estructura del payload limpio y exclusivo para reportes
    const payload = {
      ruta: formData.ruta,
      operadorId: formData.operadorId,
      unidadId: formData.unidadId,
      tipoReporte: formData.tipoReporte,
      reportadoPor: formData.reportadoPor,
      recibidoPor: formData.recibidoPor,
      horaSuceso: formData.horaSuceso ? `${formData.horaSuceso}:00` : new Date().toISOString().slice(0, 19),
      descripcion: formData.descripcion,
      estatusReporte: formData.estatusReporte
    };

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} style={{ background: '#ffffff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
      <h3 style={{ color: '#0f766e', margin: '0 0 20px 0', fontSize: '20px', fontWeight: '700' }}>
        📋 Registrar Nuevo Reporte de Conductor
      </h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '20px' }}>
        
        {/* DESPLEGABLE DE RUTAS */}
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Ruta / Recorrido *
          </label>
          <select
            value={formData.rutaId}
            onChange={(e) => {
              const selectedId = e.target.value;
              const foundRuta = rutas.find(r => r.id === selectedId);
              setFormData({
                ...formData,
                rutaId: selectedId,
                ruta: foundRuta ? foundRuta.nombre : '',
                unidadId: '',
                operadorId: ''
              });
            }}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
            required
          >
            <option value="">-- Seleccione una Ruta --</option>
            {rutas.map((ruta) => (
              <option key={ruta.id} value={ruta.id}>
                {ruta.nombre}
              </option>
            ))}
          </select>
        </div>

        {/* DESPLEGABLE DE UNIDAD */}
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Unidad *
          </label>
          <select
            value={formData.unidadId}
            onChange={(e) => {
              setFormData({
                ...formData,
                unidadId: e.target.value,
                operadorId: ''
              });
            }}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
            required
          >
            <option value="">-- Seleccione una Unidad --</option>
            {unidadesFiltradas.map((un) => {
              const id = un.id || un.unidadId;
              const numero = un.numeroUnidad || un.nombreUnidad || un.placa || 'Unidad General';
              return (
                <option key={id} value={id}>
                  {numero}
                </option>
              );
            })}
          </select>
        </div>

        {/* DESPLEGABLE DE OPERADOR */}
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Operador *
          </label>
          <select
            value={formData.operadorId}
            onChange={(e) => setFormData({ ...formData, operadorId: e.target.value })}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
            required
          >
            <option value="">{!formData.unidadId ? '-- Primero seleccione una unidad --' : '-- Seleccione un Operador --'}</option>
            {operadoresFiltrados.map((op) => {
              const id = op.id || op.operadorId;
              const nombre = op.nombre || op.nombreOperador || 'Sin Nombre';
              return (
                <option key={id} value={id}>
                  {nombre}
                </option>
              );
            })}
          </select>
        </div>

        {/* TIPO DE REPORTE */}
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Tipo de Reporte *
          </label>
          <select
            value={formData.tipoReporte}
            onChange={(e) => setFormData({ ...formData, tipoReporte: e.target.value })}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
          >
            <option value="Observación">Observación</option>
            <option value="Falla Mecánica">Falla Mecánica</option>
            <option value="Retraso">Retraso</option>
            <option value="Incidente Vial">Incidente Vial</option>
          </select>
        </div>

        {/* REPORTADO POR */}
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Reportado Por *
          </label>
          <input
            type="text"
            placeholder="Nombre de quien reporta"
            value={formData.reportadoPor}
            onChange={(e) => setFormData({ ...formData, reportadoPor: e.target.value })}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
            required
          />
        </div>

        {/* HORA DEL SUCESO */}
        <div>
          <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
            Hora del Suceso *
          </label>
          <input
            type="datetime-local"
            value={formData.horaSuceso}
            onChange={(e) => setFormData({ ...formData, horaSuceso: e.target.value })}
            style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
            required
          />
        </div>
      </div>

      {/* DESCRIPCIÓN */}
      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: '#334155', marginBottom: '6px' }}>
          Descripción Detallada del Reporte *
        </label>
        <textarea
          rows="3"
          placeholder="Escriba los detalles del reporte..."
          value={formData.descripcion}
          onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
          style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff' }}
          required
        />
      </div>

      <button 
        type="submit" 
        disabled={loading} 
        style={{ 
          width: '100%', 
          padding: '12px', 
          background: '#0f766e', 
          color: '#fff', 
          border: 'none', 
          borderRadius: '8px', 
          fontWeight: '600', 
          fontSize: '15px', 
          cursor: loading ? 'wait' : 'pointer',
          boxShadow: '0 4px 12px rgba(15, 118, 110, 0.25)' 
        }}
      >
        {loading ? 'Guardando Reporte...' : '💾 Registrar Reporte en API'}
      </button>
    </form>
  );
}