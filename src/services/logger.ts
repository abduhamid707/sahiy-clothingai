import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

export interface LogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'fatal';
  category: string;
  message: string;
  stack?: string;
  details?: Record<string, any>;
}

const LOG_FILE = `${FileSystem.documentDirectory}app_error_logs.json`;
const MAX_LOG_ENTRIES = 100;

let memoryLogs: LogEntry[] = [];

/** Global error logger & tracking service */
export const Logger = {
  async init() {
    try {
      const info = await FileSystem.getInfoAsync(LOG_FILE);
      if (info.exists) {
        const raw = await FileSystem.readAsStringAsync(LOG_FILE);
        memoryLogs = JSON.parse(raw);
      }
    } catch {
      memoryLogs = [];
    }

    // React Native Global Error Handler
    if (typeof ErrorUtils !== 'undefined' && typeof ErrorUtils.getGlobalHandler === 'function') {
      const defaultHandler = ErrorUtils.getGlobalHandler();
      ErrorUtils.setGlobalHandler((error: any, isFatal?: boolean) => {
        Logger.error('GLOBAL_CRASH', error?.message || 'Unhandled global error', error?.stack, { isFatal });
        if (defaultHandler) {
          defaultHandler(error, isFatal);
        }
      });
    }
  },

  log(level: LogEntry['level'], category: string, message: string, stack?: string, details?: Record<string, any>) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      category,
      message,
      stack,
      details,
    };

    console.log(`[${entry.timestamp}] [${level.toUpperCase()}] [${category}]: ${message}`, details || '');

    memoryLogs.unshift(entry);
    if (memoryLogs.length > MAX_LOG_ENTRIES) {
      memoryLogs = memoryLogs.slice(0, MAX_LOG_ENTRIES);
    }

    // Persist to disk asynchronously
    FileSystem.writeAsStringAsync(LOG_FILE, JSON.stringify(memoryLogs)).catch(() => {});
  },

  info(category: string, message: string, details?: Record<string, any>) {
    Logger.log('info', category, message, undefined, details);
  },

  warn(category: string, message: string, details?: Record<string, any>) {
    Logger.log('warn', category, message, undefined, details);
  },

  error(category: string, message: string, stack?: string, details?: Record<string, any>) {
    Logger.log('error', category, message, stack, details);
  },

  async getLogs(): Promise<LogEntry[]> {
    return memoryLogs;
  },

  async clearLogs() {
    memoryLogs = [];
    await FileSystem.deleteAsync(LOG_FILE, { idempotent: true }).catch(() => {});
  },
};
