import React, { useState, useEffect } from 'react';
import { Bell, Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { financeApi, FeeCampaign, Notice } from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Field, Textarea, Select,
  fmtDateTime, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

export const NoticesPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('finance.manage');
  const [campaigns, setCampaigns] = useState<FeeCampaign[]>([]);
  const [campaignId, setCampaignId] = useState('');
  const [list, setList] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');

  const { toast, showToast, clearToast } = useToast();

  const loadReqId = React.useRef(0);

  const loadCampaigns = async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const cs = await financeApi.getFeeCampaigns();
      setCampaigns(cs);
      if (cs.length > 0) setCampaignId((prev) => prev || cs[0].id);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không tải chiến dịch');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadNotices = async (id: string) => {
    const reqId = ++loadReqId.current;
    if (!id) { setList([]); return; }
    try {
      const rows = await financeApi.getNotices(id);
      if (loadReqId.current === reqId) setList(rows);
    } catch (e: unknown) {
      if (loadReqId.current === reqId) showToast(e instanceof Error ? e.message : 'Không tải thông báo', 'error');
    }
  };

  useEffect(() => { loadNotices(campaignId); }, [campaignId]);

  if (!canManage) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền quản lý thông báo.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải thông báo..." />;
  if (error) return <ErrorBox message={error} onRetry={loadCampaigns} />;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignId) { setFormError('Vui lòng chọn chiến dịch trước khi soạn thông báo.'); return; }
    if (!title.trim() || !message.trim()) { setFormError('Tiêu đề và nội dung thông báo là bắt buộc.'); return; }
    setFormError('');
    setSaving(true);
    try {
      await financeApi.createNotice(campaignId, { title: title.trim(), message: message.trim() });
      setOpen(false); setTitle(''); setMessage('');
      await loadNotices(campaignId);
      showToast('Đã tạo thông báo.');
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Tạo thông báo thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async (n: Notice) => {
    setSendingId(n.id);
    try {
      const res = await financeApi.sendNotice(n.id);
      await loadNotices(campaignId);
      showToast(`Đã gửi tới ${res.recipientCount} phụ huynh.`);
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Gửi thông báo thất bại.', 'error');
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div>
      <PageHeader
        title="Thông báo Học phí"
        subtitle="Soạn và gửi thông báo thu phí tới phụ huynh theo chiến dịch"
        icon={<Bell className="w-6 h-6" />}
        action={
          canManage && (
            <PrimaryButton onClick={() => { setTitle(''); setMessage(''); setFormError(''); setOpen(true); }}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Soạn thông báo
            </PrimaryButton>
          )
        }
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      <Card>
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold text-slate-900">Chiến dịch</h3>
          <Select aria-label="Chọn chiến dịch thông báo" value={campaignId} onChange={(e) => setCampaignId(e.target.value)} className="w-full sm:w-72">
            <option value="">Chọn chiến dịch</option>
            {campaigns.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </Select>
        </div>
        {list.length === 0 ? (
          <Empty text="Chưa có thông báo cho chiến dịch này." hint="Nhấn 'Soạn thông báo' để tạo thông báo học phí gửi phụ huynh." />
        ) : (
          <TableWrap label="Danh sách thông báo học phí">
            <table className="min-w-full border-separate border-spacing-0">
              <thead className="bg-slate-50">
                <tr><Th>Tiêu đề</Th><Th>Nội dung</Th><Th>Ngày tạo</Th><Th>Trạng thái</Th><Th>Hành động</Th></tr>
              </thead>
              <tbody>
                {list.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50">
                    <Td className="font-semibold text-slate-900">{n.title}</Td>
                    <Td className="max-w-md whitespace-normal break-words">{n.message}</Td>
                    <Td className="tabular-nums whitespace-nowrap">{fmtDateTime(n.createdAt)}</Td>
                    <Td><Badge tone={n.sentAt ? 'green' : 'amber'}>{n.sentAt ? 'Đã gửi' : 'Nháp'}</Badge></Td>
                    <Td>
                      {!n.sentAt && canManage && (
                        <SecondaryButton size="sm" disabled={sendingId === n.id} onClick={() => handleSend(n)}>
                          {sendingId === n.id ? 'Đang gửi...' : 'Gửi thông báo'}
                        </SecondaryButton>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      <Modal title="Soạn thông báo" onClose={() => setOpen(false)} open={open}>
        <form noValidate onSubmit={handleCreate} className="space-y-4">
          {formError && <ErrorBox message={formError} />}
          <Field label="Tiêu đề" required>
            <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} required />
          </Field>
          <Field label="Nội dung" required>
            <Textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} required />
          </Field>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>{saving ? 'Đang tạo...' : 'Tạo thông báo'}</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
