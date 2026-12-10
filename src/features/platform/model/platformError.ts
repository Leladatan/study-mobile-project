export type PlatformErrorCode =
  | 'permission'
  | 'blocked'
  | 'services_off'
  | 'operation'
  | 'storage';

export class PlatformError extends Error {
  readonly code: PlatformErrorCode;
  readonly openSettings: boolean;

  constructor(code: PlatformErrorCode, message: string, openSettings = false) {
    super(message);
    this.name = 'PlatformError';
    this.code = code;
    this.openSettings = openSettings;
  }
}

export function isPlatformError(value: unknown): value is PlatformError {
  return value instanceof PlatformError;
}
