# TV4 Finance and Facility Verification Report

This report summarizes the implemented backend, frontend, and CI work for the 14 TV4 issues (`SOMS-44` to `SOMS-57`, GitHub `#49` to `#62`), together with the directly observed build, test, cross-role API, and Playwright UI verification results on branch `TruongPhuc` (synced with `origin/main` at `9f08dc2c47f8ed375c61976e2571ae1cff8d13c8`).

## 1. Issue Summary (`#49` to `#62` / `SOMS-44` to `SOMS-57`)

| Jira | GitHub | Title | Scope / Codes | Primary Implementation Artifacts |
| --- | --- | --- | --- | --- |
| `SOMS-44` | `#49` | Xây dựng bảng điều khiển tài chính và báo cáo | `ACC-02`, `ACC-22` to `ACC-25` | `FinanceController`, `FinanceService`, `FinanceDashboardPage.tsx`, `FinanceReportsPage.tsx` |
| `SOMS-45` | `#50` | Xây dựng chức năng quản lý danh mục và đợt thu | `ACC-03` to `ACC-05`, `ACC-08` to `ACC-09` | `FinanceController`, `FinanceService`, `FeeCategoriesPage.tsx`, `FeeCampaignsPage.tsx`, `NoticesPage.tsx` |
| `SOMS-46` | `#51` | Xây dựng chức năng phân bổ khoản thu và miễn giảm | `ACC-06` to `ACC-07`, `ACC-10` | `FinanceController`, `FinanceService`, `ChargesPage.tsx`, `ExemptionsPage.tsx` |
| `SOMS-47` | `#52` | Xây dựng chức năng ghi nhận và đối soát thanh toán | `ACC-11` to `ACC-14` | `FinanceController`, `FinanceService`, `PaymentsPage.tsx` |
| `SOMS-48` | `#53` | Xây dựng chức năng quản lý công nợ | `ACC-15` to `ACC-17` | `FinanceController`, `FinanceService`, `ChargesPage.tsx` |
| `SOMS-49` | `#54` | Xây dựng chức năng điều chỉnh khoản thu và biên nhận | `ACC-18` to `ACC-21` | `FinanceController`, `FinanceService`, `AdjustmentsPage.tsx`, `PaymentsPage.tsx` |
| `SOMS-50` | `#55` | Xây dựng bảng điều khiển cơ sở vật chất và quản lý phòng học | `FAC-02` to `FAC-03` | `FacilityController`, `FacilityService`, `FacilityDashboardPage.tsx`, `RoomsPage.tsx` |
| `SOMS-51` | `#56` | Xây dựng chức năng quản lý thiết bị và tài sản | `FAC-04` to `FAC-09` | `FacilityController`, `FacilityService`, `AssetsPage.tsx`, `InventoryPage.tsx` |
| `SOMS-52` | `#57` | Xây dựng chức năng quản lý mượn và trả thiết bị | `FAC-10` to `FAC-12` | `FacilityController`, `FacilityService`, `BorrowRequestsPage.tsx` |
| `SOMS-53` | `#58` | Xây dựng chức năng quản lý sự cố và sửa chữa | `FAC-13` to `FAC-19`, `FAC-25` | `FacilityController`, `FacilityService`, `IncidentsAndRepairsPage.tsx` |
| `SOMS-54` | `#59` | Xây dựng chức năng quản lý bảo trì thiết bị | `FAC-20` to `FAC-21` | `FacilityController`, `FacilityService`, `MaintenancePage.tsx` |
| `SOMS-55` | `#60` | Xây dựng chức năng đề xuất mua sắm và báo cáo tài sản | `FAC-22` to `FAC-24`, `FAC-26` to `FAC-27` | `FacilityController`, `FacilityService`, `ProposalsPage.tsx`, `FacilityReportsPage.tsx` |
| `SOMS-56` | `#61` | Tích hợp API tài chính và cơ sở vật chất | Cross-module (`TV1` to `TV5`) | `Tv4Store.cs`, `FinanceController.cs`, `FacilityController.cs`, `FinanceService.cs`, `FacilityService.cs`, `tv4Api.ts` |
| `SOMS-57` | `#62` | Kiểm thử nghiệp vụ tài chính và cơ sở vật chất | Cross-module & E2E QA | `Tv4UnitTests.cs`, `FinanceServiceTests.cs`, `FacilityServiceTests.cs`, `Tv4HttpTests.cs`, `.github/workflows/tv4.yml` |

