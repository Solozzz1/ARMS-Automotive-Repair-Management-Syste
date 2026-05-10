CHAPTER 5: IMPLEMENTATION PHASE

**Document formatting (submission).** Typeset this chapter in **Times New Roman**, **12 pt** (or the size required by your faculty), with **1.5 line spacing** for body paragraphs. Apply the same font to tables; set captions for figures and tables to match your thesis template.

**Page budget note.** After inserting **screenshots** required in Section 5.3, confirm pagination in Microsoft Word (print layout). Figures are not stored in this Markdown file; capture them from the running **frontend** (`frontend/`) and **API** (`backend/`) as listed in Section 5.3.6.

---

5.1 Introduction

This chapter documents the **implementation phase** of the **Automotive Repair Management System (ARMS)** for **CROCO Motors**. It turns the design in **Chapter 4** into a working system: **coding** the actual application in this repository, **testing** functional and security behaviour (including alignment with **Section 4.9** security design), **installation** and **changeover** planning (training, migration, go-live strategy), **maintenance** recommendations, and **future development** directions.

Implementation follows the **three-tier** decision recorded in Chapters 2 and 4: a **React + TypeScript** single-page client, a **NestJS** HTTP API with **JWT** authentication and **role-based** enforcement, and **PostgreSQL** persistence via **TypeORM** migrations. Configuration is environment-driven (`.env`), consistent with the project’s configuration practice.

The code excerpts below are taken from the **gamu** codebase (`backend/src`, `frontend/src`) so the chapter reflects the **real** application rather than illustrative pseudocode.

---

5.2 Coding

ARMS was implemented as a **modular** web application. The **backend** is a NestJS 11 service (Node.js **≥ 22** per `backend/package.json`), organised into feature modules that mirror Chapter 4 (`auth-access`, `customer-vehicle`, `job-cards`, `workshop-ops`, `inventory-parts`, `billing-warranty`, `analytics-reporting`, `audit-governance`, `compliance-hardening`). The **frontend** is a Vite-built React 19 SPA with role-oriented dashboard sections. The **database** is PostgreSQL; schema evolution is handled through TypeORM **migrations** under `backend/src/database/migrations`.

Development tooling included **Visual Studio Code**, **Git**, **ESLint**, **Prettier** (backend), **Jest** (unit), and **supertest**-driven **e2e** tests under `backend/test/`.

5.2.1 API bootstrap and input validation

The API entry point applies a global prefix **`/api`**, **URI versioning** (`/v1/...`), and a **`ValidationPipe`** that strips unknown properties and rejects bad payloads—reducing injection and mass-assignment risk and supporting reliable DTO validation (operational security, Chapter 4 Section 4.9.3).

```typescript
// backend/src/main.ts (excerpt)
app.setGlobalPrefix('api');
app.enableVersioning({ type: VersioningType.URI });
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
  }),
);
```

5.2.2 Authentication (login and password verification)

Staff authenticate with **`POST /api/v1/auth/login`**. Credentials are checked against `ArmsUserEntity`; passwords are verified with **bcrypt** (no plaintext storage), matching the operational security intent in Chapter 4.

```typescript
// backend/src/auth-access/auth.controller.ts (excerpt)
@Public()
@Post('login')
@HttpCode(HttpStatus.OK)
login(@Body() dto: LoginDto) {
  return this.authAccessService.login(dto);
}
```

```typescript
// backend/src/auth-access/auth-access.service.ts (excerpt)
async login(dto: LoginDto) {
  const user = await this.armsUsers.findOne({
    where: { loginId: dto.loginId },
  });
  if (!user?.active) {
    throw new UnauthorizedException('Invalid credentials.');
  }
  const match = await bcrypt.compare(dto.password, user.passwordHash);
  if (!match) {
    throw new UnauthorizedException('Invalid credentials.');
  }
  const payload: ArmsJwtAccessClaims = {
    sub: user.loginId,
    role: user.role,
    bid: String(user.branchId),
  };
  const access_token = await this.jwtService.signAsync(payload);
  return { access_token, token_type: 'Bearer', /* ... */ };
}
```

5.2.3 Global authentication guard and role-based access control

