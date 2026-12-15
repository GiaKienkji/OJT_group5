export type School = { id: string; name: string };
export type AcademicYear = { id: string; name: string; status: string };
export type Grade = { id: string; gradeNumber: number };
export type ClassInput = {
  code: string;
  name: string;
  academicYearId: string;
  gradeLevelId: string;
  capacity: number | null;
  revision?: number;
};
export type ClassRow = ClassInput & {
  id: string;
  academicYear: string;
  gradeNumber: number;
  status: string;
};
export type ClassPage = { items: ClassRow[]; total: number; pageSize: number };

async function authenticatedResponse(path: string, options: RequestInit = {}, retryRead = false) {
  const headers = new Headers(options.headers);
  const token = localStorage.getItem('soms_access_token');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (options.body) headers.set('Content-Type', 'application/json');

  const request = { ...options, headers };
  let response = await fetch(path, request);
  if (retryRead && [500, 502, 503, 504].includes(response.status)) {
    await response.body?.cancel().catch(() => undefined);
    await new Promise(resolve => setTimeout(resolve, 750));
    options.signal?.throwIfAborted();
    response = await fetch(path, request);
  }
  if (response.ok) return response;
  const problem = await response.json().catch(() => ({}));
  const errors = Object.values(problem.errors ?? {}).flat().join(' ');
  const fallback = response.status === 403 ? 'Bạn không có quyền thực hiện thao tác tại trường này.'
    : response.status === 401 ? 'Phiên đăng nhập đã hết hạn.'
    : `Không tải được dữ liệu (HTTP ${response.status}).`;
  const explanation = [problem.title, problem.detail, problem.message].filter(item => typeof item === 'string' && item).join(' ');
  throw new Error(errors || (response.status < 500 ? explanation : null) || fallback);
}

export async function academicRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  return (await authenticatedResponse(`/api/academic/${path}`, options)).json();
}

export async function academicRead<T>(path: string, { signal }: { signal?: AbortSignal } = {}): Promise<T> {
  return (await authenticatedResponse(`/api/academic/${path}`, { signal }, true)).json();
}

export async function changeAccountPassword(currentPassword: string, newPassword: string) {
  await authenticatedResponse('/api/auth/change-password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) });
}

export function downloadFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function academicDownload(path: string, filename: string) {
  downloadFile(await (await authenticatedResponse(`/api/academic/${path}`)).blob(), filename);
}
export function initialAcademicSemester(semesters: { id: string; academicYearId: string; isCurrent: boolean; startDate: string }[],
  params: URLSearchParams): string {
  const year = params.get('academicYearId');
  const choices = year ? semesters.filter(item => item.academicYearId === year) : semesters;
  const requested = choices.find(item => item.id === params.get('semesterId'));
  const current = choices.filter(item => item.isCurrent);
  if (requested) return requested.id;
  if (current.length === 1) return current[0].id;
  if (year && current.length === 0)
    return [...choices].sort((a, b) => a.startDate.localeCompare(b.startDate) || a.id.localeCompare(b.id))[0]?.id ?? '';
  return '';
}
