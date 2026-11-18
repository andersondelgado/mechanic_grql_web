/**
 * Centralized, type-safe configuration module for Vite frontend application.
 * Reads variables injected via import.meta.env (prefixed with VITE_).
 */

interface EnvConfiguration {
  apiUrl: string;
  wsUrl: string;
  lambdaEndpoint: string;
  dbName: string;
  dbLambdas: string;
  defaultOwner: string;
  apiKey: string;
  lambdaCompose: string;
  geminiApiKey: string;
  grqlChatWidgetUrl: string;
  isProduction: boolean;
  isDevelopment: boolean;
}

const metaEnv = (import.meta as any).env || {};

const cleanDomain = String(metaEnv.VITE_API_URL || metaEnv.VITE_BASE_URL || 'https://db-grql.com').replace(/\/+$/, '');
const rawApiKey = metaEnv.VITE_GRQL_API_KEY || '';
const rawDb = metaEnv.VITE_DB_NAME || 'GestionTallerProd';

export const env: EnvConfiguration = {
  apiUrl: metaEnv.VITE_API_URL || metaEnv.VITE_BASE_URL || 'https://db-grql.com',
  wsUrl: metaEnv.VITE_WS_URL || 'wss://db-grql.com',
  lambdaEndpoint: metaEnv.VITE_LAMBDA_ENDPOINT || '',
  dbName: rawDb,
  dbLambdas: metaEnv.VITE_DB_LAMBDAS || 'codeLambdas',
  defaultOwner: metaEnv.VITE_DEFAULT_OWNER || '50735380-0_urbaezmotors',
  apiKey: rawApiKey,
  lambdaCompose: metaEnv.VITE_LAMBDA_COMPOSE || '',
  geminiApiKey: metaEnv.VITE_GEMINI_API_KEY || '',
  grqlChatWidgetUrl: metaEnv.VITE_GRQL_CHAT_WIDGET_URL ||
    `${cleanDomain}/chat-widget.html?api=${encodeURIComponent(cleanDomain + '/api')}&key=${encodeURIComponent(rawApiKey)}&db=${encodeURIComponent(rawDb)}`,
  isProduction: metaEnv.PROD ?? false,
  isDevelopment: metaEnv.DEV ?? true,
};

// Validate critical variables in runtime
if (!env.apiKey && !env.isProduction) {
  console.warn(
    '⚠️ [Config] VITE_GRQL_API_KEY no está definida en las variables de entorno. Las peticiones a la base de datos gRQL podrían fallar.'
  );
}

export default env;
