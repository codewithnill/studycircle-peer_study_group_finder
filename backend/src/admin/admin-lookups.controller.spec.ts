// imports the controller under test.
import { AdminLookupsController } from './admin-lookups.controller';
// imports the service type, so a fake can stand in for it.
import type { AdminLookupsService } from './admin-lookups.service';
// imports the name of the roles mark.
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
// imports the fixed role words.
import { Role } from '../generated/prisma/client';

// unit tests for the subjects and levels controller.
describe('AdminLookupsController', () => {
  // safety: this test fails if someone removes the admin lock.
  it('allows only the admin role', () => {
    expect(Reflect.getMetadata(ROLES_KEY, AdminLookupsController)).toEqual([Role.admin]);
  });

  // safety: the admin id must come from the login, never from the body.
  it('passes the logged-in admin id to the service', () => {
    const service = { createSubject: jest.fn(), updateLevel: jest.fn() };
    const controller = new AdminLookupsController(service as unknown as AdminLookupsService);
    const admin = { userId: 7, role: Role.admin };

    // "void" says that the result is ignored on purpose.
    void controller.createSubject(admin, { name: 'Algebra' });
    void controller.updateLevel(admin, 3, { isActive: false });

    expect(service.createSubject).toHaveBeenCalledWith(7, { name: 'Algebra' });
    expect(service.updateLevel).toHaveBeenCalledWith(7, 3, { isActive: false });
  });
});
