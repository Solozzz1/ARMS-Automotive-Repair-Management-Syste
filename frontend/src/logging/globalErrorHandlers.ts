import { armsLogger } from './armsLogger';

export function installGlobalErrorHandlers(): void {
  window.addEventListener('error', (ev) => {
    armsLogger.error(
      'window.error',
      ev.message,
      ev.filename,
      ev.lineno,
      ev.colno,
      ev.error,
    );
  });

  window.addEventListener('unhandledrejection', (ev) => {
    armsLogger.error('unhandledrejection', ev.reason);
  });
}
