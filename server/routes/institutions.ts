import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query, queryOne, execute, transaction, type Row } from '../db.js';
import { toUser, toProject, PROJECT_SELECT } from '../mappers.js';
import { newId, requireAdmin, requireInstitution, logActivity } from '../auth.js';
import { ah, badRequest, str } from '../http.js';
import { MIN_PASSWORD } from './auth.js';
import type { College, Department } from '../../src/types/index.js';

const LOGIN_ID_RE = /^[A-Z0-9._-]{3,32}$/;

/** Validate a new login ID + password pair; returns an error message or the normalised ID. */
async function checkCredentials(loginIdRaw: unknown, password: unknown): Promise<{ error: string } | { loginId: string }> {
  const loginId = str(loginIdRaw, 64).toUpperCase();
  if (!LOGIN_ID_RE.test(loginId)) {
    return { error: 'Login ID must be 3-32 characters: letters, numbers, dot, dash or underscore.' };
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    return { error: `Password must be at least ${MIN_PASSWORD} characters.` };
  }
  if (await queryOne('SELECT id FROM users WHERE login_id = ?', [loginId])) {
    return { error: `The login ID ${loginId} is already taken.` };
  }
  return { loginId };
}

/** All colleges with their departments. `withAccounts` adds admin-only login details. */
async function listColleges(withAccounts: boolean): Promise<College[]> {
  const colleges = await query<Row>('SELECT id, name FROM colleges ORDER BY name');
  const departments = await query<Row>('SELECT id, college_id, name FROM departments ORDER BY name');

  let accounts: Row[] = [];
  let counts: Row[] = [];
  if (withAccounts) {
    accounts = await query<Row>(
      "SELECT id, login_id, role, status, college_id, department_id FROM users WHERE role IN ('college', 'department')",
    );
    counts = await query<Row>(
      `SELECT college_id, department_id, COUNT(*) AS n FROM users
       WHERE role = 'student' GROUP BY college_id, department_id`,
    );
  }
  const account = (pred: (a: Row) => boolean) => {
    const a = accounts.find(pred);
    return a ? { loginId: a.login_id, accountId: a.id, accountStatus: a.status } : {};
  };

  return colleges.map((c) => {
    const depts: Department[] = departments
      .filter((d) => d.college_id === c.id)
      .map((d) => ({
        id: d.id,
        collegeId: c.id,
        name: d.name,
        ...(withAccounts
          ? {
              ...account((a) => a.role === 'department' && a.department_id === d.id),
              innovatorCount: Number(counts.find((n) => n.department_id === d.id)?.n) || 0,
            }
          : {}),
      }));
    return {
      id: c.id,
      name: c.name,
      departments: depts,
      ...(withAccounts
        ? {
            ...account((a) => a.role === 'college' && a.college_id === c.id),
            innovatorCount: counts
              .filter((n) => n.college_id === c.id)
              .reduce((sum, n) => sum + (Number(n.n) || 0), 0),
          }
        : {}),
    };
  });
}

// ---- Public: the signup form's college / department pickers ---------------------

export const collegesRouter = Router();

collegesRouter.get(
  '/',
  ah(async (_req, res) => {
    res.json(await listColleges(false));
  }),
);

// ---- Admin: create colleges, departments and their logins ------------------------

export const adminInstitutionsRouter = Router();
adminInstitutionsRouter.use(requireAdmin);

adminInstitutionsRouter.get(
  '/colleges',
  ah(async (_req, res) => {
    res.json(await listColleges(true));
  }),
);

adminInstitutionsRouter.post(
  '/colleges',
  ah(async (req, res) => {
    const name = str(req.body?.name, 255);
    if (!name) return badRequest(res, 'College name is required.');
    if (await queryOne('SELECT id FROM colleges WHERE name = ?', [name])) {
      return res.status(409).json({ error: 'A college with this name already exists.' });
    }
    const creds = await checkCredentials(req.body?.loginId, req.body?.password);
    if ('error' in creds) return badRequest(res, creds.error);

    const collegeId = newId('college');
    const hash = await bcrypt.hash(req.body.password, 12);
    await transaction(async (conn) => {
      await conn.execute('INSERT INTO colleges (id, name) VALUES (?, ?)', [collegeId, name]);
      await conn.execute(
        `INSERT INTO users (id, login_id, password_hash, name, college_id, college, role, show_email, show_roll_number)
         VALUES (?, ?, ?, ?, ?, ?, 'college', 0, 0)`,
        [newId('user'), creds.loginId, hash, name, collegeId, name],
      );
    });
    await logActivity(req.user, `Created college: ${name}`, `Login ID ${creds.loginId}`, req.ip);
    res.status(201).json(await listColleges(true));
  }),
);

