/**
 * SecurityService — Autenticación gRQL.
 * Patrón adoptado de Elytrabit / Lusiana: usa workflow_security → signin/signup.
 */
import { workflowJson } from '../api/client';
import { lambdaDecode, DB_LAMBDAS, BASE_URL } from '../api/config';
import { buildMutationRequest } from '../api/workflow.types';

export const SecurityService = {
  async signIn(username: string, password: string): Promise<any> {
    const lambdaId = lambdaDecode('workflow_security_js');
    const request = buildMutationRequest('workflow_security', 'security', 'signin', {
      body: { username, password },
    });
    return workflowJson(request, 'workflow_security_js');
  },

  async signUp(username: string, password: string, passwordConfirmation?: string): Promise<any> {
    const request = buildMutationRequest('workflow_security', 'security', 'signup', {
      body: { username, password, password_confirmation: passwordConfirmation ?? password },
    });
    return workflowJson(request, 'workflow_security_js');
  },

  setToken(token: string): void {
    localStorage.setItem('token', token);
  },

  setLambdaToken(token: string): void {
    localStorage.setItem('lambdaToken', token);
  },

  setUser(user: any): void {
    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
    }
  },

  getUser(): any | null {
    const raw = localStorage.getItem('user');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('lambdaToken');
    localStorage.removeItem('user');
    localStorage.removeItem('owner');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('lambdaToken');
    sessionStorage.removeItem('user');
  },

  getToken(): string | null {
    return localStorage.getItem('token');
  },

  getLambdaToken(): string | null {
    return localStorage.getItem('lambdaToken');
  },

  isTokenExpired(token: string | null): boolean {
    if (!token) return true;
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payload = JSON.parse(atob(padded));
      if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) {
        return true;
      }
      return false;
    } catch {
      return true;
    }
  },

  isAuthenticated(): boolean {
    const token = localStorage.getItem('lambdaToken') || localStorage.getItem('token');
    if (!token) return false;

    if (this.isTokenExpired(token)) {
      this.logout();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('auth:expired'));
      }
      return false;
    }

    return true;
  },
};
