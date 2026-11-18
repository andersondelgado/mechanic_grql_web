import React, { useState } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/use-auth";
import GeminiCopilotDrawer from "../components/ai/GeminiCopilotDrawer";
import CurrencySelector from "../components/currency/CurrencySelector";
import { LOGO_TALLER_360_DATA_URL } from "../utils/logoBase64";
import { useCompany } from "../context/CompanyContext";
import GrqlChatWidget from "../components/chat/GrqlChatWidget";
import { useGrqlPush } from "../hooks/use-grql-push";

interface MenuItem {
  name: string;
  path: string;
  icon: string;
  /** Si se define, el ítem abre el panel de IA en lugar de navegar a una ruta. */
  action?: "copilot";
}

interface MenuGroup {
  label: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    label: "Dashboard",
    items: [
      { name: "Dashboard", path: "/", icon: "fas fa-tachometer-alt" }
    ]
  },
  {
    label: "Taller",
    items: [
      { name: "Clientes", path: "/clientes", icon: "fas fa-users" },
      { name: "Proveedores", path: "/proveedores", icon: "fas fa-building" },
      { name: "Vehículos", path: "/vehiculos", icon: "fas fa-car" },
      { name: "Fichas de Recepción", path: "/recepciones", icon: "fas fa-clipboard-list" },
      { name: "Historial Cliente", path: "/historial", icon: "fas fa-history" },
      { name: "Presupuestos", path: "/cotizaciones", icon: "fas fa-file-invoice" },
      { name: "Repuestos", path: "/repuestos", icon: "fas fa-cog" },
      { name: "Notas de Entrega", path: "/notas-entrega", icon: "fas fa-receipt" },
      { name: "Tarjetas de Revisión", path: "/tarjetas-revision", icon: "fas fa-clipboard-check" },
      { name: "Compras Pendientes", path: "/compras-pendientes", icon: "fas fa-box-open" },
    ]
  },
  {
    label: "Finanzas",
    items: [
      { name: "Ingresos & Gastos", path: "/transacciones", icon: "fas fa-chart-line" },
      { name: "Métodos de Pago & Monedas", path: "/metodos-pago", icon: "fas fa-money-bill-transfer" },
      { name: "Cuentas por Cobrar", path: "/cuentas-cobrar", icon: "fas fa-file-invoice-dollar" },
      { name: "Cuentas por Pagar", path: "/cuentas-pagar", icon: "fas fa-file-export" },
    ]
  },
  {
    label: "Latonería",
    items: [
      { name: "Materiales", path: "/materiales", icon: "fas fa-paint-roller" },
      { name: "Órdenes de Latonería", path: "/ordenes", icon: "fas fa-wrench" },
    ]
  },
  {
    label: "Peritajes",
    items: [
      { name: "Listado de Peritajes", path: "/peritajes", icon: "fas fa-search-dollar" },
    ]
  },
  {
    label: "IA Generativa",
    items: [
      { name: "Copiloto Gemini", path: "#copilot", icon: "fas fa-brain", action: "copilot" },
    ]
  },
  {
    label: "RRHH",
    items: [
      { name: "Empleados", path: "/empleados", icon: "fas fa-id-badge" },
      { name: "Contratos de Trabajo", path: "/contratos", icon: "fas fa-file-contract" },
      { name: "Comunicaciones", path: "/comunicaciones", icon: "fas fa-bullhorn" },
    ]
  },
  {
    label: "Reportes",
    items: [
      { name: "Reportes", path: "/reportes", icon: "fas fa-chart-bar" },
      { name: "Backup", path: "/backup", icon: "fas fa-download" },
    ]
  },
  {
    label: "Seguridad & Config",
    items: [
      { name: "Configuración del Taller", path: "/configuracion", icon: "fas fa-building-shield" },
      { name: "Usuarios", path: "/usuarios", icon: "fas fa-user-shield" }
    ]
  }
];