adminInstitutionsRouter.delete(
  '/colleges/:id',
  ah(async (req, res) => {
    const college = await queryOne<Row>('SELECT id, name FROM colleges WHERE id = ?', [req.params.id]);
    if (!college) return res.status(404).json({ error: 'College not found.' });
    const students = await queryOne<Row>("SELECT COUNT(*) AS n FROM users WHERE college_id = ? AND role = 'student'", [
      college.id,
    ]);
    if (Number(students?.n) > 0) {
      return res.status(409).json({
        error: `${college.name} has ${students!.n} registered innovator(s). Suspend its login instead of deleting it.`,
      });
    }
    await transaction(async (conn) => {
      await conn.execute("DELETE FROM users WHERE college_id = ? AND role IN ('college', 'department')", [college.id]);
      await conn.execute('DELETE FROM colleges WHERE id = ?', [college.id]); // departments cascade
    });
    await logActivity(req.user, `Deleted college: ${college.name}`, '', req.ip);
    res.json(await listColleges(true));
  }),
);

// ---- Departments: shared by the admin and by college logins -----------------------

type Outcome = { status: number; error: string } | null;

/** Create a department and its login under a college. Returns an error outcome, or null on success. */
async function createDepartment(collegeId: string, body: any, req: any): Promise<Outcome> {
  const college = await queryOne<Row>('SELECT id, name FROM colleges WHERE id = ?', [collegeId]);
  if (!college) return { status: 404, error: 'College not found.' };
  const name = str(body?.name, 150);
  if (!name) return { status: 400, error: 'Department name is required.' };
  if (await queryOne('SELECT id FROM departments WHERE college_id = ? AND name = ?', [college.id, name])) {
    return { status: 409, error: `${college.name} already has a ${name} department.` };
  }
  const creds = await checkCredentials(body?.loginId, body?.password);
  if ('error' in creds) return { status: 400, error: creds.error };

  const departmentId = newId('dept');
  const hash = await bcrypt.hash(body.password, 12);
  await transaction(async (conn) => {
    await conn.execute('INSERT INTO departments (id, college_id, name) VALUES (?, ?, ?)', [departmentId, college.id, name]);
    await conn.execute(
      `INSERT INTO users (id, login_id, password_hash, name, college_id, department_id, college, department, role,
         show_email, show_roll_number)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'department', 0, 0)`,
      [newId('user'), creds.loginId, hash, `${name}, ${college.name}`, college.id, departmentId, college.name, name],
    );
  });
  await logActivity(req.user, `Created department: ${name} (${college.name})`, `Login ID ${creds.loginId}`, req.ip);
  return null;
}

/**
 * Delete a department and its login, if no innovators are registered under it.
 * onlyCollegeId limits the delete to one college (for college logins).
 */
async function deleteDepartment(departmentId: string, req: any, onlyCollegeId?: string): Promise<Outcome> {
  const dept = await queryOne<Row>(
    'SELECT d.id, d.name, d.college_id, c.name AS college_name FROM departments d JOIN colleges c ON c.id = d.college_id WHERE d.id = ?',
    [departmentId],
  );
  // A department of another college looks the same as a missing one
  if (!dept || (onlyCollegeId !== undefined && dept.college_id !== onlyCollegeId)) {
    return { status: 404, error: 'Department not found.' };
  }
  const students = await queryOne<Row>("SELECT COUNT(*) AS n FROM users WHERE department_id = ? AND role = 'student'", [
    dept.id,
  ]);
  if (Number(students?.n) > 0) {
    return {
      status: 409,
      error: `${dept.name} has ${students!.n} registered innovator(s). Suspend its login instead of deleting it.`,
    };
  }
  await transaction(async (conn) => {
    await conn.execute("DELETE FROM users WHERE department_id = ? AND role = 'department'", [dept.id]);
    await conn.execute('DELETE FROM departments WHERE id = ?', [dept.id]);
  });
  await logActivity(req.user, `Deleted department: ${dept.name} (${dept.college_name})`, '', req.ip);
  return null;
}