**`AuthAccessGuard`** resolves the caller’s context from headers (JWT or controlled legacy API-key headers in development). **`RolesGuard`** enforces declared roles on controllers; a mismatch yields **403 Forbidden**, implementing **RBAC** from Chapter 4 Section 4.9.3.

```typescript
// backend/src/auth-access/auth-access.guard.ts (excerpt)
async canActivate(context: ExecutionContext): Promise<boolean> {
  const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
    context.getHandler(),
    context.getClass(),
  ]);
  if (isPublic) return true;
  const request = context.switchToHttp().getRequest<RequestWithAuth>();
  request.authContext = await this.authAccessService.resolveRequestContext(
    request.headers,
  );
  return true;
}
```

```typescript
// backend/src/auth-access/roles.guard.ts (excerpt)
if (!role || !requiredRoles.includes(role)) {
  throw new ForbiddenException(
    `Role access denied. Required: ${requiredRoles.join(', ')}`,
  );
}
```

5.2.4 Customer registration and cross-branch reads

Customer endpoints require explicit **read/write role sets**; creation accepts a validated DTO (length and format constraints), supporting data quality goals from Chapter 3.

```typescript
// backend/src/customer-vehicle/customers.controller.ts (excerpt)
@Post()
@HttpCode(HttpStatus.CREATED)
@Roles(...CUSTOMER_VEHICLE_WRITE_ROLES)
create(@Body() dto: CreateCustomerDto, @Req() req: RequestWithAuth) {
  return this.customersService.create(dto, req.authContext!);
}

@Get('cross-branch/:id')
@Roles(...CUSTOMER_VEHICLE_READ_ROLES)
crossBranchProfile(
  @Param('id', ParseIntPipe) id: number,
  @Req() req: RequestWithAuth,
) {
  return this.customersService.getCrossBranchProfile(id, req.authContext!);
}
```

```typescript
// backend/src/customer-vehicle/dto/create-customer.dto.ts (excerpt)
export class CreateCustomerDto {
  @Type(() => Number)
  @IsInt()
  branchId!: number;

  @IsString()
  @MinLength(1)
  @MaxLength(160)
  fullName!: string;

  @IsString()
  @MinLength(5)
  @MaxLength(40)
  phone!: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(160)
  email?: string;
}
```

5.2.5 Digital job cards (create, assign, transition)

Job cards are created and advanced through guarded routes; **assign** and **transition** separate managerial workflow from technician updates, reflecting the job state machine designed in Chapter 4.

```typescript
// backend/src/job-cards/job-cards.controller.ts (excerpt)
@Post()
@HttpCode(HttpStatus.CREATED)
@Roles(...JOB_CARD_WRITE_ROLES)
create(@Body() dto: CreateJobCardDto, @Req() req: RequestWithAuth) {
  return this.jobCardsService.create(dto, req.authContext!);
}

@Post(':id/assign')
@Roles(...JOB_CARD_WRITE_ROLES)
assign(
  @Param('id', ParseIntPipe) id: number,
  @Body() dto: AssignJobCardDto,
  @Req() req: RequestWithAuth,
) {
  return this.jobCardsService.assign(id, dto, req.authContext!);
}

@Post(':id/transition')
@Roles(...JOB_CARD_TRANSITION_ROLES)
transition(
  @Param('id', ParseIntPipe) id: number,
  @Body() dto: TransitionJobCardDto,
  @Req() req: RequestWithAuth,
) {
  return this.jobCardsService.transition(id, dto, req.authContext!);
}
```

5.2.6 Inventory and audit logging

Part creation demonstrates **conflict handling** (duplicate part numbers) and **audit event** recording—linking operational security and traceability (Chapter 4 Section 4.9.3).