const routeInfo: Record<string, { title: string; subtitle: string }> = {
  "/": { title: "Dashboard", subtitle: "Resumen de operaciones en tiempo real" },
  "/clientes": { title: "Clientes", subtitle: "Gestión de clientes registrados" },
  "/proveedores": { title: "Proveedores", subtitle: "Proveedores y distribuidores" },
  "/vehiculos": { title: "Vehículos", subtitle: "Parque automotriz registrado" },
  "/recepciones": { title: "Fichas de Recepción", subtitle: "Fichas de ingreso de vehículos" },
  "/historial": { title: "Historial del Cliente", subtitle: "Historial de reparaciones realizadas" },
  "/cotizaciones": { title: "Presupuestos", subtitle: "Presupuestos y cotizaciones" },
  "/repuestos": { title: "Catálogo de Repuestos", subtitle: "Catálogo de repuestos y refacciones" },
  "/notas-entrega": { title: "Notas de Entrega", subtitle: "Notas de entrega de vehículos" },
  "/tarjetas-revision": { title: "Tarjetas de Revisión", subtitle: "Tarjetas de revisión técnica" },
  "/compras-pendientes": { title: "Compras Pendientes", subtitle: "Órdenes de compra pendientes" },
  "/transacciones": { title: "Ingresos & Gastos", subtitle: "Ingresos y gastos mensuales" },
  "/metodos-pago": { title: "Métodos de Pago & Multimoneda", subtitle: "Gestión de cuentas bancarias, Zelle, Pago Móvil, Binance USDT y tasas de cambio" },
  "/cuentas-cobrar": { title: "Cuentas por Cobrar", subtitle: "Cuentas por cobrar del sistema" },
  "/cuentas-pagar": { title: "Cuentas por Pagar", subtitle: "Cuentas por pagar del sistema" },
  "/materiales": { title: "Materiales - Latonería y Pintura", subtitle: "Materiales para latonería y pintura" },
  "/ordenes": { title: "Órdenes de Latonería", subtitle: "Seguimiento y órdenes de trabajo" },
  "/peritajes": { title: "Peritajes de Vehículos", subtitle: "Inspección y evaluación de vehículos con IA" },
  "/peritajes/nuevo": { title: "Nuevo Peritaje", subtitle: "Grabación y análisis multimodal de video" },
  "/empleados": { title: "Empleados / RRHH", subtitle: "Personal y recursos humanos" },
  "/contratos": { title: "Contratos de Trabajo", subtitle: "Contratos y acuerdos laborales" },
  "/comunicaciones": { title: "Comunicaciones Internas", subtitle: "Memorandos y circulares de personal" },
  "/reportes": { title: "Reportes", subtitle: "Reportes y estadísticas" },
  "/backup": { title: "Backup y Restauración", subtitle: "Gestión de copias de seguridad" },
  "/configuracion": { title: "Configuración del Taller & Marca", subtitle: "Personalización de identidad comercial, datos fiscales, contacto y membretes PDF" },
  "/usuarios": { title: "Control de Acceso", subtitle: "Gestión de usuarios y seguridad del sistema" },
};