## 2. Implemented Fixes and Optimizations

### Backend (`backend/`)

- `backend/SOMS.Infrastructure/Services/Tv4Store.cs`: Added `Tv4Session.HasAnyPermission(params string[])` (shared with `RequireAnyPermission`) and `Tv4Session.NotifyUser(Guid, string, string, string, object)`, which inserts into `public.notifications` only when the target `userId` is non-empty and references an active row in `public.profiles`.
- `backend/SOMS.Api/Controllers/FacilityController.cs`: Opened read policies on `GET /api/facility/rooms` (`rooms.manage`, `classes.manage`, `timetables.draft`, `exams.manage`, `academic.manage`, `scheduling.manage`, `operations.view`), `GET /api/facility/dashboard` and `GET /api/facility/stats` (`rooms.manage`, `operations.view`, `analytics.view`, `facilities.approve_purchase`), `GET /api/facility/borrow-requests` (`assets.manage`, `workflow.submit`), and `GET /api/facility/incidents` (`repairs.manage`, `workflow.submit`), while keeping mutations restricted to staff manage permissions.
- `backend/SOMS.Api/Controllers/FinanceController.cs`: Opened read policies on `GET /api/finance/dashboard` and `GET /api/finance/reports` (`finance.manage`, `finance.summary_view`, `operations.view`, `analytics.view`), restricted `POST /api/finance/reports/export` to `finance.manage` and `finance.summary_view`, exposed both `GET /api/finance/fee-assignments` and `GET /api/finance/charges`, and added `parent_children.view` / `student_profile.view` read access on `fee-assignments`, `charges`, `debts`, `payments`, `payment-history`, `receipts/{id}`, and `receipts/{id}/download`.
- `backend/SOMS.Infrastructure/Services/Facility/FacilityService.cs`:
  - Scoped `Loans` (`borrower_user_id = @actor`) and `Incidents` (`reported_by = @actor`) when callers lack `assets.manage` / `repairs.manage`.
  - Added `LEFT JOIN LATERAL` repair enrichment on `Incidents` (`repair_id`, `repair_title`, `repair_status`, `repair_result`, `repair_completed_at`, `handler_name`).
  - Emitted `kind: "facility"` notifications in `Handover`, `Return`, `Handler`, `Progress`, `Finish`, and `DecideProposal`.
  - Replaced per-observation room/asset queries in `Inventory` with batch room validation and batch `FOR UPDATE OF a` asset locking.
- `backend/SOMS.Infrastructure/Services/Finance/FinanceService.cs`:
  - Applied `StudentFinanceOwnerFilter` (`st.user_id = @actor` or verified `student_guardians.can_view_finance`) in `ChargeRows`, `Payments`, and `Receipt` (returning 403 `Tv4ForbiddenException` for unowned or unverified receipts).
  - Emitted `kind: "finance"` notifications in `VerifyPayment` (to verified `can_view_finance` guardians), `DecideExemption`, `DecideAdjustment`, and `ExecuteAdjustment` (to `requester_id`).
  - Replaced per-item validation queries in `Rules` and `Apply` with batch `ANY(@ids)` checks.
- `backend/SOMS.UnitTests/`: Added `[RequirePermission]` matrix `[Theory]` suites, DB fallback / exception mapping / identity boundary `[Fact]` tests in `Tv4UnitTests.cs`, and `[PostgresFact]` cross-module scoping, repair enrichment, notification delivery, and isolated test fixture setup (`CreateIsolatedYearAndClass` in `FinanceServiceTests.cs`; isolated `testYear` / `testClass` in `Tv4HttpTests.cs`).

### Frontend (`frontend/src/`)