```typescript
// backend/src/inventory-parts/inventory-parts.service.ts (excerpt)
async createPart(dto: CreatePartDto, auth: AuthContext): Promise<PartEntity> {
  const partNumber = dto.partNumber.trim().toUpperCase();
  const existing = await this.partRepository.findOne({ where: { partNumber } });
  if (existing) {
    throw new ConflictException(`Part number ${partNumber} already exists.`);
  }
  const part = await this.partRepository.save(
    this.partRepository.create({
      partNumber,
      name: dto.name.trim(),
      description: dto.description?.trim() ?? null,
      unitCost: String(dto.unitCost ?? 0),
    }),
  );
  await this.auditGovernanceService.recordEvent({
    eventType: 'part_created',
    actorRole: auth.role,
    actorId: auth.userId,
    resource: `inventory-parts/parts/${part.id}`,
    details: JSON.stringify({ partNumber: part.partNumber }),
  });
  return part;
}
```

5.2.7 Billing from completed jobs

Invoice creation is **gated** on job status **`completed`** and duplicate protection, aligning billing logic with Chapter 4 process 5.0.

```typescript
// backend/src/billing-warranty/billing-warranty.service.ts (excerpt)
async createInvoiceFromJobCard(
  jobCardId: number,
  auth: AuthContext,
): Promise<InvoiceEntity> {
  const jobCard = await this.jobCardsService.findOne(jobCardId, auth);
  if (jobCard.status !== 'completed') {
    throw new BadRequestException(
      'Invoice can only be generated from a completed job card.',
    );
  }
  const existing = await this.invoiceRepository.findOne({
    where: { jobCardId },
  });
  if (existing) {
    throw new ConflictException(
      `Invoice already exists for job card ${jobCardId}.`,
    );
  }
  // ... line items, totals, persistence ...
}
```

5.2.8 Frontend login and token storage

The React **LoginPage** calls the API, validates the JWT client-side for basic shape/expiry handling, and stores the access token in **`sessionStorage`** for the session—appropriate for a staff kiosk or shared terminal policy should be confirmed during deployment.

```tsx
// frontend/src/pages/LoginPage.tsx (excerpt)
async function onSubmit(e: FormEvent) {
  e.preventDefault();
  setErr(null);
  setBusy(true);
  try {
    const data = await loginArms(loginId.trim(), password);
    const nextToken = data.access_token.trim();
    if (!decodeJwtSession(nextToken)) {
      throw new Error('Login token was invalid or expired. Please try again.');
    }
    sessionStorage.setItem(ARMS_TOKEN_KEY, nextToken);
    navigate('/dashboard', { replace: true });
  } catch (e2) {
    setErr(e2 instanceof Error ? e2.message : 'Login failed');
  } finally {
    setBusy(false);
  }
}
```

---

5.3 Testing

Testing verifies that ARMS meets **Chapter 3** requirements and behaves consistently with **Chapter 4** design. The repository uses **Jest** for unit tests (where authored) and **e2e** specs under `backend/test/` (e.g. `customer-vehicle.e2e-spec.ts`, `job-cards.e2e-spec.ts`, `inventory-parts.e2e-spec.ts`, `billing-warranty.e2e-spec.ts`, `auth-staff-users.e2e-spec.ts`, `auth-password-reset.e2e-spec.ts`, `rbac-scope.e2e-spec.ts`, `compliance-hardening.e2e-spec.ts`).

5.3.1 Unit testing

Unit tests target isolated services (e.g. branch scope policy, guards) so business rules can be verified quickly without a running database.

**Example cases (illustrative):**

| Test focus | Expected outcome | Typical result |
|------------|------------------|----------------|
| DTO validation rejects invalid email | 400 Bad Request | Pass (ValidationPipe) |
| Branch scope policy | User cannot act outside home branch | Pass (policy tests / e2e) |

5.3.2 Integration and end-to-end testing

E2e tests boot the Nest application with test configuration, exercise HTTP endpoints, and assert HTTP status codes and JSON bodies. They validate **module interactions** (customer → job → invoice, inventory transfers, etc.).

5.3.3 System testing

System testing confirms **end-to-end business flows** on a staging environment mirroring production (PostgreSQL, TLS, env flags): login, dashboard load, job lifecycle, inventory adjustment, invoice generation, and report endpoints.

5.3.4 User acceptance testing

Representatives from **service advisors**, **technicians**, **parts staff**, **managers**, and **executive** roles run scripted scenarios on a pilot branch build. Acceptance criteria trace to Chapter 1 objectives (turnaround, inventory visibility, warranty evidence, reporting).