export default function Dashboard() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { company } = useCompany();
  useGrqlPush();
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);

  const currentPath = location.pathname;
  const isPeritajeForm = currentPath.startsWith("/peritajes/");
  const infoKey = isPeritajeForm && currentPath !== "/peritajes" ? "/peritajes/nuevo" : currentPath;
  const currentInfo = routeInfo[infoKey] || { title: "Taller 360 Garage", subtitle: "Sistema Integral gRQL" };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.documentElement.classList.toggle("dark", !darkMode);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setSidebarOpen(false)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm"></div>
          <div className="absolute inset-y-0 left-0 w-72 bg-secondary text-white shadow-xl overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 p-4 border-b border-gray-700 bg-secondary/80">
              <img src={company.logoDataUrl || LOGO_TALLER_360_DATA_URL} alt={company.commercialName} className="w-10 h-10 object-contain bg-white rounded-xl p-1 shadow-md border border-white/15 shrink-0" />
              <div className="min-w-0 flex-1">
                <h2 className="font-bold text-base leading-tight truncate">{company.commercialName}</h2>
                <p className="text-xs text-gray-400 truncate">{company.legalName}</p>
              </div>
            </div>
            <nav className="p-2 space-y-1">
              {menuGroups.map((group) => (
                <div key={group.label} className="mb-5">
                  <p className="text-xs font-semibold text-gray-500 uppercase px-3 py-1">{group.label}</p>
                  {group.items.map((item) => {
                    if (item.action === "copilot") {
                      return (
                        <button
                          key={item.name}
                          onClick={() => {
                            setCopilotOpen(true);
                            setSidebarOpen(false);
                          }}
                          className="w-full flex items-center gap-3 mx-1 my-0.5 px-3 py-2.5 rounded-xl transition-all duration-200 text-gray-300 hover:bg-gray-800 text-left"
                        >
                          <i className={`${item.icon} w-5 text-center text-purple-400`}></i>
                          <span>{item.name}</span>
                        </button>
                      );
                    }
                    const isActive = location.pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-3 mx-1 my-0.5 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                          isActive ? "bg-primary/20 text-primary font-medium" : "text-gray-300 hover:bg-gray-800"
                        }`}
                      >
                        <i className={`${item.icon} w-5 text-center`}></i>
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:z-30 bg-secondary text-white lg:overflow-y-auto border-r border-gray-800">
        <div className="flex items-center gap-3 px-4 py-4 border-b border-gray-700 bg-secondary/80">
          <img src={company.logoDataUrl || LOGO_TALLER_360_DATA_URL} alt={company.commercialName} className="w-11 h-11 object-contain bg-white rounded-xl p-1 shadow-md border border-white/15 shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="font-bold text-base leading-tight truncate" title={company.commercialName}>{company.commercialName}</h1>
            <p className="text-[11px] text-gray-400 truncate" title={company.legalName}>{company.legalName}</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto py-4">
          {menuGroups.map((group) => (
            <div key={group.label} className="mb-6">
              <p className="text-xs font-semibold text-gray-500 uppercase px-4 py-2">{group.label}</p>
              {group.items.map((item) => {
                if (item.action === "copilot") {
                  return (
                    <button
                      key={item.name}
                      onClick={() => setCopilotOpen(true)}
                      className="w-full flex items-center gap-3 mx-2 my-1 px-3 py-2.5 rounded-xl transition-all duration-200 text-gray-300 hover:bg-gray-800 text-left"
                    >
                      <i className={`${item.icon} w-5 text-center text-sm text-purple-400`}></i>
                      <span className="text-sm">{item.name}</span>
                    </button>
                  );
                }
                const isActive = location.pathname === item.path || 
                  (item.path !== "/" && location.pathname.startsWith(item.path));
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 mx-2 my-1 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                      isActive ? "bg-primary/20 text-primary font-semibold" : "text-gray-300 hover:bg-gray-800"
                    }`}
                  >
                    <i className={`${item.icon} w-5 text-center text-sm`}></i>
                    <span className="text-sm">{item.name}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-700">
          <div className="flex items-center gap-3 text-sm p-2 hover:bg-gray-800 rounded-xl transition">
            <i className="fas fa-user-circle text-2xl text-primary"></i>
            <div className="truncate">
              <p className="font-medium text-white truncate">{user?.username || "Administrador"}</p>
              <p className="text-xs text-gray-400 truncate">{user?.email || "admin@taller360.com"}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 lg:ml-64 flex flex-col h-full overflow-hidden min-w-0">
        {/* Top Header */}
        <header className="bg-white shadow-soft border-b border-gray-100 px-3 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-2 sm:gap-4 z-10 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 flex-1">
            <button 
              onClick={() => setSidebarOpen(true)} 
              className="lg:hidden p-2 hover:bg-gray-100 rounded-xl transition shrink-0"
            >
              <i className="fas fa-bars text-gray-600"></i>
            </button>
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-xl font-bold text-secondary truncate">{currentInfo.title}</h2>
              <p className="text-xs text-gray-500 mt-0.5 truncate hidden sm:block">{currentInfo.subtitle}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              onClick={() => setCopilotOpen(true)}
              className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-2 rounded-xl bg-purple-50 text-purple-600 hover:bg-purple-100 transition text-xs sm:text-sm font-semibold shrink-0"
              title="Abrir Copiloto Gemini"
            >
              <i className="fas fa-brain"></i>
              <span className="hidden xl:inline">Copiloto Gemini</span>
            </button>

            {/* Selector de Multimoneda */}
            <CurrencySelector />

            <button 
              onClick={toggleDarkMode}
              className="p-2 sm:p-2.5 hover:bg-gray-100 rounded-xl transition text-gray-600 shrink-0" 
              title="Cambiar Tema"
            >
              <i className={darkMode ? "fas fa-sun text-yellow-500" : "fas fa-moon"}></i>
            </button>

            {/* Profile Dropdown */}
            <div className="relative shrink-0">
              <button 
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 p-1.5 sm:p-2 hover:bg-gray-100 rounded-xl transition"
              >
                <div className="w-8 h-8 bg-gradient-to-r from-primary to-blue-600 text-white rounded-full flex items-center justify-center font-bold text-xs shrink-0">
                  {user?.username ? user.username.slice(0, 2).toUpperCase() : "AD"}
                </div>
                <span className="hidden md:block font-medium text-sm text-secondary max-w-[110px] truncate">{user?.username || "Admin"}</span>
                <i className="fas fa-chevron-down text-xs text-gray-400"></i>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-gray-100 rounded-2xl shadow-strong z-20 py-2 animate-fadeIn">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-xs text-gray-400 font-semibold uppercase">Cuenta</p>
                    <p className="text-sm font-bold text-secondary truncate">{user?.username || "Admin"}</p>
                  </div>
                  <Link 
                    to="/configuracion" 
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                  >
                    <i className="fas fa-building-shield text-primary text-xs"></i> Configuración del Taller
                  </Link>
                  <Link 
                    to="/usuarios" 
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition"
                  >
                    <i className="fas fa-user text-primary text-xs"></i> Perfil & Accesos
                  </Link>
                  <hr className="my-1 border-gray-100" />
                  <button 
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition font-semibold"
                  >
                    <i className="fas fa-sign-out-alt text-xs"></i> Cerrar Sesión
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Outlet */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          <Outlet />
        </div>
      </main>

      {/* Copiloto Gemini (IA Generativa) */}
      <GeminiCopilotDrawer open={copilotOpen} onClose={() => setCopilotOpen(false)} />

      {/* Chat Transversal gRQL Live Floating Widget */}
      <GrqlChatWidget />
    </div>
  );
}
