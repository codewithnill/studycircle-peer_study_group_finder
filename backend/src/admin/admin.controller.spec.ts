// imports the controller under test.
import { AdminController } from './admin.controller';
// imports the service types, so fakes can stand in for them.
import type { AdminService } from './admin.service';
import type { AdminTrendsService } from './admin-trends.service';
import type { AdminStudentService } from './admin-student.service';
import type { JoinQuestionsService } from '../join-requests/join-questions.service';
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
    const trends = { getTrends: jest.fn() };
    const students = { getStudent: jest.fn(), listStudentGroups: jest.fn() };
    const questions = { listForAdmin: jest.fn() };
    const controller = new AdminController(
      service as unknown as AdminService,
      trends as unknown as AdminTrendsService,
      students as unknown as AdminStudentService,
      questions as unknown as JoinQuestionsService,
    );

    // "void" says that the result is ignored on purpose.
    void controller.getDashboard();
    void controller.listJoinQuestions(12);
    void controller.listUsers({ q: 'a' });
    void controller.listGroups({ subjectId: 1 });
    void controller.getTrends({ range: '3m' });
    void controller.getStudent(7);
    void controller.listStudentGroups(7, { page: 2 });

    expect(service.getDashboard).toHaveBeenCalled();
    expect(questions.listForAdmin).toHaveBeenCalledWith(12);
    expect(trends.getTrends).toHaveBeenCalledWith('3m');
    expect(service.listUsers).toHaveBeenCalledWith({ q: 'a' });
    expect(service.listGroups).toHaveBeenCalledWith({ subjectId: 1 });
    expect(students.getStudent).toHaveBeenCalledWith(7);
    expect(students.listStudentGroups).toHaveBeenCalledWith(7, { page: 2 });
  });
});
