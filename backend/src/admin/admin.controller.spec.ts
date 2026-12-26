// imports the controller under test.
import { AdminController } from './admin.controller';
// imports the service type, so a fake can stand in for it.
import type { AdminService } from './admin.service';
// imports the name of the roles mark, the same one the roles guard reads.
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
// imports the fixed role words.
import { Role } from '../generated/prisma/client';

// unit tests for the admin controller. no server and no database are needed.
describe('AdminController', () => {
  // safety: this test fails if someone removes the admin lock or lets another role in.
  it('allows only the admin role on the whole class', () => {
    expect(Reflect.getMetadata(ROLES_KEY, AdminController)).toEqual([Role.admin]);
  });

  // each route only passes the work to the service.
  it('passes each call to the service', () => {
    // a fake service that remembers its calls.
    const service = { getDashboard: jest.fn(), listUsers: jest.fn(), listGroups: jest.fn() };
    const controller = new AdminController(service as unknown as AdminService);

    // "void" says that the result is ignored on purpose.
    void controller.getDashboard();
    void controller.listUsers({ q: 'a' });
    void controller.listGroups({ subjectId: 1 });

    expect(service.getDashboard).toHaveBeenCalled();
    expect(service.listUsers).toHaveBeenCalledWith({ q: 'a' });
    expect(service.listGroups).toHaveBeenCalledWith({ subjectId: 1 });
  });
});
