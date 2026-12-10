import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  canRequestAccess,
  isAccessGranted,
  toAccessState,
  type PermissionShape,
} from './permissionState';

function permission(overrides: Partial<PermissionShape>): PermissionShape {
  return {
    granted: false,
    canAskAgain: true,
    status: 'denied',
    ...overrides,
  };
}

describe('permissionState', () => {
  it('granted и limited различаются', () => {
    assert.equal(toAccessState(permission({ granted: true, status: 'granted' })), 'granted');
    assert.equal(
      toAccessState(
        permission({ granted: true, status: 'granted', accessPrivileges: 'limited' }),
      ),
      'limited',
    );
  });

  it('временный доступ iOS считается ограниченным', () => {
    assert.equal(toAccessState(permission({ iosStatus: 3 })), 'limited');
    assert.equal(toAccessState(permission({ iosStatus: 4 })), 'limited');
  });

  it('undetermined, denied и blocked не путаются', () => {
    assert.equal(toAccessState(permission({ status: 'undetermined' })), 'undetermined');
    assert.equal(toAccessState(permission({ canAskAgain: true })), 'denied');
    assert.equal(toAccessState(permission({ canAskAgain: false })), 'blocked');
  });

  it('запрос возможен только для undetermined и denied', () => {
    assert.equal(canRequestAccess('undetermined'), true);
    assert.equal(canRequestAccess('denied'), true);
    assert.equal(canRequestAccess('blocked'), false);
    assert.equal(canRequestAccess('granted'), false);
    assert.equal(canRequestAccess('limited'), false);
  });

  it('ограниченный доступ считается выданным', () => {
    assert.equal(isAccessGranted('granted'), true);
    assert.equal(isAccessGranted('limited'), true);
    assert.equal(isAccessGranted('denied'), false);
  });
});