- `#55` (`frontend/src/features/facility/pages/RoomsPage.tsx`): Added room status filter buttons (`Tất cả`, `Hoạt động`, `Bảo trì`, `Đóng`) with per-status counts, `Hiển thị X / Y phòng` summary, and filter reset in the empty state.
- `#58` (`frontend/src/services/tv4Api.ts`, `frontend/src/features/facility/pages/IncidentsAndRepairsPage.tsx`): Added `repairId`, `repairTitle`, `repairStatus`, `repairResult`, `repairCompletedAt`, and `handlerName` to `Incident`; added `Phiếu sửa & Phụ trách` column showing linked repair status, handler, result, and completion time, `Xem phiếu` jump action, guarded classify/create-repair actions, `submitting` state, and non-negative cost validation.
- `#59` (`frontend/src/features/facility/pages/MaintenancePage.tsx`): Added `getDueState` (local `YYYY-MM-DD` evaluation for open schedules), alert banner when due/overdue count > 0, quick status/due filters (`Tất cả`, `Đến hạn / Quá hạn`, `Đã lên lịch`, `Đang thực hiện`, `Hoàn thành`) with counts, `Quá hạn` / `Đến hạn` badges, row highlighting, and `saving` / non-negative cost guards.
- Shared UI and remaining TV4 pages (`ui.tsx`, `ProfileModal.tsx`, `facilityRoutes.tsx`, `AssetsPage.tsx`, `InventoryPage.tsx`, `BorrowRequestsPage.tsx`, `ProposalsPage.tsx`, `FacilityReportsPage.tsx`, `FinanceDashboardPage.tsx`, `FeeCategoriesPage.tsx`, `FeeCampaignsPage.tsx`, `ChargesPage.tsx`, `PaymentsPage.tsx`, `ExemptionsPage.tsx`, `NoticesPage.tsx`, `AdjustmentsPage.tsx`, `FinanceReportsPage.tsx`):
  - Added `useToast` timeout cleanup, `Empty` optional `action`, `min-h-[38px]` default button target height, Vietnamese labels for `planned`/`in_progress`/`cancelled`, `noValidate` and `role="status"` in `ProfileModal`.
  - Added filter-reset empty states, inventory session summary counts, date-range (`fromDate <= toDate`), positive integer quantity, non-negative cost, `returnCondition`, and `balance` upper-bound exemption validations, `saving` submit guards, permission-guarded secondary calls, `assets.manage` alignment on facility export, receipt preview modal (`Receipt.snapshot` + `Tải biên nhận PDF`), duplicate-import summary banner, and `>100` row notice on finance reports.

## 3. CI Workflow Configuration (`.github/workflows/tv4.yml`)

- **Workflow**: `TV4 Finance and Facility verification`
- **Triggers**: `workflow_dispatch` and `pull_request` touching `backend/**`, `frontend/**`, or `.github/workflows/tv4.yml`.
- **Database service**: `postgres:17` on port `55432` with `TZ: Asia/Ho_Chi_Minh`.
- **Migration and fixture check**: Creates `soms_tv4_integration` and `tv4_migration_check`; applies `backend/SOMS.UnitTests/Fixtures/tv4_shared_schema.sql`, `backend/SOMS.Infrastructure/Data/Migrations/20261118_tv4_operations.sql`, and `backend/SOMS.Infrastructure/Data/Migrations/20261128_tv4_fk_indexes.sql` against `tv4_migration_check` using `psql -X -v ON_ERROR_STOP=1`.
- **Backend job**: Runs `dotnet build backend/SOMS.sln --nologo` and `dotnet test backend/SOMS.sln --no-build --nologo --filter "FullyQualifiedName~Tv4|FullyQualifiedName~FinanceServiceTests|FullyQualifiedName~FacilityServiceTests"` with `ASPNETCORE_ENVIRONMENT=Testing`, `DOTNET_ENVIRONMENT=Testing`, and `SOMS_TV4_TEST_CONNECTION` pointing to `soms_tv4_integration`.
- **Frontend job**: Runs `npm ci && npm run build` inside `frontend/`.

## 4. Observed Verification Results

### Static Build and Automated Test Counts

| Check | Command | Observed Result | Scope / Notes |
| --- | --- | --- | --- |
| Backend build | `C:/Users/yvii/.dotnet/dotnet.exe build backend/SOMS.sln --nologo` | `0 Error(s), 0 Warning(s)` | Full solution build after final backend edits |
| Backend unit tests (local, no Postgres env var) | `C:/Users/yvii/.dotnet/dotnet.exe test backend/SOMS.sln --nologo --no-build` | `Passed: 164, Failed: 0, Skipped: 24, Total: 188` | 21 TV4 `[PostgresFact]` tests (`11` `FinanceServiceTests`, `7` `FacilityServiceTests`, `3` `Tv4HttpTests`) and 3 academic/tv3 Postgres tests skipped locally without `SOMS_TV4_TEST_CONNECTION` |
| Frontend production build | `npm --prefix frontend run build` | Exit code `0`, `2138 modules transformed`, `built in 5.21s`, `0` TS/Vite errors | Pre-existing esbuild CSS minify warning at `<stdin>:5578:2` and Vite `>500 kB` chunk warnings remain outside TV4 files |

