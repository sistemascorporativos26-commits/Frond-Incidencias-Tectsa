import React, { useState, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode, Search, RefreshCw, Bus, User, CheckCircle2, AlertTriangle, Printer } from 'lucide-react';
import { apiService } from '../../services/apiService';

const TIPO_TRABAJADOR_MAP = {
  1: 'TECTSA',
  2: 'HT',
  3: 'EOC',
};

export default function QrGeneratorView() {
  // 'unidades' | 'trabajadores'
  const [modoActivo, setModoActivo] = useState('unidades');

  // Estado Unidades
  const [busquedaUnidad, setBusquedaUnidad] = useState('');
  const [unidades, setUnidades] = useState([]);
  const [loadingUnidades, setLoadingUnidades] = useState(false);

  // Estado Trabajadores
  const [busquedaTrabajador, setBusquedaTrabajador] = useState('');
  const [trabajadores, setTrabajadores] = useState([]);
  const [loadingTrabajadores, setLoadingTrabajadores] = useState(false);

  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const qrGridRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 4000);
  };

  const baseUrl = window.location.origin;

  const getNombreUnidad = (un) =>
    un?.nombreUnidad || un?.NombreUnidad || 'Unidad sin nombre';

  const getUnidadId = (un, idx) =>
    un?.id || un?.Id || un?.unidadId || un?.UnidadId || idx;

  const getNombreTrabajador = (tr) =>
    tr?.nombre || tr?.Nombre || tr?.nombreCompleto || 'Trabajador sin nombre';

  const getTipoTrabajadorLabel = (tr) => {
    const rawTipo = tr?.tipo ?? tr?.Tipo;
    const num = Number(rawTipo);
    return TIPO_TRABAJADOR_MAP[num] || (rawTipo ? String(rawTipo) : 'TECTSA');
  };

  const getTrabajadorId = (tr, idx) =>
    tr?.id || tr?.Id || tr?.trabajadorId || tr?.TrabajadorId || tr?._id || idx;

  const handleCargarUnidades = async () => {
    if (loadingUnidades) return;
    setLoadingUnidades(true);
    try {
      const data = await apiService.getUnidadesActivas();
      setUnidades(Array.isArray(data) ? data : (data?.datos || data?.items || []));
      showToast('Lista de unidades cargada con éxito', 'success');
    } catch (err) {
      console.error('Error al cargar unidades:', err);
      showToast('Error al cargar unidades: ' + (err.message || ''), 'error');
    } finally {
      setLoadingUnidades(false);
    }
  };

  const handleCargarTrabajadores = async () => {
    if (loadingTrabajadores) return;
    setLoadingTrabajadores(true);
    try {
      const data = await apiService.getTrabajadores();
      setTrabajadores(Array.isArray(data) ? data : (data?.datos || data?.items || []));
      showToast('Lista de trabajadores cargada con éxito', 'success');
    } catch (err) {
      console.error('Error al cargar trabajadores:', err);
      showToast('Error al cargar trabajadores: ' + (err.message || ''), 'error');
    } finally {
      setLoadingTrabajadores(false);
    }
  };

  const handleSeleccionarModo = async (modo) => {
    setModoActivo(modo);
    if (modo === 'unidades' && unidades.length === 0 && !loadingUnidades) {
      await handleCargarUnidades();
    }
    if (modo === 'trabajadores' && trabajadores.length === 0 && !loadingTrabajadores) {
      await handleCargarTrabajadores();
    }
  };

  const esUnidades = modoActivo === 'unidades';
  const loadingActual = esUnidades ? loadingUnidades : loadingTrabajadores;
  const busquedaActual = esUnidades ? busquedaUnidad : busquedaTrabajador;
  const setBusquedaActual = esUnidades ? setBusquedaUnidad : setBusquedaTrabajador;
  const listaBase = esUnidades ? unidades : trabajadores;
  const recargarActual = esUnidades ? handleCargarUnidades : handleCargarTrabajadores;

  const elementosFiltrados = esUnidades
    ? unidades.filter((un) =>
        getNombreUnidad(un).toLowerCase().includes(busquedaUnidad.toLowerCase())
      )
    : trabajadores.filter((tr) =>
        getNombreTrabajador(tr).toLowerCase().includes(busquedaTrabajador.toLowerCase())
      );

  const handleImprimir = () => {
    if (!qrGridRef.current || elementosFiltrados.length === 0) {
      showToast('No hay códigos QR visibles para imprimir.', 'error');
      return;
    }

    const titulo = esUnidades ? 'Códigos QR - Unidades' : 'Códigos QR - Trabajadores';
    const subtituloFiltro = busquedaActual.trim()
      ? `Filtro aplicado: "${busquedaActual.trim()}" (${elementosFiltrados.length})`
      : `Total mostrados: ${elementosFiltrados.length}`;

    const contenidoHtml = qrGridRef.current.innerHTML;
    const ventana = window.open('', '_blank', 'width=1000,height=700');

    if (!ventana) {
      showToast('Permite las ventanas emergentes para poder imprimir.', 'error');
      return;
    }

    ventana.document.write(`
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="UTF-8" />
          <title>${titulo}</title>
          <style>
            @page {
              size: letter portrait;
              margin: 12mm;
            }
            * {
              box-sizing: border-box;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
              margin: 0;
              color: #1e293b;
              background: #fff;
            }
            .print-header {
              text-align: center;
              margin-bottom: 16px;
              padding-bottom: 10px;
              border-bottom: 2px solid #ddd6fe;
            }
            .print-header h1 {
              margin: 0 0 4px 0;
              font-size: 18px;
              color: #4c1d95;
            }
            .print-header p {
              margin: 0;
              font-size: 12px;
              color: #64748b;
            }
            .print-grid {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 14px;
            }
            .print-grid > div {
              break-inside: avoid;
              page-break-inside: avoid;
              box-shadow: none !important;
              border: 1px solid #cbd5e1 !important;
              padding: 14px !important;
              border-radius: 10px !important;
            }
          </style>
        </head>
        <body>
          <div class="print-header">
            <h1>${titulo}</h1>
            <p>${subtituloFiltro}</p>
          </div>
          <div class="print-grid">
            ${contenidoHtml}
          </div>
        </body>
      </html>
    `);

    ventana.document.close();
    ventana.focus();
    setTimeout(() => {
      ventana.print();
      ventana.close();
    }, 250);
  };

  return (
    <div className="panel-card" style={{ position: 'relative' }}>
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
            fontSize: '14px'
          }}
        >
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Cabecera y selector superior */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div className="panel-header-icon" style={{ margin: 0 }}>
          <QrCode size={24} color="#7c3aed" />
          <div>
            <h2 className="panel-title">Generador de Códigos QR</h2>
            <p className="panel-desc">Selecciona qué códigos QR deseas generar y consultar.</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => handleSeleccionarModo('unidades')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 16px',
              background: esUnidades ? '#7c3aed' : '#faf5ff',
              color: esUnidades ? '#fff' : '#5b21b6',
              border: '1px solid #7c3aed',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            <Bus size={16} />
            QR Unidades
          </button>

          <button
            type="button"
            onClick={() => handleSeleccionarModo('trabajadores')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 16px',
              background: !esUnidades ? '#7c3aed' : '#faf5ff',
              color: !esUnidades ? '#fff' : '#5b21b6',
              border: '1px solid #7c3aed',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            <User size={16} />
            QR Trabajadores
          </button>

          <button
            type="button"
            onClick={recargarActual}
            disabled={loadingActual}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 14px',
              background: '#ffffff',
              color: '#5b21b6',
              border: '1px solid #ddd6fe',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: loadingActual ? 'wait' : 'pointer',
              fontSize: '13px'
            }}
          >
            <RefreshCw size={15} />
            {loadingActual ? 'Cargando...' : 'Actualizar'}
          </button>

          <button
            type="button"
            onClick={handleImprimir}
            disabled={elementosFiltrados.length === 0}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 14px',
              background: elementosFiltrados.length === 0 ? '#ede9fe' : '#5b21b6',
              color: elementosFiltrados.length === 0 ? '#a78bfa' : '#ffffff',
              border: '1px solid #5b21b6',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: elementosFiltrados.length === 0 ? 'not-allowed' : 'pointer',
              fontSize: '13px'
            }}
          >
            <Printer size={15} />
            Imprimir ({elementosFiltrados.length})
          </button>
        </div>
      </div>

      {/* Buscador único compartido */}
      {listaBase.length > 0 && (
        <div style={{ marginBottom: '24px', background: '#faf5ff', padding: '16px', borderRadius: '10px', border: '1px solid #ddd6fe' }}>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#5b21b6', marginBottom: '6px' }}>
            {esUnidades ? 'Buscar por Nombre de Unidad' : 'Buscar por Nombre Trabajador'}
          </label>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder={
                esUnidades
                  ? 'Escriba el nombre de la unidad...'
                  : 'Escriba el nombre del trabajador...'
              }
              value={busquedaActual}
              onChange={(e) => setBusquedaActual(e.target.value)}
              style={{ width: '100%', padding: '9px 36px 9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '14px', background: '#fff', outline: 'none' }}
            />
            <Search size={18} color="#7c3aed" style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          </div>
        </div>
      )}

      {/* Área única de resultados */}
      {loadingActual && listaBase.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#7c3aed', fontWeight: '600' }}>
          {esUnidades ? 'Cargando unidades del sistema...' : 'Cargando trabajadores del sistema...'}
        </div>
      ) : listaBase.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', background: '#faf5ff', borderRadius: '10px', border: '1px dashed #c4b5fd' }}>
          <p style={{ margin: '0 0 8px 0', fontSize: '15px', fontWeight: '600', color: '#4c1d95' }}>
            {esUnidades
              ? 'Aún no se han consultado las unidades.'
              : 'Aún no se han consultado los trabajadores.'}
          </p>
          <span style={{ fontSize: '13px' }}>
            Presiona <strong>"Actualizar"</strong> para consultar la lista.
          </span>
        </div>
      ) : elementosFiltrados.length === 0 ? (
        <div style={{ padding: '30px', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
          No se encontró ningún resultado para "{busquedaActual}".
        </div>
      ) : (
        <div
          ref={qrGridRef}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}
        >
          {elementosFiltrados.map((item, idx) => {
            if (esUnidades) {
              const unidadId = getUnidadId(item, idx);
              const nombreUnidad = getNombreUnidad(item);
              const qrUrl = `${baseUrl}/?unidad=${unidadId}`;

              return (
                <div
                  key={unidadId}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '20px',
                    textAlign: 'center',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px'
                  }}
                >
                  <h4
                    style={{
                      margin: 0,
                      color: '#1e293b',
                      fontSize: '15px',
                      fontWeight: '700',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px'
                    }}
                  >
                    <Bus size={16} color="#7c3aed" /> {nombreUnidad}
                  </h4>

                  <div style={{ background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #ddd6fe' }}>
                    <QRCodeSVG
                      value={qrUrl}
                      size={130}
                      level="H"
                      includeMargin={true}
                      fgColor="#4c1d95"
                    />
                  </div>

                  <p style={{ fontSize: '11px', color: '#64748b', margin: 0 }}>
                    Escanea para control de unidad
                  </p>
                </div>
              );
            }

            const trabajadorId = getTrabajadorId(item, idx);
            const nombreTrabajador = getNombreTrabajador(item);
            const tipoLabel = getTipoTrabajadorLabel(item);
            const qrUrl = `${baseUrl}/?trabajador=${trabajadorId}`;

            return (
              <div
                key={trabajadorId}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '20px',
                  textAlign: 'center',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px'
                }}
              >
                <h4
                  style={{
                    margin: 0,
                    color: '#1e293b',
                    fontSize: '15px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <User size={16} color="#7c3aed" /> {nombreTrabajador}
                </h4>

                <span
                  style={{
                    background: '#f5f3ff',
                    color: '#5b21b6',
                    border: '1px solid #ddd6fe',
                    padding: '2px 8px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: '700'
                  }}
                >
                  {tipoLabel}
                </span>

                <div style={{ background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #ddd6fe' }}>
                  <QRCodeSVG
                    value={qrUrl}
                    size={130}
                    level="H"
                    includeMargin={true}
                    fgColor="#4c1d95"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}