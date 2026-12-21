import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, XCircle, Loader2, LogOut, UserCheck } from 'lucide-react';
import { apiService } from '../../services/apiService';

const TIPO_TRABAJADOR_MAP = {
  1: 'TECTSA',
  2: 'HT',
  3: 'EOC',
};

const GEOCERCAS_PERMITIDAS = [
  {
    nombre: 'Ubicación 1',
    lat: 19.908022,
    lng: -99.339872,
    radioMetros: 150,
  },
  {
    nombre: 'Ubicación 2',
    lat: 19.914041,
    lng: -99.342289,
    radioMetros: 150,
  },
];

const MAX_PRECISION_METROS = 250;

const calcularDistanciaMetros = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export default function ScanQrTrabajadorView() {
  const [status, setStatus] = useState('loading'); // 'loading' | 'confirmar-entrada' | 'confirmar-salida' | 'success' | 'error'
  const [mensaje, setMensaje] = useState('Verificando información del trabajador...');
  const [trabajadorId, setTrabajadorId] = useState(null);
  const [trabajadorInfo, setTrabajadorInfo] = useState(null);
  const [asistenciaId, setAsistenciaId] = useState(null);

  const [geo, setGeo] = useState({
    status: 'checking', // 'checking' | 'ok' | 'outside' | 'denied' | 'unavailable'
    distancia: null,
    precision: null,
    coords: null,
    ubicacion: null,
    detalle: 'Verificando que estés dentro de alguna de las áreas permitidas...',
  });

  const hasChecked = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawId =
      params.get('trabajador') ||
      params.get('t') ||
      params.get('id') ||
      params.get('trabajadorId');
    const id = rawId ? String(rawId).trim() : '';

    if (!id) {
      setStatus('error');
      setMensaje('No se encontró el identificador del trabajador en el código QR.');
      return;
    }

    setTrabajadorId(id);

    if (!hasChecked.current) {
      hasChecked.current = true;
      verificarEstatusTrabajador(id);
    }
  }, []);

  const validarUbicacion = () => {
    if (!navigator.geolocation) {
      setGeo({
        status: 'unavailable',
        distancia: null,
        precision: null,
        coords: null,
        ubicacion: null,
        detalle: 'Este dispositivo no soporta geolocalización.',
      });
      return;
    }

    setGeo((prev) => ({
      ...prev,
      status: 'checking',
      detalle: 'Verificando que estés dentro de alguna de las áreas permitidas...',
    }));

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const precision = Math.round(accuracy);

        if (accuracy > MAX_PRECISION_METROS) {
          setGeo({
            status: 'outside',
            distancia: null,
            precision,
            coords: { lat: latitude, lng: longitude },
            ubicacion: null,
            detalle: `Señal GPS poco precisa (±${precision} m). Acércate a un área abierta o reintenta.`,
          });
          return;
        }

        const evaluaciones = GEOCERCAS_PERMITIDAS.map((zona) => ({
          ...zona,
          distancia: Math.round(
            calcularDistanciaMetros(latitude, longitude, zona.lat, zona.lng)
          ),
        }));

        const zonaCercana = evaluaciones.reduce((min, actual) =>
          actual.distancia < min.distancia ? actual : min
        );

        const dentro = zonaCercana.distancia <= zonaCercana.radioMetros;

        setGeo({
          status: dentro ? 'ok' : 'outside',
          distancia: zonaCercana.distancia,
          precision,
          coords: { lat: latitude, lng: longitude },
          ubicacion: zonaCercana.nombre,
          detalle: dentro
            ? `Dentro de ${zonaCercana.nombre} (${zonaCercana.distancia} m de ${zonaCercana.radioMetros} m).`
            : `Fuera de rango. Más cerca de ${zonaCercana.nombre}: ${zonaCercana.distancia} m (máx. ${zonaCercana.radioMetros} m).`,
        });
      },
      (err) => {
        const denegado = err?.code === 1;
        setGeo({
          status: denegado ? 'denied' : 'unavailable',
          distancia: null,
          precision: null,
          coords: null,
          ubicacion: null,
          detalle: denegado
            ? 'Permiso de ubicación denegado. Activa el GPS en tu navegador para confirmar.'
            : 'No se pudo obtener la ubicación GPS. Revisa tu señal o reintenta.',
        });
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    if (status === 'confirmar-entrada' || status === 'confirmar-salida') {
      validarUbicacion();
    }
  }, [status]);

  const getNombreTrabajador = (tr) =>
    tr?.nombre || tr?.Nombre || tr?.nombreCompleto || 'Trabajador';

  const getTipoLabel = (tr) => {
    const rawTipo = tr?.tipo ?? tr?.Tipo;
    const num = Number(rawTipo);
    return TIPO_TRABAJADOR_MAP[num] || (rawTipo ? String(rawTipo) : 'TECTSA');
  };

  const obtenerTrabajador = async (id) => {
    const idNorm = String(id).trim().toLowerCase();

    try {
      const resp = await apiService.getTrabajadorById(id);
      const encontrado = resp?.datos || resp?.data || resp;
      if (encontrado && typeof encontrado === 'object' && !Array.isArray(encontrado)) {
        if (encontrado.id || encontrado.Id || encontrado.nombre || encontrado.Nombre) {
          return encontrado;
        }
      }
    } catch (err) {
      if (err?.status && err.status !== 404) {
        throw err;
      }
    }

    const listaResp = await apiService.getTrabajadores();
    const lista = Array.isArray(listaResp)
      ? listaResp
      : listaResp?.datos || listaResp?.data || listaResp?.items || [];

    return (
      lista.find((item) => {
        const itemId = String(item?.id || item?.Id || '').trim().toLowerCase();
        return itemId === idNorm;
      }) || null
    );
  };

  const verificarEstatusTrabajador = async (id) => {
    try {
      const trabajador = await obtenerTrabajador(id);

      if (!trabajador) {
        setStatus('error');
        setMensaje(`No se encontró un trabajador registrado con el ID: ${id}`);
        return;
      }

      setTrabajadorInfo(trabajador);
      const idReal = String(trabajador?.id || trabajador?.Id || id);
      setTrabajadorId(idReal);

      const ahora = new Date();
      const hoyStr = [
        ahora.getFullYear(),
        String(ahora.getMonth() + 1).padStart(2, '0'),
        String(ahora.getDate()).padStart(2, '0'),
      ].join('-');

      if (typeof apiService.getAsistenciaTrabajadorPorFecha === 'function') {
        try {
          const registroHoyResp = await apiService.getAsistenciaTrabajadorPorFecha(idReal, hoyStr);
          const reg = registroHoyResp?.datos || registroHoyResp?.data || registroHoyResp;

          if (!reg || (!reg.id && !reg.Id)) {
            setStatus('confirmar-entrada');
            setMensaje('¿Deseas registrar tu entrada?');
          } else if ((reg.horaEntrada || reg.HoraEntrada) && !(reg.horaSalida || reg.HoraSalida)) {
            setAsistenciaId(reg.id || reg.Id);
            setStatus('confirmar-salida');
            setMensaje('¿Estás seguro de que deseas confirmar la salida del trabajador?');
          } else {
            setStatus('error');
            setMensaje('El trabajador ya completó su registro de entrada y salida para el día de hoy.');
          }
        } catch (errAsist) {
          if (errAsist?.status === 404) {
            setStatus('confirmar-entrada');
            setMensaje('¿Deseas registrar tu entrada?');
          } else {
            throw errAsist;
          }
        }
      } else {
        setStatus('confirmar-entrada');
        setMensaje('¿Deseas registrar tu entrada?');
      }
    } catch (err) {
      console.error('Error al verificar estatus de trabajador:', err);
      setStatus('error');
      setMensaje(err?.message || 'Ocurrió un error al consultar el trabajador.');
    }
  };

  const handleEjecutarAccion = async (accion) => {
    if (geo.status !== 'ok') {
      validarUbicacion();
      return;
    }

    setStatus('loading');

    try {
      if (accion === 'entrada') {
        const payload = {
          trabajadorId,
          descripcion: 'Entrada registrada mediante QR de trabajador',
          ...(geo.coords && {
            latitud: geo.coords.lat,
            longitud: geo.coords.lng,
            precisionMetros: geo.precision,
            geocercaNombre: geo.ubicacion,
          }),
        };

        await apiService.registrarAsistenciaTrabajador(payload);

        setStatus('success');
        setMensaje('¡Entrada de trabajador registrada exitosamente!');
      } else {
        await apiService.registrarSalidaAsistenciaTrabajador(asistenciaId);

        setStatus('success');
        setMensaje('¡Salida de trabajador registrada exitosamente!');
      }

      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (err) {
      console.error('Error al procesar acción de trabajador:', err);
      setStatus('error');
      setMensaje(err?.message || 'Ocurrió un error al procesar el registro en el servidor.');
    }
  };

  const nombreMostrado = trabajadorInfo ? getNombreTrabajador(trabajadorInfo) : null;
  const tipoMostrado = trabajadorInfo ? getTipoLabel(trabajadorInfo) : null;

  const renderAccionGeocerca = (accion) => {
    const esEntrada = accion === 'entrada';
    const bgColor = esEntrada ? '#16a34a' : '#d97706';
    const shadowColor = esEntrada ? 'rgba(22, 163, 74, 0.2)' : 'rgba(217, 119, 6, 0.2)';

    const geoBoxStyle = {
      marginBottom: '16px',
      padding: '10px 12px',
      borderRadius: '8px',
      fontSize: '13px',
      lineHeight: '1.4',
      border: '1px solid',
      background:
        geo.status === 'ok'
          ? '#f0fdf4'
          : geo.status === 'checking'
          ? '#f8fafc'
          : '#fef2f2',
      borderColor:
        geo.status === 'ok'
          ? '#bbf7d0'
          : geo.status === 'checking'
          ? '#e2e8f0'
          : '#fecaca',
      color:
        geo.status === 'ok'
          ? '#166534'
          : geo.status === 'checking'
          ? '#334155'
          : '#991b1b',
    };

    return (
      <>
        <div style={geoBoxStyle}>{geo.detalle}</div>

        {geo.status === 'ok' ? (
          <button
            type="button"
            onClick={() => handleEjecutarAccion(accion)}
            style={{
              width: '100%',
              padding: '12px 16px',
              background: bgColor,
              color: '#fff',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '15px',
              boxShadow: `0 4px 12px ${shadowColor}`,
            }}
          >
            {esEntrada ? 'Sí, Confirmar Entrada' : 'Sí, Confirmar Salida'}
          </button>
        ) : (
          <button
            type="button"
            onClick={validarUbicacion}
            disabled={geo.status === 'checking'}
            style={{
              width: '100%',
              padding: '12px 16px',
              background: '#e2e8f0',
              color: '#334155',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: geo.status === 'checking' ? 'wait' : 'pointer',
              fontSize: '14px',
            }}
          >
            {geo.status === 'checking' ? 'Verificando GPS...' : 'Reintentar ubicación'}
          </button>
        )}
      </>
    );
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc', padding: '16px' }}>
      <div style={{ background: '#fff', padding: '40px 32px', borderRadius: '16px', width: '100%', maxWidth: '440px', textAlign: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.08)', border: '1px solid var(--border)' }}>

        {/* CARGANDO */}
        {status === 'loading' && (
          <div>
            <div style={{ display: 'inline-flex', padding: '16px', background: '#e0e7ff', borderRadius: '50%', color: '#4f46e5', marginBottom: '20px' }}>
              <Loader2 size={40} className="spin" />
            </div>
            <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-main)', margin: '0 0 8px 0' }}>Procesando...</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: 0 }}>{mensaje}</p>
          </div>
        )}

        {/* CONFIRMAR ENTRADA */}
        {status === 'confirmar-entrada' && (
          <div>
            <div style={{ display: 'inline-flex', padding: '16px', background: '#dcfce7', borderRadius: '50%', color: '#16a34a', marginBottom: '20px' }}>
              <UserCheck size={48} />
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#166534', margin: '0 0 8px 0' }}>Entrada de Trabajador</h2>
            {nombreMostrado && (
              <p style={{ fontSize: '15px', fontWeight: '700', color: '#1e293b', margin: '0 0 4px 0' }}>
                {nombreMostrado} ({tipoMostrado})
              </p>
            )}
            <p style={{ fontSize: '15px', color: 'var(--text-main)', marginBottom: '18px', lineHeight: '1.5' }}>{mensaje}</p>
            {renderAccionGeocerca('entrada')}
          </div>
        )}

        {/* CONFIRMAR SALIDA */}
        {status === 'confirmar-salida' && (
          <div>
            <div style={{ display: 'inline-flex', padding: '16px', background: '#fef3c7', borderRadius: '50%', color: '#d97706', marginBottom: '20px' }}>
              <LogOut size={48} />
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#92400e', margin: '0 0 8px 0' }}>Salida de Trabajador</h2>
            {nombreMostrado && (
              <p style={{ fontSize: '15px', fontWeight: '700', color: '#1e293b', margin: '0 0 4px 0' }}>
                {nombreMostrado} ({tipoMostrado})
              </p>
            )}
            <p style={{ fontSize: '15px', color: 'var(--text-main)', marginBottom: '18px', lineHeight: '1.5' }}>{mensaje}</p>
            {renderAccionGeocerca('salida')}
          </div>
        )}

        {/* ÉXITO */}
        {status === 'success' && (
          <div>
            <div style={{ display: 'inline-flex', padding: '16px', background: '#dcfce7', borderRadius: '50%', color: '#16a34a', marginBottom: '20px' }}>
              <CheckCircle2 size={48} />
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#166534', margin: '0 0 8px 0' }}>¡Operación Exitosa!</h2>
            <p style={{ fontSize: '15px', color: 'var(--text-main)', fontWeight: '500', marginBottom: '20px', lineHeight: '1.5' }}>{mensaje}</p>
            <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '13px', color: 'var(--text-muted)' }}>
              Hora del registro: <strong>{new Date().toLocaleTimeString()}</strong>
            </div>
          </div>
        )}

        {/* ERROR */}
        {status === 'error' && (
          <div>
            <div style={{ display: 'inline-flex', padding: '16px', background: '#fee2e2', borderRadius: '50%', color: '#dc2626', marginBottom: '20px' }}>
              <XCircle size={48} />
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '700', color: '#991b1b', margin: '0 0 8px 0' }}>Aviso del Sistema</h2>
            <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: 0, lineHeight: '1.5' }}>{mensaje}</p>
          </div>
        )}

      </div>
    </div>
  );
}