### Live API, Role Matrix, and Playwright Chromium E2E Evidence

Two live verification scripts ran against the local backend (`http://localhost:5062/api`) and Vite frontend (`http://localhost:5173`):

1. **`verify_tv4_audit.py`**: Exit code `0`, `errors: []`, `tv4_console_errors: []`, `failed_api_requests: []`.
   - Cross-role API checks: BGH `GET /api/finance/exemptions`, `adjustments`, `fee-assignments`, `GET /api/facility/proposals` returned `200`; Teacher `GET /api/facility/assets` returned `200`; Accountant `GET /api/finance/exemptions` returned `200`; Facility `POST /api/facility/proposals` returned `201`; BGH `POST /api/facility/proposals/{id}/decision` returned `200` with `Proposal decision note persisted: true` (`created_proposal_id`: `dbcfd5c5-8c63-4ec2-b662-93bd39225090`).
   - Export checks: Finance XLSX `200` (`2281B`), Finance PDF `200` (`28992B`), Facility Inventory XLSX `200` (`2303B`), Facility Maintenance PDF `200` (`29702B`), and Facility Inventory with `fromDate` rejected with `400` (`102B`).
   - UI interactions: `ArrowRight` keyboard tab switching on Accountant and Facility tabs, negative form validation alerts (`"Mã khoản và tên khoản là bắt buộc."`, `"Mã phòng là bắt buộc."`), `Escape` closing modal dialogs, Charges campaign/class filters, Exemptions filter, Facility 6 KPI cards, Vietnamese room types and asset history, Inventory `retired` option, Repair history log buttons/modal, and Mobile `375x812` zero horizontal overflow.