adminInstitutionsRouter.post(
  '/colleges/:id/departments',
  ah(async (req, res) => {
    const failed = await createDepartment(req.params.id, req.body, req);
    if (failed) return res.status(failed.status).json({ error: failed.error });
    res.status(201).json(await listColleges(true));
  }),
);

adminInstitutionsRouter.delete(
  '/departments/:id',
  ah(async (req, res) => {
    const failed = await deleteDepartment(req.params.id, req);
    if (failed) return res.status(failed.status).json({ error: failed.error });
    res.json(await listColleges(true));
  }),
);

// Admin resets any account's password (there is no email-based reset)
adminInstitutionsRouter.put(
  '/users/:id/password',
  ah(async (req, res) => {
    const password = req.body?.password;
    if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
      return badRequest(res, `Password must be at least ${MIN_PASSWORD} characters.`);
    }
    const target = await queryOne<Row>('SELECT id, name FROM users WHERE id = ?', [req.params.id]);
    if (!target) return res.status(404).json({ error: 'User not found.' });
    await execute('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(password, 12), target.id]);
    await logActivity(req.user, `Reset password for ${target.name}`, '', req.ip);
    res.json({ ok: true });
  }),
);

// ---- College / department logins: read-only view of their own institution --------

export const institutionRouter = Router();
institutionRouter.use(requireInstitution);

institutionRouter.get(
  '/overview',
  ah(async (req, res) => {
    const u = req.user!;
    const scopeCol = u.role === 'college' ? 'college_id' : 'department_id';
    const scopeId = u.role === 'college' ? u.collegeId : u.departmentId;
    if (!scopeId) return res.status(409).json({ error: 'This login is not linked to a college or department.' });

    const college = await queryOne<Row>('SELECT id, name FROM colleges WHERE id = ?', [u.collegeId]);
    const department = u.departmentId
      ? await queryOne<Row>('SELECT id, name FROM departments WHERE id = ?', [u.departmentId])
      : undefined;

    const innovators = await query<Row>(
      `SELECT * FROM users WHERE role = 'student' AND ${scopeCol} = ? ORDER BY created_at DESC`,
      [scopeId],
    );
    // Drafts stay private to their authors
    const projects = await query<Row>(
      `${PROJECT_SELECT} WHERE u.${scopeCol} = ? AND p.status <> 'draft' ORDER BY p.created_at DESC`,
      [scopeId],
    );

    res.json({
      college: college ? { id: college.id, name: college.name } : null,
      department: department ? { id: department.id, name: department.name } : null,
      innovators: innovators.map(toUser),
      projects: projects.map((r) => toProject(r, u)),
    });
  }),
);

// ---- College logins: manage the departments of their own college -----------------
// The college always comes from the signed-in account, never from the request.

/** The signed-in college's id, or sends 403/409 and returns null. */
function ownCollegeId(req: any, res: any): string | null {
  if (req.user?.role !== 'college') {
    res.status(403).json({ error: 'Only a college login can manage departments.' });
    return null;
  }
  if (!req.user.collegeId) {
    res.status(409).json({ error: 'This login is not linked to a college.' });
    return null;
  }
  return req.user.collegeId;
}

const ownDepartments = async (collegeId: string): Promise<Department[]> =>
  (await listColleges(true)).find((c) => c.id === collegeId)?.departments ?? [];

institutionRouter.get(
  '/departments',
  ah(async (req, res) => {
    const collegeId = ownCollegeId(req, res);
    if (!collegeId) return;
    res.json(await ownDepartments(collegeId));
  }),
);

institutionRouter.post(
  '/departments',
  ah(async (req, res) => {
    const collegeId = ownCollegeId(req, res);
    if (!collegeId) return;
    const failed = await createDepartment(collegeId, req.body, req);
    if (failed) return res.status(failed.status).json({ error: failed.error });
    res.status(201).json(await ownDepartments(collegeId));
  }),
);

institutionRouter.delete(
  '/departments/:id',
  ah(async (req, res) => {
    const collegeId = ownCollegeId(req, res);
    if (!collegeId) return;
    const failed = await deleteDepartment(req.params.id, req, collegeId);
    if (failed) return res.status(failed.status).json({ error: failed.error });
    res.json(await ownDepartments(collegeId));
  }),
);
