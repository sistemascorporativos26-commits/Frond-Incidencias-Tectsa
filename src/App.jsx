import React, { useState, useRef, useEffect } from 'react';
import {
  ClipboardList,
  Activity,
  History,
  QrCode,
  ClipboardCheck,
  PlusCircle,
  Truck,
  MapPin,
  UserPlus,
  ChevronDown,
  LogOut,
  User,
  ShieldAlert,
  Users,
  Glasses,
  Shield,
  Menu,
  X
} from 'lucide-react';

// Importación de las vistas
import UnitsView from './views/Catalog/UnitsView';
import OperatorsView from './views/Catalog/OperatorsView';
import RoutesView from './views/Catalog/RoutesView';
import UsersView from './views/Catalog/UsersView';
import TrabajadoresView from './views/Catalog/TrabajadoresView';
import PermisosView from './views/PermisosView';
import QrGeneratorView from './views/Scan/QrGeneratorView';
import ScanQrUnidadView from './views/Scan/ScanQrUnidadView';
import ScanQrTrabajadorView from './views/Scan/ScanQrTrabajadorView';
import AsistenciasTrabajadoresView from './views/AsistenciasTrabajadoresView';
import FormView from './views/FormView';
import HistoryView from './views/HistoryView';
import MonitorAsistenciaUnidadesView from './views/MonitorAsistenciaUnidadesView';
import ReportesConductorView from './views/ReportesConductorView';
import LoginView from './views/LoginView';

// Servicios y hooks
import { apiService } from './services/apiService';
import { useCatalogos } from './hooks/useCatalogos';
import { normalizarPermisos, obtenerAcciones } from './hooks/usePermisos';

import './App.css';