2. **`verify_tv4_issues_all.py`**: Exit code `0`, `errors: []`.
   - **52/52 Cross-Role API Matrix checks passed** across 7 accounts (all `login_status: 200` with `Soms@2026`):
     - Accountant (`ketoan@soms.edu.vn`, `[accountant]`): 12 Finance GETs (`/finance/me`, `dashboard`, `fee-categories`, `fee-campaigns`, `charges`, `fee-assignments`, `debts`, `exemptions`, `adjustments`, `payments`, `bank-transactions`, `reports`) returned `200`; `POST /facility/rooms` returned `403`.
     - Facility (`csvc@soms.edu.vn`, `[facility_staff]`): 14 Facility GETs (`/facility/me`, `dashboard`, `stats`, `rooms`, `assets/categories`, `assets`, `inventory`, `borrow-requests`, `incidents`, `repair-requests`, `repair-history`, `maintenance`, `proposals`, `handlers`) returned `200`; `GET /finance/dashboard` returned `403`.
     - BGH (`bgh@soms.edu.vn`, `[school_management]`): `GET /finance/dashboard`, `/finance/reports`, `/facility/dashboard`, `/facility/stats`, `/facility/proposals`, `/finance/exemptions`, `/finance/adjustments` returned `200`; `POST /facility/rooms` and `POST /finance/fee-categories` returned `403`.
     - Academic (`giaovu@soms.edu.vn`, `[academic_affairs]`): `GET /facility/rooms` returned `200`; `POST /facility/rooms` returned `403`.
     - Teacher (`giaovien@soms.edu.vn`, `[teacher]`): `GET /facility/assets`, `/facility/borrow-requests`, `/facility/incidents` returned `200`; `POST /facility/assets` and `GET /finance/dashboard` returned `403`.
     - Parent (`phuhuynh@soms.edu.vn`, `[parent]`) and Student (`hocsinh@soms.edu.vn`, `[student]`): `GET /finance/charges`, `/finance/debts`, `/finance/payments` returned `200`; `POST /finance/payments` returned `403`.
   - **Playwright Desktop (`1440x900`) and Mobile (`375x812`) Click-Through**:
     - Accountant workspace: Switched between `'Thu học phí Cổng HS/PH'` (`aria-pressed=True`, no overflow; note that legacy non-TV4 `AccountantFeesDashboard` still renders a literal em-dash `U+2014`) and `'Quản lý Tài chính (TV4)'` (`aria-pressed=True`, `#acc-tab-dashboard` visible). All 9 TV4 Accountant tabs (`#acc-tab-dashboard`, `categories`, `campaigns`, `charges`, `payments`, `exemptions`, `notices`, `adjustments`, `reports`) settled with `aria-selected=True` and `scrollW=375, innerW=375, overflow=False` on mobile. `Hồ sơ cá nhân` opened `dialog[open]` and detached on `Escape`.
     - Facility workspace: All 9 TV4 Facility tabs (`#fac-tab-dashboard`, `rooms`, `assets`, `inventory`, `loans`, `repairs`, `maintenance`, `proposals`, `reports`) settled with `aria-selected=True` and `scrollW=375, innerW=375, overflow=False` on mobile. `Hồ sơ cá nhân` opened `dialog[open]` and detached on `Escape`.
     - `#55` Rooms filters: `'Tất cả (6)'` and `'Hoạt động (6)'` displayed `'Hiển thị 6 / 6 phòng'`; `'Bảo trì (0)'` and `'Đóng (0)'` displayed `'Hiển thị 0 / 6 phòng'`; all `aria-pressed=True`.
     - `#58` Repairs (`#fac-tab-repairs`): Table header included `'Phiếu sửa & Phụ trách'`; 3 incident rows rendered (sample row: `'Phiếu sửa E2E 506950 | Hoàn thành | Phụ trách: Bùi Thị Phương Thảo | KQ: Đã thay bóng đèn E2E | Hoàn tất: 14:59:54 24/11/2026'`); sub-tabs `'Lịch sử sửa chữa'` and `'Danh sách sự cố'` switched cleanly.
     - `#59` Maintenance filters: `'Tất cả (4)'` (`Hiển thị 4 / 4 lịch`), `'Đến hạn / Quá hạn (0)'` (`0 / 4`), `'Đã lên lịch (1)'` (`1 / 4`), `'Đang thực hiện (0)'` (`0 / 4`), `'Hoàn thành (3)'` (`3 / 4`); all `aria-pressed=True`.
     - DOM and console checks: `0` em-dash (`U+2014`) characters and `0` `'&amp;'` across all 18 TV4 tabs and modals; `0` page errors, `0` TV4 console errors, `0` failed `/api/` requests (expected localhost Google GSI client-id/initialization messages and external `https://accounts.google.com/gsi/button?...` `403` appeared on `LoginPage`).

## 5. Reproducible Commands

### Backend Build and Unit Tests (No Postgres Required)

```powershell
C:/Users/yvii/.dotnet/dotnet.exe build backend/SOMS.sln --nologo
C:/Users/yvii/.dotnet/dotnet.exe test backend/SOMS.sln --nologo --no-build
```

### Backend Full TV4 Integration Suite (Disposable Loopback Postgres 17 on Port `55432`)

Start an empty PostgreSQL 17 database named `soms_tv4_integration` on `127.0.0.1:55432`, then run:

```powershell
$env:ASPNETCORE_ENVIRONMENT = "Testing"
$env:DOTNET_ENVIRONMENT = "Testing"
$env:ConnectionStrings__DefaultConnection = "Host=127.0.0.1;Port=55432;Database=soms_tv4_integration;Username=postgres;Password=tv4-ci"
$env:SOMS_TV4_TEST_CONNECTION = $env:ConnectionStrings__DefaultConnection
C:/Users/yvii/.dotnet/dotnet.exe build backend/SOMS.sln --nologo
C:/Users/yvii/.dotnet/dotnet.exe test backend/SOMS.sln --no-build --nologo --filter "FullyQualifiedName~Tv4|FullyQualifiedName~FinanceServiceTests|FullyQualifiedName~FacilityServiceTests"
```

### Frontend Build

```powershell
npm --prefix frontend run build
```

### Documentation Compliance Check (Zero Em-Dashes in `backend/docs/`)

```powershell
Select-String -Path "backend\docs\*.md" -Pattern "\u2014"
```
