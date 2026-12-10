# Hướng dẫn sử dụng Giao diện & Thành phần Dùng chung (SOMS-69)

Tài liệu này quy định cách sử dụng bộ thành phần giao diện dùng chung trong `frontend/src/components/shared/` để toàn bộ các phân hệ (`Admin`, `Academic`, `Teacher`, `Accountant`, `Facility`, `Management`, `Student`, `Parent`) thống nhất về bố cục, trải nghiệm lỗi/tải dữ liệu, responsive và điều hướng theo quyền.

## 1. Import tập trung

Mọi module có thể import trực tiếp từ barrel export:

```tsx
import {
  DashboardLayout,
  ConfirmationModal,
  EmptyState,
  Forbidden403Page,
  StatusAlert,
  LoadingState,
  FormField,
  FilterBar,
  DataTable,
  RoleGuard,
} from '@/components/shared'; // hoặc đường dẫn tương đối tới src/components/shared
```

## 2. Danh mục thành phần & cách dùng

### 2.1. `FormField` — Biểu mẫu nhất quán
Chuẩn hóa nhãn (`label`), dấu bắt buộc (`*`), gợi ý (`helperText`) và thông báo lỗi (`error` với `role="alert"`).

```tsx
<FormField
  label="Tiêu đề thông báo"
  htmlFor="notice-title"
  required
  error={errors.title}
  helperText="Tối đa 300 ký tự"
>
  <input id="notice-title" value={title} onChange={(e) => setTitle(e.target.value)} />
</FormField>
```

### 2.2. `FilterBar` — Tìm kiếm & lọc responsive
Tự xếp dọc trên mobile và tự bọc hàng ngang trên `md+`; tự hiện nút **Đặt lại** khi có bộ lọc đang kích hoạt.

```tsx
<FilterBar
  searchValue={search}
  onSearchChange={setSearch}
  searchPlaceholder="Tìm theo mã hoặc tên..."
  filters={[
    {
      id: 'status-filter',
      label: 'Trạng thái',
      value: status,
      onChange: setStatus,
      options: [
        { label: 'Tất cả trạng thái', value: 'all' },
        { label: 'Đã duyệt', value: 'approved' },
      ],
    },
  ]}
  onReset={() => {
    setSearch('');
    setStatus('all');
  }}
/>
```

### 2.3. `DataTable` — Bảng dữ liệu chuẩn hóa
Hỗ trợ cuộn ngang (`overflow-x-auto`) cho màn hình nhỏ, tích hợp sẵn `LoadingState` (skeleton), `StatusAlert` (lỗi + nút thử lại) và trạng thái rỗng.

```tsx
<DataTable
  columns={[
    { key: 'code', header: 'Mã', render: (row) => row.code },
    { key: 'title', header: 'Tiêu đề', render: (row) => row.title },
  ]}
  data={rows}
  rowKey={(row) => row.id}
  loading={isLoading}
  error={errorMessage}
  onRetry={reload}
/>
```

### 2.4. `StatusAlert` & `LoadingState`
- `StatusAlert`: 4 biến thể `error` | `success` | `warning` | `info`, hỗ trợ `onRetry` và `onDismiss`.
- `LoadingState`: 2 biến thể `spinner` (mặc định) và `skeleton` (dùng cho bảng/danh sách).

### 2.5. `RoleGuard` — Điều hướng theo quyền phía UI

```tsx
<RoleGuard
  allowedRoles={['parent']}
  targetPortal="Cổng Phụ huynh"
  requiredRoleName="Phụ huynh"
>
  <ParentFeesPage />
</RoleGuard>
```

> **Nguyên tắc bảo mật bắt buộc:** `RoleGuard` và ẩn/hiện menu điều hướng chỉ phục vụ trải nghiệm người dùng (UX), **tuyệt đối KHÔNG thay thế kiểm tra quyền ở Backend API** (`[Authorize(Roles = ...)]`, kiểm tra liên kết dữ liệu học sinh/phụ huynh và phạm vi lớp/tổ bộ môn).

## 3. Quy chuẩn Responsive
- Mobile (`< 640px`): thanh lọc và hành động xếp dọc; bảng dữ liệu nằm trong vùng cuộn ngang `overflow-x-auto`.
- Tablet (`640px – 1024px`) & Desktop (`>= 1024px`): tự động mở rộng đa cột, sidebar thu gọn/mở rộng qua `DashboardLayout`.

## 4. Kiểm tra kỹ thuật có thể tái hiện
Chạy lệnh sau tại thư mục gốc dự án để xác minh toàn bộ kiểu TypeScript và bundle production:

```bash
npm --prefix frontend run build
```