const ADMIN_SUBMENU_LABELS = {
  'alta-unidad': 'Alta de Unidad',
  'alta-ruta': 'Alta de Ruta',
  'alta-operador': 'Alta de Operador',
  'alta-usuario': 'Alta de Usuario',
  'alta-trabajador': 'Alta de Trabajador',
  'admin-permisos': 'Admin. de Permisos'
};

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('jwt_token'));

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user_data');
    return savedUser ? JSON.parse(savedUser) : { nombre: '', rol: '' };
  });

  const [activeTab, setActiveTab] = useState('registro');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Permisos del usuario
  const [permisos, setPermisos] = useState(null);
  const [cargandoPermisos, setCargandoPermisos] = useState(true);
  const [errorPermisos, setErrorPermisos] = useState(null);

  const dropdownRef = useRef(null);

  // CATÁLOGOS GLOBALES CENTRALIZADOS (Completos + Solo Activos)
  const {
    unidades,
    operadores,
    rutas,
    unidadesActivas,
    operadoresActivos,
    rutasActivas,
    recargarCatalogos
  } = useCatalogos(token, activeTab);

  // DETECCIÓN DE QR POR QUERY PARAM
  const urlParams = new URLSearchParams(window.location.search);
  const tieneParametroUnidad = urlParams.has('unidad') || urlParams.has('u');
  const tieneParametroTrabajador = urlParams.has('trabajador') || urlParams.has('t');

  // CARGAR PERMISOS DEL USUARIO
  useEffect(() => {
    if (!token) {
      setPermisos(null);
      setCargandoPermisos(false);
      setErrorPermisos(null);
      return;
    }

    const cargarPermisos = async () => {
      try {
        setCargandoPermisos(true);
        setErrorPermisos(null);

        const respuesta = await apiService.getMisPermisos();
        setPermisos(normalizarPermisos(respuesta));
      } catch (error) {
        console.error('Error al cargar permisos:', error);
        setErrorPermisos(error.message || 'No se pudieron cargar los permisos.');
        setPermisos(null);
      } finally {
        setCargandoPermisos(false);
      }
    };

    cargarPermisos();
  }, [token]);

  const esAdministrador = permisos?.administracion?.habilitada === true;
  const esTI = permisos?.usuario?.departamento?.toLowerCase() === 'ti';

  const modulosVisibles = (permisos?.modulos || []).filter(
    modulo => modulo.habilitado && modulo.acciones?.consultar
  );

  const accesosAdmin = permisos?.administracion?.accesos || [];
  const puedeVerAsistenciasTrabajadores =
    esAdministrador ||
    modulosVisibles.some(m => m.clave === 'asistencias-trabajadores');

  const accionesRegistro = obtenerAcciones(permisos, 'registro');
  const accionesHistorial = obtenerAcciones(permisos, 'historial');
  const accionesSupervision = obtenerAcciones(permisos, 'supervision');
  const accionesReportes = obtenerAcciones(permisos, 'reportes-conductores');

  const accesosDirectos = {
    'admin-permisos': Boolean(esTI),
    qr: Boolean(esAdministrador && accesosAdmin.includes('qr')),
    'asistencias-trabajadores': Boolean(puedeVerAsistenciasTrabajadores),
    'alta-unidad': Boolean(esAdministrador && accesosAdmin.includes('alta-unidad')),
    'alta-ruta': Boolean(esAdministrador && accesosAdmin.includes('alta-ruta')),
    'alta-operador': Boolean(esAdministrador && accesosAdmin.includes('alta-operador')),
    'alta-usuario': Boolean(esAdministrador && accesosAdmin.includes('alta-usuario')),
    'alta-trabajador': Boolean(esAdministrador)
  };

  // EVITAR PERMANECER EN UNA VISTA SIN PERMISOS (sin if)
  useEffect(() => {
    const tienePermiso =
      Boolean(permisos) &&
      (modulosVisibles.some(modulo => modulo.clave === activeTab) ||
        Boolean(accesosDirectos[activeTab]));

    const siguienteTab = tienePermiso ? activeTab : (modulosVisibles[0]?.clave || '');
    permisos && siguienteTab !== activeTab && setActiveTab(siguienteTab);
  }, [permisos, activeTab, esTI, esAdministrador, accesosAdmin, modulosVisibles, puedeVerAsistenciasTrabajadores]);

  // CERRAR DROPDOWN AL HACER CLIC FUERA
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // CERRAR MENÚ HAMBURGUESA AL PASAR A ESCRITORIO
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleSelectTab = (tabKey) => {
    setActiveTab(tabKey);
    setDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  const handleSelectSubmenu = (tabKey) => {
    setActiveTab(tabKey);
    setDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user_data');

    setToken(null);
    setUser({ nombre: '', rol: '' });
    setPermisos(null);
    setMobileMenuOpen(false);
    setActiveTab('registro');
  };

  const modulosConfig = {
    registro: {
      nombre: 'Formulario',
      icono: ClipboardList
    },
    historial: {
      nombre: 'Historial',
      icono: History
    },
    supervision: {
      nombre: 'Supervisión',
      icono: Glasses
    },
    'reportes-conductores': {
      nombre: 'Reportes Unidades',
      icono: ShieldAlert
    }
  };

  const activeSectionLabel =
    modulosConfig[activeTab]?.nombre ||
    (activeTab === 'qr'
      ? 'Generador QR'
      : activeTab === 'asistencias-trabajadores'
        ? 'Asistencias Trabajadores'
        : ADMIN_SUBMENU_LABELS[activeTab] || 'Menú');

  if (tieneParametroUnidad) {
    return (
      <ScanQrUnidadView
        onVolverAlInicio={() => {
          window.location.href = window.location.pathname;
        }}
      />
    );
  }

  if (tieneParametroTrabajador) {
    return (
      <ScanQrTrabajadorView
        onVolverAlInicio={() => {
          window.location.href = window.location.pathname;
        }}
      />
    );
  }

  if (!token) {
    return (
      <LoginView
        onLoginSuccess={(userData, authToken) => {
          setUser(userData);
          setToken(authToken);
        }}
      />
    );
  }

  if (cargandoPermisos) {
    return (
      <div className="app-layout">
        <main className="main-content">
          <p>Cargando módulos y permisos...</p>
        </main>
      </div>
    );
  }

  if (errorPermisos || !permisos) {
    return (
      <div className="app-layout">
        <main className="main-content">
          <h2>No se pudieron cargar tus permisos</h2>
          <p>{errorPermisos || 'No se recibió información de permisos.'}</p>

          <button
            className="nav-item"
            onClick={() => window.location.reload()}
          >
            Reintentar
          </button>

          <button
            className="btn-logout"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            Cerrar sesión
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <header className="topbar">
        <div className="brand-container">
          <div className="brand-icon">
            <Activity size={22} color="#ffffff" />
          </div>

          <div>
            <h1 className="brand-title">Control de Incidencias</h1>
            <span className="brand-subtitle">
              Plataforma Operativa de Gestión
            </span>
          </div>
        </div>

        <div className="user-profile">
          <div className="avatar">
            <User size={18} color="#475569" />
          </div>

          <div className="user-info">
            <span className="user-name">
              {user?.nombre || 'User'}
            </span>

            <span className="user-role">
              {user?.rol || permisos?.usuario?.rol || 'User'}
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="btn-logout"
            title="Cerrar Sesión"
            style={{ cursor: 'pointer' }}
          >
            <LogOut size={16} />
            <span>Salir</span>
          </button>
        </div>
      </header>

      <nav className="nav-bar">
        <div className="nav-container-split">
          <div className="mobile-nav-header">
            <button
              type="button"
              className="hamburger-btn"
              aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(prev => !prev)}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              <span>Menú</span>
            </button>

            <span className="mobile-active-label">{activeSectionLabel}</span>
          </div>

          <div className={`nav-menu-collapsible ${mobileMenuOpen ? 'open' : ''}`}>
            <div className="nav-main-tabs">
              {modulosVisibles.map(modulo => {
                const config = modulosConfig[modulo.clave];
                if (!config) return null;
                const Icono = config.icono;

                return (
                  <button
                    key={modulo.clave}
                    className={`nav-item ${activeTab === modulo.clave ? 'active' : ''}`}
                    onClick={() => handleSelectTab(modulo.clave)}
                  >
                    <Icono size={18} />
                    <span>{config.nombre}</span>
                  </button>
                );
              })}

              {esAdministrador && accesosAdmin.includes('qr') && (
                <button
                  className={`nav-item ${activeTab === 'qr' ? 'active' : ''}`}
                  onClick={() => handleSelectTab('qr')}
                >
                  <QrCode size={18} />
                  <span>Generador QR</span>
                </button>
              )}

              {puedeVerAsistenciasTrabajadores && (
                <button
                  className={`nav-item ${activeTab === 'asistencias-trabajadores' ? 'active' : ''}`}
                  onClick={() => handleSelectTab('asistencias-trabajadores')}
                >
                  <ClipboardCheck size={18} />
                  <span>Asistencias Trabajadores</span>
                </button>
              )}
            </div>

            {esAdministrador && (
              <div className="dropdown-wrapper" ref={dropdownRef}>
                <button
                  type="button"
                  className={`nav-item dropdown-btn ${
                    [
                      'alta-unidad',
                      'alta-ruta',
                      'alta-operador',
                      'alta-usuario',
                      'alta-trabajador',
                      'admin-permisos'
                    ].includes(activeTab) ? 'active' : ''
                  }`}
                  onClick={() => setDropdownOpen(prev => !prev)}
                >
                  <PlusCircle size={18} />
                  <span>Administración / Altas</span>
                  <ChevronDown
                    size={14}
                    className={`chevron ${dropdownOpen ? 'open' : ''}`}
                  />
                </button>

                {dropdownOpen && (
                  <div className="dropdown-menu">
                    {accesosAdmin.includes('alta-unidad') && (
                      <button
                        type="button"
                        className={`dropdown-item ${activeTab === 'alta-unidad' ? 'active' : ''}`}
                        onClick={() => handleSelectSubmenu('alta-unidad')}
                      >
                        <Truck size={16} />
                        <span>Alta de Unidad</span>
                      </button>
                    )}

                    {accesosAdmin.includes('alta-ruta') && (
                      <button
                        type="button"
                        className={`dropdown-item ${activeTab === 'alta-ruta' ? 'active' : ''}`}
                        onClick={() => handleSelectSubmenu('alta-ruta')}
                      >
                        <MapPin size={16} />
                        <span>Alta de Ruta</span>
                      </button>
                    )}

                    {accesosAdmin.includes('alta-operador') && (
                      <button
                        type="button"
                        className={`dropdown-item ${activeTab === 'alta-operador' ? 'active' : ''}`}
                        onClick={() => handleSelectSubmenu('alta-operador')}
                      >
                        <UserPlus size={16} />
                        <span>Alta de Operador</span>
                      </button>
                    )}

                    {accesosAdmin.includes('alta-usuario') && (
                      <button
                        type="button"
                        className={`dropdown-item ${activeTab === 'alta-usuario' ? 'active' : ''}`}
                        onClick={() => handleSelectSubmenu('alta-usuario')}
                      >
                        <Users size={16} />
                        <span>Alta de Usuario</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className={`dropdown-item ${activeTab === 'alta-trabajador' ? 'active' : ''}`}
                      onClick={() => handleSelectSubmenu('alta-trabajador')}
                    >
                      <UserPlus size={16} />
                      <span>Alta de Trabajador</span>
                    </button>

                    {esTI && (
                      <button
                        type="button"
                        className={`dropdown-item ${activeTab === 'admin-permisos' ? 'active' : ''}`}
                        onClick={() => handleSelectSubmenu('admin-permisos')}
                      >
                        <Shield size={16} />
                        <span>Admin. de Permisos</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </nav>

      <main className="main-content">
        {/* FORMULARIO */}
        {activeTab === 'registro' &&
          modulosVisibles.some(m => m.clave === 'registro') && (
            <FormView
              acciones={accionesRegistro}
              puedeCrear={accionesRegistro?.crear}
            />
          )}

        {/* HISTORIAL */}
        {activeTab === 'historial' &&
          modulosVisibles.some(m => m.clave === 'historial') && (
            <HistoryView
              operadores={operadores}
              unidades={unidades}
              rutas={rutas}
              acciones={accionesHistorial}
            />
          )}

        {/* SUPERVISIÓN */}
        {activeTab === 'supervision' &&
          modulosVisibles.some(m => m.clave === 'supervision') && (
            <MonitorAsistenciaUnidadesView
              unidades={unidades}
              rutas={rutas}
              operadores={operadores}
              unidadesActivas={unidadesActivas}
              operadoresActivos={operadoresActivos}
              rutasActivas={rutasActivas}
              acciones={accionesSupervision}
            />
          )}

        {/* REPORTES DE CONDUCTORES */}
        {activeTab === 'reportes-conductores' &&
          modulosVisibles.some(m => m.clave === 'reportes-conductores') && (
            <ReportesConductorView
              unidades={unidades}
              operadores={operadores}
              rutas={rutas}
              unidadesActivas={unidadesActivas}
              operadoresActivos={operadoresActivos}
              rutasActivas={rutasActivas}
              acciones={accionesReportes}
            />
          )}

        {/* GENERADOR QR */}
        {activeTab === 'qr' &&
          esAdministrador &&
          accesosAdmin.includes('qr') && (
            <QrGeneratorView />
          )}

        {/* ASISTENCIAS DE TRABAJADORES */}
        {activeTab === 'asistencias-trabajadores' &&
          puedeVerAsistenciasTrabajadores && (
            <AsistenciasTrabajadoresView />
          )}

        {/* VISTAS ADMINISTRATIVAS Y CATÁLOGOS */}
        {activeTab === 'alta-unidad' &&
          esAdministrador &&
          accesosAdmin.includes('alta-unidad') && (
            <UnitsView onSaved={recargarCatalogos} />
          )}

        {activeTab === 'alta-operador' &&
          esAdministrador &&
          accesosAdmin.includes('alta-operador') && (
            <OperatorsView onSaved={recargarCatalogos} />
          )}

        {activeTab === 'alta-ruta' &&
          esAdministrador &&
          accesosAdmin.includes('alta-ruta') && (
            <RoutesView onSaved={recargarCatalogos} />
          )}

        {activeTab === 'alta-usuario' &&
          esAdministrador &&
          accesosAdmin.includes('alta-usuario') && (
            <UsersView />
          )}

        {activeTab === 'alta-trabajador' &&
          esAdministrador && (
            <TrabajadoresView
              esAdmin={esAdministrador}
              rol={user?.rol || permisos?.usuario?.rol}
              usuario={user}
            />
          )}

        {/* ADMINISTRACIÓN DE PERMISOS */}
        {activeTab === 'admin-permisos' && esTI && (
          <PermisosView />
        )}
      </main>
    </div>
  );
}