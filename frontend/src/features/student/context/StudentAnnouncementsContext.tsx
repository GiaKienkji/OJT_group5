import React, { createContext, useContext, useState, useEffect } from 'react';
import { AnnouncementItem } from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface StudentAnnouncementsContextType {
  announcements: AnnouncementItem[];
  unreadCount: number;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  toggleBookmark: (id: string) => Promise<boolean>;
  acknowledgeAnnouncement: (id: string) => Promise<boolean>;
  submitRsvp: (id: string, rsvpData: NonNullable<AnnouncementItem['rsvpData']>) => Promise<void>;
  isLoading: boolean;
}

const StudentAnnouncementsContext = createContext<StudentAnnouncementsContextType | undefined>(undefined);

export const StudentAnnouncementsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setFailed(false);
    studentApi.getAnnouncements().then(items => {
      if (active) setAnnouncements(items);
    }).catch(() => {
      if (active) setFailed(true);
    }).finally(() => {
      if (active) setIsLoading(false);
    });
    return () => { active = false; };
  }, [attempt]);

  const unreadCount = announcements.filter(item => !item.isRead).length;
  const save = async (id: string, action: Promise<boolean>, patch: Partial<AnnouncementItem>) => {
    if (!await action.catch(() => false)) {
      window.alert('Không thể lưu trạng thái thông báo.');
      return false;
    }
    setAnnouncements(items => items.map(item => item.id === id ? { ...item, ...patch } : item));
    return true;
  };
  const markAsRead = async (id: string) => {
    await save(id, studentApi.markAnnouncementAsRead(id), { isRead: true });
  };
  const markAllAsRead = async () => {
    for (const item of announcements.filter(item => !item.isRead)) {
      if (!await save(item.id, studentApi.markAnnouncementAsRead(item.id), { isRead: true })) break;
    }
  };
  const toggleBookmark = async (id: string) => {
    const isBookmarked = !announcements.find(item => item.id === id)?.isBookmarked;
    return save(id, studentApi.bookmarkAnnouncement(id, isBookmarked), { isBookmarked });
  };
  const acknowledgeAnnouncement = async (id: string) =>
    save(id, studentApi.acknowledgeAnnouncement(id), { isAcknowledged: true, isRead: true });

  const submitRsvp = async (id: string, rsvpData: NonNullable<AnnouncementItem['rsvpData']>) => {
    setAnnouncements((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              isRsvpSubmitted: true,
              rsvpData,
              isRead: true
            }
          : item
      )
    );
  };

  return (
    <StudentAnnouncementsContext.Provider
      value={{
        announcements,
        unreadCount,
        markAsRead,
        markAllAsRead,
        toggleBookmark,
        acknowledgeAnnouncement,
        submitRsvp,
        isLoading
      }}
    >
      {failed && <div role="alert">Không thể tải thông báo. <button onClick={() => setAttempt(n => n + 1)}>Thử lại</button></div>}
      {children}
    </StudentAnnouncementsContext.Provider>
  );
};

export const useStudentAnnouncements = () => {
  const context = useContext(StudentAnnouncementsContext);
  if (!context) {
    throw new Error('useStudentAnnouncements must be used within a StudentAnnouncementsProvider');
  }
  return context;
};