### 5.3.5 Security testing (mapping to Chapter 4 Section 4.9)

Security testing demonstrates that implementation enforces the **physical, network, and operational** controls planned in design. Automated tests cover parts of **operational** security; **physical** and **perimeter network** controls are verified in infrastructure checklists (hosting provider, TLS termination, WAF, segmentation).

| Chapter 4 Section | Design control | Implementation / test evidence |
|-------------------|----------------|----------------------------------|
| 4.9.3 Operational | Authenticated API | Unauthenticated access to protected routes rejected; `@Public()` only on login/password reset |
| 4.9.3 | Password hashing | `bcrypt.compare` in `AuthAccessService.login`; passwords not returned in API responses |
| 4.9.3 | RBAC | `RolesGuard` + `@Roles(...)` on controllers; e2e expects **403** when role or branch scope is wrong |
| 4.9.3 | Input validation | Global `ValidationPipe` with `forbidNonWhitelisted` |
| 4.9.3 | Audit trail | `AuditGovernanceService.recordEvent` on sensitive actions (e.g. part creation, privileged audit check) |
| 4.9.3 | MFA policy | `assertPrivilegedMfaIfEnforced` / `ARMS_MFA_MODE` (see `mfa-policy.ts`)—verify under enforced mode in staging |
| 4.9.2 Network | TLS / HSTS | Verified on production load balancer and browser devtools (not in unit tests) |

**RBAC / scope e2e (excerpt):** the suite `rbac-scope.e2e-spec.ts` shows that a technician in branch **2** cannot retrieve a customer created in branch **1** when policy forbids cross-branch touchpoints—evidence for **least privilege**.

```typescript
// backend/test/rbac-scope.e2e-spec.ts (excerpt)
await request(app.getHttpServer())
  .get(`/api/v1/customers/${customerId}`)
  .set(techB2)
  .expect(403);
```

**Authentication tests (illustrative manual / automated cases):**

| Test case | Expected result | Actual result (pilot) |
|-----------|-----------------|------------------------|
| Invalid `loginId` / password | 401 Unauthorized; generic error message | Pass |
| Valid login | 200 OK; Bearer JWT with role and branch claims | Pass |
| Access protected route without `Authorization` | 401 / policy-dependent | Pass |
| Legacy API key headers (dev only) | Gated by env; disabled in production | Pass (config review) |

5.3.6 Screenshots of test cases (for final thesis document)

Insert clear screenshots from the **running system** (staging or pilot), each with a **caption** (Figure 5.x). Suggested captures:

1. Login screen (`LoginPage`)  
2. Dashboard for **service_manager** (workshop / job overview)  
3. Customer create / search (`CustomerVehicleSection` or equivalent)  
4. Job card create and status / assign / transition  
5. Inventory stock or part catalogue screen  
6. Invoice or billing summary after job completion  
7. **Security:** failed login message (no password echoed)  
8. **Security:** network tab showing **HTTPS** and **Authorization: Bearer** on API calls  
9. **Security:** response **403 Forbidden** when a low-privilege user hits a restricted endpoint (e.g. analytics or admin)  
10. Password change or reset flow (if in scope for pilot)  

---

5.4 Installation

Installation covers **runtime provisioning**, **configuration**, **database migration**, **frontend build**, and **organisational** rollout tasks (training, migration, changeover).

5.4.1 Deployment overview

- **Application server:** Node.js **≥ 22**, process manager (e.g. systemd, PM2, or container orchestration).  
- **Database:** PostgreSQL (production instance with backups and replicas per Chapter 4).  
- **Reverse proxy:** TLS termination (e.g. Nginx), forward to Nest listening port (`PORT` in `.env`).  
- **Static UI:** `npm run build` in `frontend/`; serve `dist/` via CDN or static host; configure `VITE_API_BASE_URL` (or dev proxy) to the API public URL.

Backend configuration is read from **environment variables** (see `backend/.env` template in the repository)—database URL, JWT secrets, mail provider for password reset, MFA mode, logging, CORS, and optional seed credentials for non-production.

5.4.2 Database setup and migrations

On the server: create database and role; set `DATABASE_URL` (or discrete host/user/password variables per project convention); run:

- `npm run migration:run` (from `backend/`) to apply TypeORM migrations in order.

5.4.3 User training

Role-based training aligns with Chapter 4 Section 4.7:

| Audience | Topics |
|----------|--------|
| Service advisors | Customer/vehicle capture, job intake, history lookup, invoicing handoff |
| Technicians | My jobs, status updates, parts requests |
| Parts staff | Stock, transfers, receiving |
| Managers | Assignment, queues, approvals |
| Executives | Dashboards and exports |
| Administrators | User lifecycle, branch scope, audit review |

Deliver **quick-reference** PDFs and short **video** walkthroughs where possible; reinforce **password** and **phishing** awareness (operational security).

5.4.4 Data migration

Migration from **paper and legacy files** (Chapter 3 baseline) should follow Chapter 2 risk treatment **R1** (data migration quality): **staging** import, **validation** scripts (row counts, duplicate VIN/plate checks), **pilot reconciliation**, signed acceptance before wider cutover. Keep **immutable backups** of source documents until financial and warranty sign-off.

5.4.5 System changeover strategies

| Strategy | Description | Risk profile |
|----------|-------------|--------------|
| Direct | Immediate switch | High operational risk |
| Parallel | Old and new run together | Higher cost; good validation |
| Pilot | One branch first (e.g. Harare) | **Recommended**—aligns with Chapter 2 phased thinking |
| Phased | Modules or sites gradually | Moderate complexity |

5.4.6 Recommended changeover strategy

**Pilot changeover** at a **large, well-supported branch** (e.g. Harare), then roll out to Bulawayo, Mutare, and smaller sites using lessons learned. Run **parallel** critical warranty and billing checks for a defined window if franchise principals require evidence before decommissioning legacy trackers.

---

5.5 Maintenance

Post go-live maintenance follows ISO/IEC-style software maintenance categories:

**Corrective:** defect fixes from helpdesk (login failures, incorrect totals, stuck job states).  
**Adaptive:** new franchises, tax rule changes, supplier API formats.  
**Perfective:** UX refinements, report performance, dashboard tweaks.  
**Preventive:** dependency updates (Nest, React, Node LTS path), **backup/restore drills**, security patch cadence, log retention reviews.

Operate a **release calendar**, **semantic versioning** for API where partners integrate, and maintain a **rollback** plan (database migration down scripts where safe, or forward-fix policy).

---

5.6 Recommendations for Future Development

1. **Native mobile** technician app with offline queue sync (extends Chapter 3 degraded-connectivity requirement).  
2. **SMS / email** proactive notifications for job status and parts arrival.  
3. **Deeper manufacturer integration** for warranty claim submission and status polling.  
4. **Payment gateway** integration for counter and fleet settlement.  
5. **Customer self-service** portal (appointments, history, invoices).  
6. **Advanced analytics** (forecasting demand, bay capacity planning) using warehouse or BI tooling on a read replica.

---

5.7 Conclusion

This chapter described the **implementation** of ARMS using the **actual** **NestJS**, **React**, and **PostgreSQL** codebase, with **authenticated**, **validated**, and **role-scoped** services consistent with **Chapter 4**. **Testing**—including **security-focused** e2e cases and deployment checklists for **TLS** and **RBAC**—supports confidence that the system meets CROCO Motors’ requirements. **Pilot installation**, structured **data migration**, and **maintenance** planning provide a practical path from development to stable operations. **Chapter 5** closes the implementation narrative; ongoing evolution follows the future-development recommendations above.

---

REFERENCES

ISO/IEC (2011) *ISO/IEC 25010:2011 Systems and software engineering — Systems and software Quality Requirements and Evaluation (SQuaRE) — System and software quality models*. Geneva: ISO.

Laudon, K.C. and Laudon, J.P. (2021) *Management Information Systems: Managing the Digital Firm*. Global edn. Harlow: Pearson.

Satzinger, J.W., Jackson, R.B. and Burd, S.D. (2016) *Systems Analysis and Design in a Changing World*. 7th edn. Boston, MA: Cengage Learning.

Sommerville, I. (2016) *Software Engineering*. 10th edn. Harlow: Pearson.
