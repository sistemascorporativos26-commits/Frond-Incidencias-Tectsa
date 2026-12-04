import React, { useState, useEffect, useRef } from 'react';
import { Lock, User, Eye, EyeOff, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { apiService } from '../services/apiService';

const DURACION_ERROR_MS = 6000;

export default function LoginView({ onLoginSuccess }) {
  const [usuarioNombre, setUsuarioNombre] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const timerRef = useRef(null);

  const programarError = (mensaje) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setErrorMsg(mensaje);
    timerRef.current = setTimeout(() => {
      setErrorMsg('');
      timerRef.current = null;
    }, DURACION_ERROR_MS);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setErrorMsg('');

    try {
      const data = await apiService.login({ usuarioNombre, contrasena });

      localStorage.setItem('jwt_token', data.token);
      localStorage.setItem('user_data', JSON.stringify(data.usuario));

      if (onLoginSuccess) {
        onLoginSuccess(data.usuario, data.token);
      }
    } catch (err) {
      console.error(err);
      const mensajeApi =
        err?.data?.mensaje ||
        err?.response?.data?.mensaje ||
        err?.message;

      const esFalloRed =
        !mensajeApi ||
        mensajeApi.toLowerCase().includes('failed to fetch') ||
        mensajeApi.toLowerCase().includes('networkerror') ||
        mensajeApi.toLowerCase().includes('load failed');

      if (!esFalloRed) {
        programarError(mensajeApi);
      } else {
        programarError('Error al conectar con el servidor.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      backgroundColor: '#f8fafc',
      padding: '16px'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '420px',
        backgroundColor: '#ffffff',
        padding: '36px 32px',
        borderRadius: '16px',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.08), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        border: '1px solid #e2e8f0'
      }}>

        {/* LOGO / ENCABEZADO */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '56px',
            height: '56px',
            backgroundColor: '#ede9fe',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px auto',
            boxShadow: '0 4px 12px rgba(124, 58, 237, 0.15)'
          }}>
            <ShieldCheck size={28} color="#7c3aed" />
          </div>
          <h2 style={{ color: '#1e293b', margin: '0 0 6px 0', fontSize: '22px', fontWeight: '700' }}>
            Control de Incidencias
          </h2>
          <p style={{ color: '#64748b', margin: '0', fontSize: '13px' }}>
            Plataforma Operativa de Gestión
          </p>
        </div>

        {/* MENSAJE DE ERROR */}
        {errorMsg && (
          <div
            role="alert"
            style={{
              backgroundColor: '#f5f3ff',
              color: '#5b21b6',
              padding: '12px 16px',
              borderRadius: '10px',
              marginBottom: '20px',
              border: '1px solid #c4b5fd',
              fontSize: '13px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0, color: '#7c3aed' }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* FORMULARIO */}
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>

          {/* USUARIO */}
          <div>
            <label style={{ color: '#334155', fontSize: '12px', fontWeight: '700', marginBottom: '6px', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Nombre de Usuario *
            </label>
            <div style={{ position: 'relative', width: '100%' }}>
              <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', display: 'flex', alignItems: 'center' }}>
                <User size={18} />
              </span>
              <input
                type="text"
                required
                placeholder="Ingrese su usuario"
                value={usuarioNombre}
                onChange={(e) => setUsuarioNombre(e.target.value)}
                style={{
                  width: '100%',
                  backgroundColor: '#ffffff',
                  border: errorMsg ? '1.5px solid #a78bfa' : '1.5px solid #cbd5e1',
                  color: '#1e293b',
                  padding: '11px 14px 11px 42px',
                  borderRadius: '10px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                  outline: 'none',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                onBlur={(e) => e.target.style.borderColor = errorMsg ? '#a78bfa' : '#cbd5e1'}
              />
            </div>
          </div>

          {/* CONTRASEÑA */}
          <div>
            <label style={{ color: '#334155', fontSize: '12px', fontWeight: '700', marginBottom: '6px', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Contraseña *
            </label>
            <div style={{ position: 'relative', width: '100%' }}>
              <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', display: 'flex', alignItems: 'center' }}>
                <Lock size={18} />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                style={{
                  width: '100%',
                  backgroundColor: '#ffffff',
                  border: errorMsg ? '1.5px solid #a78bfa' : '1.5px solid #cbd5e1',
                  color: '#1e293b',
                  padding: '11px 45px 11px 42px',
                  borderRadius: '10px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                  outline: 'none',
                  transition: 'border-color 0.2s',
                }}
                onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                onBlur={(e) => e.target.style.borderColor = errorMsg ? '#a78bfa' : '#cbd5e1'}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748b',
                  padding: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* BOTÓN DE ACCESO */}
          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '10px',
              width: '100%',
              padding: '12px',
              backgroundColor: loading ? '#c4b5fd' : '#7c3aed',
              color: '#fff',
              border: 'none',
              borderRadius: '10px',
              fontWeight: '600',
              fontSize: '15px',
              cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 12px rgba(124, 58, 237, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'background-color 0.2s'
            }}
          >
            {loading ? (
              <span>Validando credenciales...</span>
            ) : (
              <>
                <span>Iniciar Sesión</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

      </div>
    </div>
  );
}