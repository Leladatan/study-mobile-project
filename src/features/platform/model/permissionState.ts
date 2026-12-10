export type AccessState = 'undetermined' | 'granted' | 'limited' | 'denied' | 'blocked';

export type PermissionShape = {
  granted: boolean;
  canAskAgain: boolean;
  status: string;
  accessPrivileges?: 'all' | 'limited' | 'none';
  iosStatus?: number;
};

const IOS_PROVISIONAL = 3;
const IOS_EPHEMERAL = 4;

export function toAccessState(permission: PermissionShape): AccessState {
  if (permission.granted) {
    return permission.accessPrivileges === 'limited' ? 'limited' : 'granted';
  }

  if (permission.iosStatus === IOS_PROVISIONAL || permission.iosStatus === IOS_EPHEMERAL) {
    return 'limited';
  }

  if (permission.status === 'undetermined') return 'undetermined';

  return permission.canAskAgain ? 'denied' : 'blocked';
}

export function isAccessGranted(state: AccessState): boolean {
  return state === 'granted' || state === 'limited';
}

export function canRequestAccess(state: AccessState): boolean {
  return state === 'undetermined' || state === 'denied';
}
