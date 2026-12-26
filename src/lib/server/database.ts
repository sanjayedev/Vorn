import { DatabaseSync } from "node:sqlite";
import { mkdirSync, chmodSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { randomBytes, createHash, scryptSync, timingSafeEqual } from "node:crypto";
import { applyCommand, CommandError, initialWorkspace, viewFor, type Actor } from "./commands.ts";
import { restoreData } from "../features/workforce/workforce.model.ts";
import type { WorkforceData, LeaveActivity } from "../features/workforce/workforce.types";

const SESSION_SECONDS = 8 * 60 * 60;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const passwordOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
export function hashPassword(password: string) {
    const salt = randomBytes(16).toString("hex");
    return salt + ":" + scryptSync(password, salt, 64, passwordOptions).toString("hex");
}
const dummyHash = "00".repeat(16) + ":" + "00".repeat(64);
function verifyPassword(password: string, stored: string) {
    const [salt, hash] = stored.split(":");
    const expected = Buffer.from(hash, "hex");
    const actual = scryptSync(password, salt, 64, passwordOptions);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
}
const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
export const validPassword = (password: string) => password.length >= 12 && password.length <= 128;
type UserRow = { id: number; email: string; role: "admin" | "employee"; employee_id: number | null; password_hash: string };
const actorOf = (user: UserRow): Actor => ({ id: user.id, email: user.email, role: user.role, employeeId: user.employee_id });

export class Database {
    private db: DatabaseSync;
    readonly demo: boolean;
    constructor(path: string, demo: boolean, bootstrap?: { email: string; password: string }) {
        this.demo = demo;
        if (path !== ":memory:") mkdirSync(dirname(resolve(path)), { recursive: true, mode: 0o700 });
        this.db = new DatabaseSync(path, { timeout: 5000 });
        if (path !== ":memory:") chmodSync(path, 0o600);
        this.db.exec(`
            PRAGMA foreign_keys = ON;
            PRAGMA journal_mode = WAL;
            CREATE TABLE IF NOT EXISTS configuration (id INTEGER PRIMARY KEY CHECK(id = 1), demo INTEGER NOT NULL CHECK(demo IN (0,1))) STRICT;
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE,
                role TEXT NOT NULL CHECK(role IN ('admin','employee')), employee_id INTEGER UNIQUE,
                password_hash TEXT NOT NULL, CHECK((role = 'admin' AND employee_id IS NULL) OR (role = 'employee' AND employee_id IS NOT NULL))
            ) STRICT;
            CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL) STRICT;
            CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
            CREATE TABLE IF NOT EXISTS login_limits (identifier TEXT PRIMARY KEY, count INTEGER NOT NULL, reset_at INTEGER NOT NULL) STRICT;
            CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY CHECK(id = 1), data TEXT NOT NULL, next_id INTEGER NOT NULL) STRICT;
            CREATE TABLE IF NOT EXISTS leave_activity (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                request_id INTEGER NOT NULL,
                employee_id INTEGER NOT NULL,
                event TEXT NOT NULL CHECK(event IN ('submitted','approved','rejected','withdrawn')),
                actor_role TEXT NOT NULL CHECK(actor_role IN ('admin','employee')),
                occurred_at TEXT NOT NULL
            ) STRICT;
        `);
        try { this.transaction(() => {
            this.db.prepare("INSERT OR IGNORE INTO configuration VALUES (1, ?)").run(demo ? 1 : 0);
            const mode = this.db.prepare("SELECT demo FROM configuration WHERE id = 1").get() as {demo:number};
            if (mode.demo !== Number(demo)) throw new Error("Choose a separate database path for demo and real workspaces.");
            this.db.prepare("INSERT OR IGNORE INTO workspace VALUES (1, ?, ?)").run(JSON.stringify(initialWorkspace(demo)), 100);
            if (!this.db.prepare("SELECT 1 FROM users WHERE role = 'admin'").get()) {
                if (demo) {
                    this.insertUser("admin@vorn.test", "VornDemo123!", "admin", null);
                    this.insertUser("arun@vorn.test", "VornDemo123!", "employee", 1);
                } else {
                    if (!bootstrap || !validEmail(bootstrap.email) || !validPassword(bootstrap.password)) throw new Error("Configure VORN_ADMIN_EMAIL and VORN_ADMIN_PASSWORD (12–128 characters) to initialize an empty workspace.");
                    this.insertUser(bootstrap.email.toLowerCase(), bootstrap.password, "admin", null);
                }
            }
        }); } catch (error) { this.db.close(); throw error; }
    }
    close() { this.db.close(); }
    private transaction<T>(fn: () => T): T {
        this.db.exec("BEGIN IMMEDIATE");
        try { const result = fn(); this.db.exec("COMMIT"); return result; }
        catch (error) { this.db.exec("ROLLBACK"); throw error; }
    }
    private insertUser(email: string, password: string, role: Actor["role"], employeeId: number | null) {
        this.db.prepare("INSERT INTO users(email, password_hash, role, employee_id) VALUES(?, ?, ?, ?)").run(email, hashPassword(password), role, employeeId);
    }
    read(): WorkforceData {
        const row = this.db.prepare("SELECT data FROM workspace WHERE id = 1").get() as {data: string};
        return restoreData(row.data);
    }
    view(actor: Actor) { return viewFor(this.read(), actor); }
    leaveActivity(actor: Actor): LeaveActivity[] {
        if (actor.role !== "admin") throw new CommandError("Administrator access required.", 403);
        return this.db.prepare(`SELECT id, request_id AS requestId, employee_id AS employeeId,
            event, actor_role AS actorRole, occurred_at AS occurredAt
            FROM leave_activity ORDER BY id DESC LIMIT 50`).all() as LeaveActivity[];
    }
    snapshot(actor: Actor) {
        return { data: this.view(actor), ...(actor.role === "admin" ? { activity: this.leaveActivity(actor) } : {}) };
    }
    mutate(actor: Actor, command: unknown) {
        return this.transaction(() => {
            const row = this.db.prepare("SELECT data, next_id FROM workspace WHERE id = 1").get() as { data: string; next_id: number };
            const data = restoreData(row.data);
            let next = row.next_id;
            const previousRequests = data.leave.map(item => ({ ...item }));
            const notice = applyCommand(data, actor, command, () => next++);
            // ApplyCommand has validated the shape, permissions and transition.
            const validated = command as import("./commands.ts").Command;
            if (validated.kind === "addLeave" || validated.kind === "decideLeave" || validated.kind === "cancelLeave") {
                const request = validated.kind === "addLeave"
                    ? data.leave.find(item => item.id === next - 1)
                    : previousRequests.find(item => item.id === validated.id);
                const event = validated.kind === "addLeave" ? "submitted"
                    : validated.kind === "cancelLeave" ? "withdrawn" : validated.decision;
                if (!request) throw new Error("Leave transition is missing its record.");
                // No reason, password, email or session token is stored in the timeline.
                this.db.prepare("INSERT INTO leave_activity(request_id,employee_id,event,actor_role,occurred_at) VALUES (?,?,?,?,?)")
                    .run(request.id, request.employeeId, event, actor.role, new Date().toISOString());
            }
            this.db.prepare("UPDATE workspace SET data = ?, next_id = ? WHERE id = 1").run(JSON.stringify(data), next);
            // Remove credentials for deleted employees and revoke inactive employees' sessions.
            const users = this.db.prepare("SELECT id, employee_id FROM users WHERE role = 'employee'").all() as {id: number; employee_id: number}[];
            for (const user of users) {
                const employee = data.employees.find(e => e.id === user.employee_id);
                if (!employee) this.db.prepare("DELETE FROM users WHERE id = ?").run(user.id);
                else if (employee.status === "inactive") this.db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
            }
            return { data: viewFor(data, actor), notice, ...(actor.role === "admin" ? { activity: this.leaveActivity(actor) } : {}) };
        });
    }
    private takeAttempt(identifier: string, limit: number) {
        const now = Date.now();
        this.db.prepare("DELETE FROM login_limits WHERE reset_at < ?").run(now);
        const row = this.db.prepare("SELECT count FROM login_limits WHERE identifier = ?").get(identifier) as { count: number } | undefined;
        if (row && row.count >= limit) throw new CommandError("Too many attempts. Try again in 15 minutes.", 429);
        this.db.prepare("INSERT INTO login_limits VALUES (?, 1, ?) ON CONFLICT(identifier) DO UPDATE SET count = count + 1").run(identifier, now + 900_000);
    }
    login(email: string, password: string, ip: string) {
        email = email.trim().toLowerCase();
        if (!validEmail(email) || password.length > 128 || password.length === 0) return null;
        this.transaction(() => { this.takeAttempt("ip:" + ip, 30); this.takeAttempt("email:" + email, 8); });
        const user = this.db.prepare("SELECT * FROM users WHERE email = ?").get(email) as UserRow | undefined;
        const verified = verifyPassword(password, user?.password_hash ?? dummyHash);
        if (!user || !verified || (user.role === "employee" && !this.read().employees.some(e => e.id === user.employee_id && e.status !== "inactive"))) return null;
        this.db.prepare("DELETE FROM login_limits WHERE identifier = ?").run("email:" + email);
        const token = randomBytes(32).toString("hex");
        this.db.prepare("DELETE FROM sessions WHERE expires <= ?").run(Date.now());
        this.db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(hashToken(token), user.id, Date.now() + SESSION_SECONDS * 1000);
        return { token, actor: actorOf(user), maxAge: SESSION_SECONDS };
    }
    session(token: string | undefined): Actor | null {
        if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
        const user = this.db.prepare("SELECT u.* FROM users u JOIN sessions s ON s.user_id = u.id WHERE s.token_hash = ? AND s.expires > ?").get(hashToken(token), Date.now()) as UserRow | undefined;
        if (!user || (user.role === "employee" && !this.read().employees.some(e => e.id === user.employee_id && e.status !== "inactive"))) return null;
        return actorOf(user);
    }
    logout(token: string | undefined) { if (token) this.db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token)); }
    accounts(actor: Actor) {
        if (actor.role !== "admin") throw new CommandError("Administrator access required.", 403);
        return (this.db.prepare("SELECT id, email, role, employee_id FROM users ORDER BY role, email").all() as UserRow[]).map(actorOf);
    }
    createEmployeeAccount(actor: Actor, email: string, password: string, employeeId: number) {
        if (actor.role !== "admin") throw new CommandError("Administrator access required.", 403);
        email = email.trim().toLowerCase();
        if (!validEmail(email) || !validPassword(password)) throw new CommandError("Use a valid email and a password of 12–128 characters.");
        this.transaction(() => {
            if (!this.read().employees.some(e => e.id === employeeId && e.status !== "inactive")) throw new CommandError("Select an active employee.");
            if (this.db.prepare("SELECT id FROM users WHERE email = ? OR employee_id = ?").get(email, employeeId)) throw new CommandError("This email or employee already has an account.");
            this.insertUser(email, password, "employee", employeeId);
        });
    }
    revokeEmployee(actor: Actor, userId: number) {
        if (actor.role !== "admin") throw new CommandError("Administrator access required.", 403);
        const result = this.db.prepare("DELETE FROM users WHERE id = ? AND role = 'employee'").run(userId);
        if (!result.changes) throw new CommandError("Employee account not found.");
    }
    changePassword(actor: Actor, oldPassword: string, newPassword: string, ip: string) {
        if (oldPassword.length > 128 || !validPassword(newPassword)) throw new CommandError("Use a new password of 12–128 characters.");
        this.transaction(() => { this.takeAttempt("password:" + actor.id, 8); this.takeAttempt("password-ip:" + ip, 30); });
        const user = this.db.prepare("SELECT * FROM users WHERE id = ?").get(actor.id) as UserRow | undefined;
        if (!user || !verifyPassword(oldPassword, user.password_hash)) throw new CommandError("Current password is incorrect.");
        this.transaction(() => {
            this.db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(newPassword), actor.id);
            this.db.prepare("DELETE FROM sessions WHERE user_id = ?").run(actor.id);
            this.db.prepare("DELETE FROM login_limits WHERE identifier = ?").run("password:" + actor.id);
        });
    }
}
