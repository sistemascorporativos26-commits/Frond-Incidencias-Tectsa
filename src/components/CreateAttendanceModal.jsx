import React, { useState, useEffect } from 'react';
import { UserCheck, X, Search, Check } from 'lucide-react';
import { apiService } from '../services/apiService';

const TIPOS_AUSENCIA = ['Descanso', 'Vacaciones', 'Permiso', 'Justificado', 'No reportado'];
const MOTIVOS_JUSTIFICADO = ['Salud', 'Tesorería', 'Personal', 'Otro'];

export default function CreateAttendanceModal({ isOpen, onClose, onSuccess }) {
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Tipo de operación global en el modal: true = Asistencia Manual, false = Inasistencia/Ausente
  const [registroAsistencia, setRegistroAsistencia] = useState(false);

  // Búsqueda de operador por nombre en tiempo real
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState(null);

  // Estados de inasistencia / permiso
  const [tipoAusencia, setTipoAusencia] = useState('Descanso');
  const [descansoFecha, setDescansoFecha] = useState('');
  const [vacacionesInicio, setVacacionesInicio] = useState('');
  const [vacacionesFin, setVacacionesFin] = useState('');
  
  // Nuevos estados para Permiso
  const [permisoFecha, setPermisoFecha] = useState('');
  const [permisoHoraInicio, setPermisoHoraInicio] = useState('');
  const [permisoHoraFin, setPermisoHoraFin] = useState('');

  const [motivoJustificado, setMotivoJustificado] = useState('Salud');
  const [motivoOtroTexto, setMotivoOtroTexto] = useState('');

  // Estados para Asistencia Manual (Fecha y Hora específica)
  const [manualFecha, setManualFecha] = useState(new Date().toISOString().split('T')[0]);
  const [manualHora, setManualHora] = useState(new Date().toTimeString().split(' ')[0].substring(0, 5));
  const [manualDescripcion, setManualDescripcion] = useState('');

  useEffect(() => {
    if (!searchTerm.trim() || selectedOperator?.nombre === searchTerm) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await apiService.buscarOperadoresPorNombre(searchTerm);
        setSearchResults(results || []);
      } catch (err) {
        console.error('Error al buscar operadores:', err);
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm, selectedOperator]);

  const handleSelectOperator = (op) => {
    setSelectedOperator(op);
    setSearchTerm(op.nombre);
    setSearchResults([]);
  };

  const getGeneratedDescription = () => {
    if (registroAsistencia) {
      return manualDescripcion || 'Registro manual de asistencia';
    }

    if (tipoAusencia === 'Descanso') {
      return descansoFecha ? `Descanso programado para el día ${descansoFecha}` : 'Inasistencia por Descanso';
    }
    if (tipoAusencia === 'Vacaciones') {
      return (vacacionesInicio && vacacionesFin) ? `Vacaciones del ${vacacionesInicio} al ${vacacionesFin}` : 'Inasistencia por Vacaciones';
    }
    if (tipoAusencia === 'Permiso') {
      return (permisoFecha && permisoHoraInicio && permisoHoraFin) 
        ? `Permiso el día ${permisoFecha} de ${permisoHoraInicio} a ${permisoHoraFin}` 
        : 'Permiso autorizado';
    }
    if (tipoAusencia === 'Justificado') {
      const detalleOtro = motivoJustificado === 'Otro' && motivoOtroTexto ? ` - ${motivoOtroTexto}` : '';
      return `Falta justificada por motivo de: ${motivoJustificado}${detalleOtro}`;
    }
    return 'No reportado';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedOperator) {
      setErrorMsg('Debe buscar y seleccionar un operador válido.');
      return;
    }

    setSaving(true);
    setErrorMsg('');

    try {
      let fechaHoraFinal = new Date().toISOString();

      if (registroAsistencia) {
        fechaHoraFinal = new Date(`${manualFecha}T${manualHora}:00`).toISOString();
      } else if (tipoAusencia === 'Descanso' && descansoFecha) {
        fechaHoraFinal = new Date(`${descansoFecha}T00:00:00`).toISOString();
      } else if (tipoAusencia === 'Permiso' && permisoFecha) {
        fechaHoraFinal = new Date(`${permisoFecha}T${permisoHoraInicio || '00:00'}:00`).toISOString();
      }

      const payload = {
        operadorId: selectedOperator.id,
        registroAsistencia: registroAsistencia, 
        fechaRegistro: fechaHoraFinal,
        descripcion: getGeneratedDescription()
      };

      // 🔴 Conectado al nuevo método manual en el apiService
      await apiService.registrarAsistenciaManual(payload);
      
      handleResetForm();
      onSuccess();
      onClose();
    } catch (err) {
      console.error('Error al registrar:', err);
      setErrorMsg(err.message || 'Error al guardar el registro.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetForm = () => {
    setSearchTerm('');
    setSelectedOperator(null);
    setSearchResults([]);
    setRegistroAsistencia(false);
    setTipoAusencia('Descanso');
    setDescansoFecha('');
    setVacacionesInicio('');
    setVacacionesFin('');
    setPermisoFecha('');
    setPermisoHoraInicio('');
    setPermisoHoraFin('');
    setMotivoJustificado('Salud');
    setMotivoOtroTexto('');
    setManualFecha(new Date().toISOString().split('T')[0]);
    setManualHora(new Date().toTimeString().split(' ')[0].substring(0, 5));
    setManualDescripcion('');
    setErrorMsg('');
  };

  if (!isOpen) return null;

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '16px' }}>
      <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <UserCheck size={22} color="#7c3aed" />
            <h3 style={{ fontSize: '17px', fontWeight: '600', color: 'var(--text-main)', margin: 0 }}>
              Registro Manual / Inasistencia
            </h3>
          </div>
          <button onClick={() => { handleResetForm(); onClose(); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>

        {errorMsg && (
          <div style={{ background: '#fee2e2', color: '#dc2626', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '13px' }}>
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          
          {/* BUSCADOR DE OPERADOR EN TIEMPO REAL */}
          <div style={{ marginBottom: '20px', position: 'relative' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px', color: 'var(--text-main)' }}>
              Buscar Operador por Nombre *
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                placeholder="Escriba el nombre del operador..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  if (selectedOperator) setSelectedOperator(null);
                }}
                style={{ width: '100%', padding: '9px 36px 9px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                required
              />
              <Search size={18} color="#94a3b8" style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)' }} />
            </div>

            {searching && (
              <div style={{ padding: '8px 12px', fontSize: '12px', color: 'var(--text-muted)' }}>Buscando coincidencia...</div>
            )}

            {searchResults.length > 0 && (
              <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', border: '1px solid var(--border)', borderRadius: '6px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 10, maxHeight: '180px', overflowY: 'auto', marginTop: '4px' }}>
                {searchResults.map((op) => (
                  <div
                    key={op.id}
                    onClick={() => handleSelectOperator(op)}
                    style={{ padding: '10px 12px', borderBottom: '1px solid #f1f5f9', cursor: 'pointer', fontSize: '13px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <span style={{ fontWeight: '500', color: 'var(--text-main)' }}>{op.nombre}</span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{op.tipoOperador}</span>
                  </div>
                ))}
              </div>
            )}

            {selectedOperator && (
              <div style={{ marginTop: '6px', fontSize: '12px', color: '#166534', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '500' }}>
                <Check size={14} /> Seleccionado: {selectedOperator.nombre}
              </div>
            )}
          </div>

          {/* TIPO DE REGISTRO (ASISTENCIA VS INASISTENCIA) */}
          <div style={{ marginBottom: '20px', background: '#f5f3ff', padding: '12px', borderRadius: '8px', border: '1px solid #ddd6fe' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#5b21b6', marginBottom: '8px', textTransform: 'uppercase' }}>
              Tipo de Estatus *
            </label>
            <div style={{ display: 'flex', gap: '12px' }}>
              <label style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '10px', background: !registroAsistencia ? '#dc2626' : '#fff', color: !registroAsistencia ? '#fff' : '#475569', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '13px', border: '1px solid #cbd5e1', transition: 'all 0.2s' }}>
                <input 
                  type="radio" 
                  name="estatusManual" 
                  checked={!registroAsistencia} 
                  onChange={() => setRegistroAsistencia(false)}
                  style={{ display: 'none' }}
                />
                Inasistencia / Ausente
              </label>

              <label style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '10px', background: registroAsistencia ? '#7c3aed' : '#fff', color: registroAsistencia ? '#fff' : '#475569', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '13px', border: '1px solid #cbd5e1', transition: 'all 0.2s' }}>
                <input 
                  type="radio" 
                  name="estatusManual" 
                  checked={registroAsistencia} 
                  onChange={() => setRegistroAsistencia(true)}
                  style={{ display: 'none' }}
                />
                Asistencia Manual / Presente
              </label>
            </div>
          </div>

          {/* SI ES ASISTENCIA MANUAL: MOSTRAR FECHA, HORA Y DESCRIPCIÓN */}
          {registroAsistencia ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', background: '#f8fafc', padding: '16px', borderRadius: '8px', border: '1px solid var(--border)', marginBottom: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Fecha *</label>
                  <input
                    type="date"
                    value={manualFecha}
                    onChange={(e) => setManualFecha(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Hora *</label>
                  <input
                    type="time"
                    value={manualHora}
                    onChange={(e) => setManualHora(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                    required
                  />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Observación / Motivo</label>
                <textarea
                  rows={2}
                  placeholder="Ej. Registro manual autorizado por supervisor..."
                  value={manualDescripcion}
                  onChange={(e) => setManualDescripcion(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                />
              </div>
            </div>
          ) : (
            /* SI ES INASISTENCIA: MOSTRAR OPCIONES DE INASISTENCIA/PERMISO */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', background: '#f8fafc', padding: '16px', borderRadius: '8px', border: '1px solid var(--border)', marginBottom: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>Tipo de Inasistencia *</label>
                <select 
                  value={tipoAusencia} 
                  onChange={(e) => setTipoAusencia(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                >
                  {TIPOS_AUSENCIA.map((tipo) => (
                    <option key={tipo} value={tipo}>{tipo}</option>
                  ))}
                </select>
              </div>

              {/* DESCANSO */}
              {tipoAusencia === 'Descanso' && (
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Fecha del Descanso *</label>
                  <input
                    type="date"
                    value={descansoFecha}
                    onChange={(e) => setDescansoFecha(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                    required
                  />
                </div>
              )}

              {/* VACACIONES */}
              {tipoAusencia === 'Vacaciones' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Fecha de Inicio *</label>
                    <input
                      type="date"
                      value={vacacionesInicio}
                      onChange={(e) => setVacacionesInicio(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                      required
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Fecha de Fin *</label>
                    <input
                      type="date"
                      value={vacacionesFin}
                      onChange={(e) => setVacacionesFin(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                      required
                    />
                  </div>
                </div>
              )}

              {/* PERMISO (Agregado con fecha y horas) */}
              {tipoAusencia === 'Permiso' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Fecha del Permiso *</label>
                    <input
                      type="date"
                      value={permisoFecha}
                      onChange={(e) => setPermisoFecha(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                      required
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Hora Inicio *</label>
                      <input
                        type="time"
                        value={permisoHoraInicio}
                        onChange={(e) => setPermisoHoraInicio(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Hora Fin *</label>
                      <input
                        type="time"
                        value={permisoHoraFin}
                        onChange={(e) => setPermisoHoraFin(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                        required
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* JUSTIFICADO */}
              {tipoAusencia === 'Justificado' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Motivo de Justificación *</label>
                    <select 
                      value={motivoJustificado} 
                      onChange={(e) => setMotivoJustificado(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                    >
                      {MOTIVOS_JUSTIFICADO.map((motivo) => (
                        <option key={motivo} value={motivo}>{motivo}</option>
                      ))}
                    </select>
                  </div>

                  {motivoJustificado === 'Otro' && (
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>Especifique el motivo *</label>
                      <textarea
                        rows={2}
                        placeholder="Detalles de la inasistencia..."
                        value={motivoOtroTexto}
                        onChange={(e) => setMotivoOtroTexto(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '6px', fontSize: '14px', background: '#fff' }}
                        required
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Previsualización de descripción */}
          <div style={{ background: '#f5f3ff', padding: '10px', borderRadius: '6px', border: '1px solid #ddd6fe', fontSize: '12px', marginBottom: '20px' }}>
            <strong style={{ color: '#5b21b6' }}>Descripción que se guardará:</strong>
            <div style={{ fontStyle: 'italic', marginTop: '2px', color: '#1e1b4b', fontWeight: 'bold' }}>
              "{getGeneratedDescription()}"
            </div>
          </div>

          {/* Botones */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
            <button
              type="button"
              onClick={() => { handleResetForm(); onClose(); }}
              style={{ padding: '9px 16px', background: '#cbd5e1', color: '#334155', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !selectedOperator}
              style={{ padding: '9px 18px', background: saving || !selectedOperator ? '#d8b4fe' : '#7c3aed', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: '600', cursor: saving || !selectedOperator ? 'not-allowed' : 'pointer' }}
            >
              {saving ? 'Registrando...' : 'Guardar Registro'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}