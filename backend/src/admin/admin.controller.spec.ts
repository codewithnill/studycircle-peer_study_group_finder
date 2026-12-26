// imports the controller under test.
import { AdminController } from './admin.controller';
// imports the name of the roles mark, the same one the roles guard reads.
import { ROLES_KEY } from '../auth/decorators/roles.decorator';
// imports the fixed role words from the generated client.
import { Role } from '../generated/prisma/client';

// unit tests for the admin controller. no server and no database are needed.
// describe, it and expect are jest tools. they are available without an import.
describe('AdminController', () => {
  // safety: this test fails if someone removes the admin lock or lets another role in.
  it('allows only the admin role on the whole class', () => {
    // reads the mark that @Roles() put on the class.
    const roles = Reflect.getMetadata(ROLES_KEY, AdminController);

    expect(roles).toEqual([Role.admin]);
  });

  // the route gives the small fixed reply.
  it('gives the dashboard reply', () => {
    // the controller has no services yet, so it can be created directly.
    const controller = new AdminController();

    expect(controller.getDashboard()).toEqual({ area: 'admin' });
  });
});
