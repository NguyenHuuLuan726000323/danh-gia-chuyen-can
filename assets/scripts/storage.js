(function (global) {
  const STORAGE_KEYS = {
    PROFILE: 'dgcc_quiz_v1_profile',
    AUTH_SESSION: 'dgcc_quiz_v1_auth_session',
    TEACHER_PIN: 'dgcc_quiz_v1_teacher_pin',
    STUDENT_DIRECTORY: 'dgcc_quiz_v1_students',
    ACTIVE_ATTEMPT: 'dgcc_quiz_v1_active_attempt',
    HISTORY: 'dgcc_quiz_v1_history',
    CUSTOM_EXAMS: 'dgcc_quiz_v1_custom_exams'
  };

  const DEFAULT_TEACHER_PIN = '123456';

  const MAX_HISTORY_ITEMS = 100;

  function safeRead(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.warn(`[storage] Dữ liệu "${key}" bị hỏng, đang đặt lại:`, err);
      try {
        global.localStorage.removeItem(key);
      } catch (_) {
        // Bỏ qua nếu trình duyệt chặn storage
      }
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error(`[storage] Không thể lưu "${key}":`, err);
      return false;
    }
  }

  function loadStudentProfile() {
    const profile = safeRead(STORAGE_KEYS.PROFILE, null);
    if (!profile || typeof profile !== 'object') {
      return { studentId: '', fullName: '', className: '' };
    }
    return {
      studentId: typeof profile.studentId === 'string' ? profile.studentId : '',
      fullName: typeof profile.fullName === 'string' ? profile.fullName : '',
      className: typeof profile.className === 'string' ? profile.className : ''
    };
  }

  function saveStudentProfile(profile) {
    return safeWrite(STORAGE_KEYS.PROFILE, {
      studentId: (profile.studentId || '').trim(),
      fullName: (profile.fullName || '').trim(),
      className: (profile.className || '').trim()
    });
  }

  function loadActiveAttempt() {
    const attempt = safeRead(STORAGE_KEYS.ACTIVE_ATTEMPT, null);
    if (!attempt || typeof attempt !== 'object' || !attempt.examId || !attempt.deadlineAt) {
      return null;
    }
    return attempt;
  }

  function saveActiveAttempt(attempt) {
    return safeWrite(STORAGE_KEYS.ACTIVE_ATTEMPT, attempt);
  }

  function clearActiveAttempt() {
    try {
      global.localStorage.removeItem(STORAGE_KEYS.ACTIVE_ATTEMPT);
    } catch (_) {
      // Bỏ qua
    }
  }

  function loadHistory() {
    const list = safeRead(STORAGE_KEYS.HISTORY, []);
    return Array.isArray(list) ? list : [];
  }

  function addAttemptToHistory(resultRecord) {
    const history = loadHistory().filter((item) => item && item.attemptId !== resultRecord.attemptId);
    history.unshift(resultRecord);
    if (history.length > MAX_HISTORY_ITEMS) {
      history.length = MAX_HISTORY_ITEMS;
    }
    return safeWrite(STORAGE_KEYS.HISTORY, history);
  }

  function clearHistory() {
    return safeWrite(STORAGE_KEYS.HISTORY, []);
  }

  function loadCustomExams() {
    const list = safeRead(STORAGE_KEYS.CUSTOM_EXAMS, []);
    return Array.isArray(list) ? list : [];
  }

  function saveCustomExam(exam) {
    const exams = loadCustomExams().filter((item) => item && item.id !== exam.id);
    exams.unshift(exam);
    return safeWrite(STORAGE_KEYS.CUSTOM_EXAMS, exams);
  }

  function deleteCustomExam(examId) {
    const exams = loadCustomExams().filter((item) => item && item.id !== examId);
    return safeWrite(STORAGE_KEYS.CUSTOM_EXAMS, exams);
  }

  function loadAuthSession() {
    const user = safeRead(STORAGE_KEYS.AUTH_SESSION, null);
    if (!user || typeof user !== 'object' || !user.studentId || !user.fullName) {
      return null;
    }
    return {
      role: user.role === 'teacher' ? 'teacher' : 'student',
      studentId: String(user.studentId).trim(),
      fullName: String(user.fullName).trim(),
      className: typeof user.className === 'string' ? user.className.trim() : '',
      loggedInAt: user.loggedInAt || new Date().toISOString()
    };
  }

  function saveAuthSession(user) {
    const role = user.role === 'teacher' ? 'teacher' : 'student';
    const normalized = {
      role,
      studentId: (user.studentId || '').trim(),
      fullName: (user.fullName || '').trim(),
      className: (user.className || '').trim(),
      loggedInAt: user.loggedInAt || new Date().toISOString()
    };
    if (role === 'student') {
      const directory = safeRead(STORAGE_KEYS.STUDENT_DIRECTORY, {});
      if (directory && typeof directory === 'object' && normalized.studentId) {
        directory[normalized.studentId.toLowerCase()] = {
          studentId: normalized.studentId,
          fullName: normalized.fullName,
          className: normalized.className
        };
        safeWrite(STORAGE_KEYS.STUDENT_DIRECTORY, directory);
      }
    }
    return safeWrite(STORAGE_KEYS.AUTH_SESSION, normalized);
  }

  function getTeacherPassword() {
    try {
      const stored = global.localStorage.getItem(STORAGE_KEYS.TEACHER_PIN);
      return stored && stored.trim() ? stored.trim() : DEFAULT_TEACHER_PIN;
    } catch (_) {
      return DEFAULT_TEACHER_PIN;
    }
  }

  function verifyTeacherPassword(inputPin) {
    return String(inputPin || '').trim() === getTeacherPassword();
  }

  function setTeacherPassword(newPin) {
    const cleaned = String(newPin || '').trim();
    if (cleaned.length < 4) return false;
    try {
      global.localStorage.setItem(STORAGE_KEYS.TEACHER_PIN, cleaned);
      return true;
    } catch (_) {
      return false;
    }
  }

  function clearAuthSession() {
    try {
      global.localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
    } catch (_) {
      // Bỏ qua
    }
  }

  function lookupStudentById(studentId) {
    const key = String(studentId || '').trim().toLowerCase();
    if (!key) return null;
    const directory = safeRead(STORAGE_KEYS.STUDENT_DIRECTORY, {});
    return directory && typeof directory === 'object' ? directory[key] || null : null;
  }

  global.QuizApp = global.QuizApp || {};
  global.QuizApp.storage = {
    loadStudentProfile,
    saveStudentProfile,
    loadAuthSession,
    saveAuthSession,
    clearAuthSession,
    verifyTeacherPassword,
    setTeacherPassword,
    lookupStudentById,
    loadActiveAttempt,
    saveActiveAttempt,
    clearActiveAttempt,
    loadHistory,
    addAttemptToHistory,
    clearHistory,
    loadCustomExams,
    saveCustomExam,
    deleteCustomExam
  };
})(window);
