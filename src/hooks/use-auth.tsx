import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { SecurityService } from "../services/security.service";
import { API_BASE, DB_LAMBDAS, lambdaDecode } from "../api/config";
import { apiClient } from "../api/client";
import { AuthUser, Workshop } from "../types/entities";

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  assignedWorkshops: Workshop[];
  activeWorkshop: Workshop | null;
  selectWorkshop: (workshop: Workshop) => void;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [assignedWorkshops, setAssignedWorkshops] = useState<Workshop[]>([]);
  const [activeWorkshop, setActiveWorkshop] = useState<Workshop | null>(null);

  useEffect(() => {
    const storedToken = localStorage.getItem("lambdaToken") || localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");
    const storedWorkshops = localStorage.getItem("assigned_workshops");
    const storedActiveWorkshop = localStorage.getItem("active_workshop");
    if (storedToken && SecurityService.isTokenExpired(storedToken)) {
      SecurityService.logout();
      localStorage.removeItem("assigned_workshops");
      localStorage.removeItem("active_workshop");
      setToken(null);
      setUser(null);
    } else if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        if (storedWorkshops) setAssignedWorkshops(JSON.parse(storedWorkshops));
        if (storedActiveWorkshop) setActiveWorkshop(JSON.parse(storedActiveWorkshop));
      } catch (e) {
        localStorage.removeItem("user");
      }
    }
    setLoading(false);

    const handleAuthExpired = () => {
      setUser(null);
      setToken(null);
      setAssignedWorkshops([]);
      setActiveWorkshop(null);
      if (window.location.hash !== "#/login") {
        window.location.hash = "#/login";
      }
    };

    window.addEventListener("auth:expired", handleAuthExpired);
    return () => {
      window.removeEventListener("auth:expired", handleAuthExpired);
    };
  }, []);

  const selectWorkshop = (workshop: Workshop) => {
    setActiveWorkshop(workshop);
    localStorage.setItem("active_workshop", JSON.stringify(workshop));
  };

  const login = async (username: string, password: string) => {
    setLoading(true);
    try {
      const lambdaId = lambdaDecode("workflow_security_js");
      const url = `${API_BASE}/lambdas-json-run-node?db=${DB_LAMBDAS}&table=lambda&id=${lambdaId}&format=json`;
      console.log(url);
      const payload = {
        request: {
          flows: [{
            name: "workflow_security",
            description: "workflow_security",
            steps: [{
              name: "security",
              type: "function",
              functionName: "security",
              actions: [{
                name: "signin",
                type: "api",
                action: "mutation",
                params: { body: { username, password } }
              }]
            }]
          }]
        }
      };

      // Save request to localStorage to persist across page reload
      localStorage.setItem("last_login_request", JSON.stringify({ url, payload }));

      const response = await apiClient.post(url, payload);

      const data = response.data;
      console.log(data);

      // Save response to localStorage to persist across page reload
      localStorage.setItem("last_login_response", JSON.stringify(response));

      const signinData = data?.security?.signin;

      if (signinData?.token) {
        const t: string = signinData.token;

        // Decode JWT to extract inner lambdaToken & role
        let userId = "";
        let jwtRole = "admin";
        try {
          const payloadPart = t.split('.')[1];
          const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
          const decodedJSON = JSON.parse(atob(base64));
          userId = decodedJSON.userId || "";
          jwtRole = decodedJSON.role || jwtRole;
        } catch (e) {
          console.error("Error decoding JWT payload:", e);
        }

        const resolvedRole = String(signinData.role || signinData.user?.role || jwtRole || "admin").toLowerCase();
        const workshopsList: Workshop[] = Array.isArray(signinData.assignedWorkshops) ? signinData.assignedWorkshops : [];

        const userObj: AuthUser = {
          id: userId || "admin",
          email: username,
          username: username,
          nombre: username.split('@')[0],
          rol: resolvedRole,
          owner: localStorage.getItem("owner") || "default"
        };

        setUser(userObj);
        setToken(t);
        setAssignedWorkshops(workshopsList);
        localStorage.setItem("lambdaToken", t);
        localStorage.setItem("token", t);
        localStorage.setItem("user", JSON.stringify(userObj));
        localStorage.setItem("assigned_workshops", JSON.stringify(workshopsList));

        if (workshopsList.length > 0) {
          const prevRaw = localStorage.getItem("active_workshop");
          let selected = workshopsList[0];
          if (prevRaw) {
            try {
              const prev = JSON.parse(prevRaw);
              const prevId = prev?.workshop_id || prev?.id;
              const match = workshopsList.find((w) => (w.workshop_id || w.id) === prevId);
              if (match) selected = match;
            } catch { }
          }
          selectWorkshop(selected);
        } else {
          setActiveWorkshop(null);
          localStorage.removeItem("active_workshop");
        }
      } else {
        throw new Error(data?.error ?? "Login fallido: estructura de respuesta inválida");
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    SecurityService.logout();
    localStorage.removeItem("assigned_workshops");
    localStorage.removeItem("active_workshop");
    setUser(null);
    setToken(null);
    setAssignedWorkshops([]);
    setActiveWorkshop(null);
    if (window.location.hash !== "#/login") {
      window.location.hash = "#/login";
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, assignedWorkshops, activeWorkshop, selectWorkshop, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

export function RequireAuth({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center">Cargando...</div>;
  }

  if (!user) {
    if (window.location.hash !== "#/login") {
      window.location.hash = "#/login";
    }
    return null;
  }

  return children;
}
