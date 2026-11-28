import type {
  ClassGroup,
  DayOfWeek,
  ScheduleConstraints,
  ScheduleSlot,
  Teacher,
} from '../types/school.ts';

export const DAYS: DayOfWeek[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

export const PERIODS = [
  { index: 0, label: 'Sesi 1', timeRange: '07.15 – 08.45' },
  { index: 1, label: 'Sesi 2', timeRange: '08.45 – 10.15' },
  { index: 2, label: 'Sesi 3', timeRange: '10.35 – 12.05' },
  { index: 3, label: 'Sesi 4', timeRange: '12.50 – 14.10' },
  { index: 4, label: 'Sesi 5', timeRange: '14.10 – 15.20' },
];

export const CLASS_GROUPS: ClassGroup[] = [
  'X MIPA 1',
  'XI MIPA 1',
  'XI IPS 1',
  'XII MIPA 1',
];

const EXACT_SUBJECTS = new Set(['Matematika', 'Fisika', 'Kimia', 'Biologi']);

const SUBJECT_ROOM_MAP: Record<string, string> = {
  Fisika: 'Lab Fisika',
  Kimia: 'Lab Kimia',
  Biologi: 'Lab Biologi',
  'Bahasa Inggris': 'Lab Bahasa',
};

const SHARED_LABS = new Set(Object.values(SUBJECT_ROOM_MAP));

const CLASS_DEFAULT_ROOM: Record<ClassGroup, string> = {
  'X MIPA 1': 'Ruang A-101',
  'XI MIPA 1': 'Ruang B-201',
  'XI IPS 1': 'Ruang B-204',
  'XII MIPA 1': 'Ruang C-301',
};

function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface ScheduleGenerationResult {
  slots: ScheduleSlot[];
  teacherConflicts: number;
  roomConflicts: number;
  morningExactRate: number;
  generatedAt: string;
}

export function auditScheduleSlots(slots: ScheduleSlot[]): ScheduleGenerationResult {
  const teacherCheck = new Set<string>();
  const roomCheck = new Set<string>();
  let teacherConflicts = 0;
  let roomConflicts = 0;
  let morningSlots = 0;
  let morningExactSlots = 0;

  for (const s of slots) {
    const tKey = `${s.day}|${s.periodIndex}|${s.teacherId}`;
    const rKey = `${s.day}|${s.periodIndex}|${s.room}`;
    if (teacherCheck.has(tKey)) teacherConflicts++;
    teacherCheck.add(tKey);
    if (roomCheck.has(rKey)) roomConflicts++;
    roomCheck.add(rKey);

    if (s.periodIndex <= 1) {
      morningSlots++;
      if (EXACT_SUBJECTS.has(s.subject)) morningExactSlots++;
    }
  }

  const formattedTime = new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return {
    slots,
    teacherConflicts,
    roomConflicts,
    morningExactRate: morningSlots > 0 ? Math.round((morningExactSlots / morningSlots) * 100) : 0,
    generatedAt: formattedTime,
  };
}

export interface SlotSwapValidation {
  ok: boolean;
  reason?: string;
  result?: ScheduleGenerationResult;
}

/**
 * Swaps two slots within the same class after validating zero teacher and shared-lab conflicts
 * against all other classes on the target day & period.
 */
export function validateAndSwapScheduleSlots(
  slots: ScheduleSlot[],
  slotAId: string,
  slotBId: string
): SlotSwapValidation {
  if (slotAId === slotBId) {
    return { ok: false, reason: 'Pilih dua sesi berbeda untuk ditukar.' };
  }

  const slotA = slots.find((s) => s.id === slotAId);
  const slotB = slots.find((s) => s.id === slotBId);
  if (!slotA || !slotB) {
    return { ok: false, reason: 'Slot jadwal tidak ditemukan.' };
  }
  if (slotA.classGroup !== slotB.classGroup) {
    return { ok: false, reason: 'Penukaran manual hanya berlaku dalam kelas yang sama.' };
  }

  // Check if moving A's teacher/lab into B's (day, periodIndex) conflicts with other classes
  for (const other of slots) {
    if (other.id === slotA.id || other.id === slotB.id) continue;

    // Target time of A becomes B's time
    if (other.day === slotB.day && other.periodIndex === slotB.periodIndex) {
      if (other.teacherId === slotA.teacherId) {
        return {
          ok: false,
          reason: `Bentrok guru: ${slotA.teacherName} sedang mengajar kelas ${other.classGroup} pada ${slotB.day} (${slotB.timeRange}).`,
        };
      }
      if (SHARED_LABS.has(slotA.room) && other.room === slotA.room) {
        return {
          ok: false,
          reason: `Bentrok ruang: ${slotA.room} sedang dipakai kelas ${other.classGroup} pada ${slotB.day} (${slotB.timeRange}).`,
        };
      }
    }

    // Target time of B becomes A's time
    if (other.day === slotA.day && other.periodIndex === slotA.periodIndex) {
      if (other.teacherId === slotB.teacherId) {
        return {
          ok: false,
          reason: `Bentrok guru: ${slotB.teacherName} sedang mengajar kelas ${other.classGroup} pada ${slotA.day} (${slotA.timeRange}).`,
        };
      }
      if (SHARED_LABS.has(slotB.room) && other.room === slotB.room) {
        return {
          ok: false,
          reason: `Bentrok ruang: ${slotB.room} sedang dipakai kelas ${other.classGroup} pada ${slotA.day} (${slotA.timeRange}).`,
        };
      }
    }
  }

  const swappedSlots = slots.map((s) => {
    if (s.id === slotA.id) {
      return {
        ...s,
        subject: slotB.subject,
        teacherId: slotB.teacherId,
        teacherName: slotB.teacherName,
        room: slotB.room,
      };
    }
    if (s.id === slotB.id) {
      return {
        ...s,
        subject: slotA.subject,
        teacherId: slotA.teacherId,
        teacherName: slotA.teacherName,
        room: slotA.room,
      };
    }
    return s;
  });

  return {
    ok: true,
    result: auditScheduleSlots(swappedSlots),
  };
}

/**
 * Conflict-free deterministic class schedule generator.
 */
export function generateConflictFreeSchedule(
  teachers: Teacher[],
  constraints: ScheduleConstraints,
  seed: number = Date.now()
): ScheduleGenerationResult {
  const rand = seededRandom(seed);

  const teacherBySubject = new Map<string, Teacher>();
  teachers.forEach((t) => {
    if (!teacherBySubject.has(t.subject)) {
      teacherBySubject.set(t.subject, t);
    }
  });

  const curriculumByClass: Record<ClassGroup, string[]> = {
    'X MIPA 1': [
      'Matematika', 'Matematika', 'Matematika',
      'Fisika', 'Fisika', 'Fisika',
      'Kimia', 'Kimia', 'Kimia',
      'Biologi', 'Biologi', 'Biologi',
      'Bahasa Indonesia', 'Bahasa Indonesia', 'Bahasa Indonesia',
      'Bahasa Inggris', 'Bahasa Inggris', 'Bahasa Inggris',
      'Sejarah', 'Sejarah',
      'Ekonomi', 'Ekonomi',
      'Matematika', 'Bahasa Indonesia', 'Biologi',
    ],
    'XI MIPA 1': [
      'Matematika', 'Matematika', 'Matematika', 'Matematika',
      'Fisika', 'Fisika', 'Fisika',
      'Kimia', 'Kimia', 'Kimia',
      'Biologi', 'Biologi', 'Biologi',
      'Bahasa Indonesia', 'Bahasa Indonesia', 'Bahasa Indonesia',
      'Bahasa Inggris', 'Bahasa Inggris', 'Bahasa Inggris',
      'Sejarah', 'Sejarah', 'Sejarah',
      'Ekonomi', 'Ekonomi', 'Fisika',
    ],
    'XI IPS 1': [
      'Ekonomi', 'Ekonomi', 'Ekonomi', 'Ekonomi',
      'Sejarah', 'Sejarah', 'Sejarah', 'Sejarah',
      'Bahasa Indonesia', 'Bahasa Indonesia', 'Bahasa Indonesia',
      'Bahasa Inggris', 'Bahasa Inggris', 'Bahasa Inggris', 'Bahasa Inggris',
      'Matematika', 'Matematika', 'Matematika',
      'Biologi', 'Biologi',
      'Kimia', 'Kimia',
      'Fisika', 'Fisika', 'Ekonomi',
    ],
    'XII MIPA 1': [
      'Matematika', 'Matematika', 'Matematika', 'Matematika',
      'Fisika', 'Fisika', 'Fisika', 'Fisika',
      'Kimia', 'Kimia', 'Kimia',
      'Biologi', 'Biologi', 'Biologi',
      'Bahasa Indonesia', 'Bahasa Indonesia', 'Bahasa Indonesia',
      'Bahasa Inggris', 'Bahasa Inggris', 'Bahasa Inggris',
      'Sejarah', 'Sejarah',
      'Ekonomi', 'Ekonomi', 'Kimia',
    ],
  };

  const remaining: Record<ClassGroup, string[]> = {
    'X MIPA 1': [...curriculumByClass['X MIPA 1']],
    'XI MIPA 1': [...curriculumByClass['XI MIPA 1']],
    'XI IPS 1': [...curriculumByClass['XI IPS 1']],
    'XII MIPA 1': [...curriculumByClass['XII MIPA 1']],
  };

  const slots: ScheduleSlot[] = [];

  for (const day of DAYS) {
    const prevSubjectByClass: Partial<Record<ClassGroup, string>> = {};
    const daySubjectCountByClass: Record<ClassGroup, Record<string, number>> = {
      'X MIPA 1': {},
      'XI MIPA 1': {},
      'XI IPS 1': {},
      'XII MIPA 1': {},
    };

    for (const period of PERIODS) {
      const usedTeacherIds = new Set<string>();
      const usedLabs = new Set<string>();

      const orderedClasses = [...CLASS_GROUPS].sort(() => rand() - 0.5);

      for (const classGroup of orderedClasses) {
        const pool = remaining[classGroup];
        if (pool.length === 0) continue;

        let bestIdx = -1;
        let bestScore = -Infinity;

        for (let i = 0; i < pool.length; i++) {
          const subject = pool[i];
          const teacher = teacherBySubject.get(subject) ?? teachers[0];
          const labRoom = SUBJECT_ROOM_MAP[subject];

          if (usedTeacherIds.has(teacher.id)) continue;
          if (labRoom && usedLabs.has(labRoom)) continue;

          let score = rand() * 3;

          if (constraints.prioritizeExactMorning) {
            const isMorning = period.index <= 1;
            const isExact = EXACT_SUBJECTS.has(subject);
            if (isMorning && isExact) score += 12;
            if (!isMorning && !isExact) score += 4;
          }

          if (constraints.avoidConsecutiveSameSubject) {
            if (prevSubjectByClass[classGroup] === subject) {
              score -= 15;
            }
          }

          if (constraints.balanceDailyLoad) {
            const countToday = daySubjectCountByClass[classGroup][subject] ?? 0;
            score -= countToday * 8;
          }

          if (score > bestScore) {
            bestScore = score;
            bestIdx = i;
          }
        }

        let chosenSubject: string;
        let chosenTeacher: Teacher;
        let chosenRoom: string;

        if (bestIdx >= 0) {
          chosenSubject = pool.splice(bestIdx, 1)[0];
          chosenTeacher = teacherBySubject.get(chosenSubject) ?? teachers[0];
          chosenRoom = SUBJECT_ROOM_MAP[chosenSubject] ?? CLASS_DEFAULT_ROOM[classGroup];
        } else {
          const freeTeacher =
            teachers.find(
              (t) =>
                !usedTeacherIds.has(t.id) &&
                (!SUBJECT_ROOM_MAP[t.subject] || !usedLabs.has(SUBJECT_ROOM_MAP[t.subject]))
            ) ?? teachers[0];
          chosenSubject = freeTeacher.subject;
          chosenTeacher = freeTeacher;
          chosenRoom = CLASS_DEFAULT_ROOM[classGroup];
          pool.pop();
        }

        usedTeacherIds.add(chosenTeacher.id);
        if (SUBJECT_ROOM_MAP[chosenSubject] && chosenRoom === SUBJECT_ROOM_MAP[chosenSubject]) {
          usedLabs.add(chosenRoom);
        }

        prevSubjectByClass[classGroup] = chosenSubject;
        daySubjectCountByClass[classGroup][chosenSubject] =
          (daySubjectCountByClass[classGroup][chosenSubject] ?? 0) + 1;

        slots.push({
          id: `${day}-${period.index}-${classGroup}`,
          day,
          periodIndex: period.index,
          timeRange: period.timeRange,
          classGroup,
          subject: chosenSubject,
          teacherId: chosenTeacher.id,
          teacherName: chosenTeacher.name,
          room: chosenRoom,
        });
      }
    }
  }

  return auditScheduleSlots(slots);
}
