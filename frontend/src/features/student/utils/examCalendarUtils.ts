import { ExamItem } from '../types/student.types';

/**
 * Format a Date object to iCalendar UTC string format: YYYYMMDDTHHMMSSZ
 */
function toIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

/**
 * Generate iCalendar RFC 5545 string for all exams
 */
export function generateIcsCalendar(
  exams: ExamItem[],
  semester: string,
  academicYear: string
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SOMS High School//Exam Schedule//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:Lịch thi ${semester} (${academicYear}) - SOMS`,
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh'
  ];

  exams.forEach((exam) => {
    let startDate: Date;
    if (exam.startsAt) {
      startDate = new Date(exam.startsAt);
    } else {
      // Fallback
      startDate = new Date('2025-11-17T07:30:00');
    }

    // Default duration 45 or 90 minutes
    const durationMin = exam.durationMinutes || (exam.durationFormatted?.includes('90') ? 90 : 45);
    const endDate = new Date(startDate.getTime() + durationMin * 60 * 1000);

    const uid = `exam-${exam.id || exam.subjectCode || Math.random()}@soms.edu.vn`;
    const summary = `Kiểm tra môn ${exam.subjectName} (${exam.examType})`;
    const location = `Phòng ${exam.roomName || 'A203'}, Bàn ${exam.seatNumber || 12} - Trường THPT Chuyên SOMS`;
    const description = `Môn thi: ${exam.subjectName}\\nHình thức: ${exam.examFormat || exam.examType}\\nSBD: ${exam.studentIdNumber || '230145'}\\nThời gian làm bài: ${exam.durationFormatted}\\nCán bộ coi thi: ${exam.invigilator1 || 'Thầy Trần Đức Nam'}\\nVật dụng được mang: ${exam.allowedMaterials || 'Bút viết, compa, thước kẻ, máy tính bỏ túi'}`;

    lines.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${toIcsDate(new Date())}`,
      `DTSTART:${toIcsDate(startDate)}`,
      `DTEND:${toIcsDate(endDate)}`,
      `SUMMARY:${summary}`,
      `LOCATION:${location}`,
      `DESCRIPTION:${description}`,
      'STATUS:CONFIRMED',
      // Alarm 2 hours before
      'BEGIN:VALARM',
      'TRIGGER:-PT2H',
      'ACTION:DISPLAY',
      `DESCRIPTION:Nhắc nhở: Sắp tới giờ kiểm tra môn ${exam.subjectName}`,
      'END:VALARM',
      // Alarm 1 day before
      'BEGIN:VALARM',
      'TRIGGER:-P1D',
      'ACTION:DISPLAY',
      `DESCRIPTION:Nhắc nhở: Ngày mai thi môn ${exam.subjectName}`,
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/**
 * Triggers a browser download of the .ics file
 */
export function downloadIcsFile(
  exams: ExamItem[],
  semester: string,
  academicYear: string
): void {
  const icsData = generateIcsCalendar(exams, semester, academicYear);
  const blob = new Blob([icsData], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeSemester = semester.replace(/\s+/g, '_');
  const safeYear = academicYear.replace(/\s+/g, '').replace(/–/g, '-');
  link.download = `Lich_Thi_${safeSemester}_${safeYear}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Creates a direct Google Calendar add event web URL
 */
export function getGoogleCalendarUrl(exam: ExamItem): string {
  let startDate = exam.startsAt ? new Date(exam.startsAt) : new Date('2025-11-17T07:30:00');
  const durationMin = exam.durationMinutes || (exam.durationFormatted?.includes('90') ? 90 : 45);
  const endDate = new Date(startDate.getTime() + durationMin * 60 * 1000);

  const startIso = startDate.toISOString().replace(/-|:|\.\d\d\d/g, '');
  const endIso = endDate.toISOString().replace(/-|:|\.\d\d\d/g, '');

  const text = encodeURIComponent(`Kiểm tra môn ${exam.subjectName} (${exam.examType})`);
  const details = encodeURIComponent(
    `Môn thi: ${exam.subjectName}\nSBD: ${exam.studentIdNumber || '230145'}\nBàn: ${exam.seatNumber || 12}\nHình thức: ${exam.examFormat || exam.examType}\nThời gian: ${exam.durationFormatted}`
  );
  const location = encodeURIComponent(`Phòng ${exam.roomName || 'A203'} - THPT Chuyên SOMS`);

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${startIso}/${endIso}&details=${details}&location=${location}`;
}
