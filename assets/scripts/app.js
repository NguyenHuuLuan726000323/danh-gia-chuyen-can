(function (global) {
  const {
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
    saveCustomExam,
    deleteCustomExam
  } = global.QuizApp.storage;

  const { loadExamCatalog, loadExamByPath, validateExamData } = global.QuizApp.loader;
  const { parseExamFile, parseQuizText } = global.QuizApp.parser;
  const { buildAttemptOrder } = global.QuizApp.shuffle;
  const { createCountdown } = global.QuizApp.timer;
  const { gradeAttempt, validateImportedResult } = global.QuizApp.grader;
  const {
    exportResultAsJson,
    exportResultsAsCsv,
    exportResultsAsExcel,
    readJsonFile
  } = global.QuizApp.exporter;
  const {
    showView,
    showBanner,
    showToast,
    renderAuthState,
    renderExamSelector,
    updateDefaultDurationLabel,
    renderExamList,
    renderHistoryList,
    renderQuizHeader,
    updateTimerDisplay,
    renderActiveQuestion,
    renderNavigator,
    setMobileNavOpen,
    renderResultSummary,
    renderReviewDetails,
    renderImportedExamPreview
  } = global.QuizApp.ui;

  const state = {
    currentUser: null,
    loginRole: 'student',
    pendingExamAfterLogin: null,
    catalog: [],
    history: [],
    activeExam: null,
    activeAttempt: null,
    currentQuestionIndex: 0,
    countdown: null,
    warningShown: false,
    isSubmitting: false,
    currentResult: null,
    reviewFilter: 'all',
    draftImportedExam: null
  };

  const dom = {
    loginModal: document.getElementById('login-modal'),
    loginForm: document.getElementById('login-form'),
    loginRoleTabs: document.getElementById('login-role-tabs'),
    loginIdLabel: document.getElementById('login-id-label'),
    loginStudentId: document.getElementById('login-student-id'),
    loginFullName: document.getElementById('login-full-name'),
    loginClassGroup: document.getElementById('login-class-group'),
    loginClassName: document.getElementById('login-class-name'),
    loginTeacherPwdGroup: document.getElementById('login-teacher-password-group'),
    loginTeacherPwd: document.getElementById('login-teacher-password'),
    loginErrStudentId: document.getElementById('login-error-student-id'),
    loginErrFullName: document.getElementById('login-error-full-name'),
    loginErrPwd: document.getElementById('login-error-password'),
    selectDuration: document.getElementById('select-duration'),
    customDurationWrap: document.getElementById('custom-duration-wrap'),
    inputCustomDuration: document.getElementById('input-custom-duration'),
    errDuration: document.getElementById('error-duration'),
    optShuffleQuestions: document.getElementById('opt-shuffle-questions'),
    optShuffleOptions: document.getElementById('opt-shuffle-options'),
    confirmModal: document.getElementById('confirm-modal'),
    modalMessage: document.getElementById('modal-message')
  };

  function generateAttemptId() {
    const rand = Math.random().toString(36).slice(2, 7);
    return `att_${Date.now()}_${rand}`;
  }

  function isTeacherUser() {
    return Boolean(state.currentUser && state.currentUser.role === 'teacher');
  }

  function applyLoginRoleUI(role) {
    state.loginRole = role === 'teacher' ? 'teacher' : 'student';
    const isTeacher = state.loginRole === 'teacher';

    dom.loginRoleTabs?.querySelectorAll('.role-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.role === state.loginRole);
    });

    if (dom.loginIdLabel) {
      dom.loginIdLabel.innerHTML = isTeacher
        ? 'Mã giáo viên <span class="required">*</span>'
        : 'Mã số sinh viên (MSSV) <span class="required">*</span>';
    }
    dom.loginStudentId.placeholder = isTeacher ? 'Ví dụ: GV01' : 'Ví dụ: 22110001';
    if (dom.loginClassGroup) dom.loginClassGroup.hidden = isTeacher;
    if (dom.loginTeacherPwdGroup) dom.loginTeacherPwdGroup.hidden = !isTeacher;

    dom.loginErrStudentId.textContent = '';
    dom.loginErrFullName.textContent = '';
    if (dom.loginErrPwd) dom.loginErrPwd.textContent = '';
    dom.loginStudentId.classList.remove('input-invalid');
    dom.loginFullName.classList.remove('input-invalid');
    if (dom.loginTeacherPwd) {
      dom.loginTeacherPwd.classList.remove('input-invalid');
      dom.loginTeacherPwd.value = '';
    }
  }

  function validateLoginForm() {
    const isTeacher = state.loginRole === 'teacher';
    const student = {
      role: state.loginRole,
      studentId: dom.loginStudentId.value.trim(),
      fullName: dom.loginFullName.value.trim(),
      className: isTeacher ? '' : dom.loginClassName.value.trim()
    };
    let isValid = true;

    dom.loginErrStudentId.textContent = '';
    dom.loginErrFullName.textContent = '';
    if (dom.loginErrPwd) dom.loginErrPwd.textContent = '';
    dom.loginStudentId.classList.remove('input-invalid');
    dom.loginFullName.classList.remove('input-invalid');
    if (dom.loginTeacherPwd) dom.loginTeacherPwd.classList.remove('input-invalid');

    if (!student.studentId) {
      dom.loginErrStudentId.textContent = isTeacher
        ? 'Vui lòng nhập mã giáo viên.'
        : 'Vui lòng nhập mã số sinh viên (MSSV).';
      dom.loginStudentId.classList.add('input-invalid');
      isValid = false;
    } else if (!/^[a-zA-Z0-9._-]{3,24}$/.test(student.studentId)) {
      dom.loginErrStudentId.textContent =
        'Mã gồm 3–24 ký tự (chữ, số, dấu gạch ngang/chấm, không khoảng trắng).';
      dom.loginStudentId.classList.add('input-invalid');
      isValid = false;
    }

    if (!student.fullName || student.fullName.length < 2) {
      dom.loginErrFullName.textContent = 'Vui lòng nhập họ và tên.';
      dom.loginFullName.classList.add('input-invalid');
      isValid = false;
    }

    if (isTeacher) {
      const pwd = dom.loginTeacherPwd?.value || '';
      if (!pwd) {
        if (dom.loginErrPwd) dom.loginErrPwd.textContent = 'Vui lòng nhập mật khẩu giáo viên.';
        if (dom.loginTeacherPwd) dom.loginTeacherPwd.classList.add('input-invalid');
        isValid = false;
      } else if (!verifyTeacherPassword(pwd)) {
        if (dom.loginErrPwd) dom.loginErrPwd.textContent = 'Mật khẩu giáo viên không chính xác.';
        if (dom.loginTeacherPwd) dom.loginTeacherPwd.classList.add('input-invalid');
        isValid = false;
      }
    }

    if (!isValid) {
      const firstInvalid = dom.loginModal.querySelector('.input-invalid');
      firstInvalid?.focus();
    }

    return isValid ? student : null;
  }

  function openLoginModal(prefillProfile = null) {
    const source = prefillProfile || state.currentUser || loadStudentProfile();
    const initialRole = source?.role === 'teacher' ? 'teacher' : 'student';
    applyLoginRoleUI(initialRole);

    dom.loginStudentId.value = source?.studentId || '';
    dom.loginFullName.value = source?.fullName || '';
    dom.loginClassName.value = source?.className || '';
    dom.loginModal.hidden = false;
    global.setTimeout(() => dom.loginStudentId.focus(), 50);
  }

  function closeLoginModal(clearPending = true) {
    dom.loginModal.hidden = true;
    if (clearPending) {
      state.pendingExamAfterLogin = null;
    }
  }

  function handleLogout() {
    if (state.activeAttempt) {
      showToast('Bạn đang làm bài, vui lòng nộp bài trước khi đăng xuất.', 'warning');
      return;
    }
    clearAuthSession();
    state.currentUser = null;
    state.pendingExamAfterLogin = null;
    state.currentResult = null;
    renderAuthState(null, false);
    refreshHomeLists();
    showView('home');
    showToast('Đã đăng xuất tài khoản.', 'info');
  }

  function stopTimer() {
    if (state.countdown) {
      state.countdown.stop();
      state.countdown = null;
    }
  }

  function getPreviewDurationMinutes(defaultMinutes) {
    const mode = dom.selectDuration?.value || 'default';
    if (mode === 'default') return defaultMinutes;
    if (mode === 'custom') {
      const val = Number(dom.inputCustomDuration?.value);
      return Number.isFinite(val) && val >= 1 && val <= 180 ? Math.floor(val) : defaultMinutes;
    }
    const preset = Number(mode);
    return Number.isFinite(preset) && preset > 0 ? preset : defaultMinutes;
  }

  function refreshHomeLists() {
    const studentId = state.currentUser?.studentId || '';
    renderExamSelector(state.catalog);

    const selectedExamId = document.getElementById('select-exam')?.value;
    const selectedExam =
      state.catalog.find((item) => item.id === selectedExamId) || state.catalog[0] || null;
    const visibleCatalog = selectedExam
      ? [{ ...selectedExam, durationMinutes: getPreviewDurationMinutes(selectedExam.durationMinutes) }]
      : [];

    renderExamList(visibleCatalog, state.history, studentId, {
      isLoggedIn: Boolean(state.currentUser),
      isTeacher: isTeacherUser(),
      onStartExam: handleStartExam,
      onDeleteCustomExam: handleDeleteCustomExam
    });
    renderHistoryList(state.history, {
      currentUser: state.currentUser,
      onViewResult: openResultView,
      onExportExcel: (item) => {
        if (!isTeacherUser()) {
          showToast('Chỉ giáo viên mới được xuất file Excel.', 'warning');
          return;
        }
        const mssv = item.student?.studentId || 'sinhvien';
        exportResultsAsExcel([item], `ket-qua_${mssv}_${item.examId}.xlsx`);
      },
      onExportJson: (item) => {
        if (!isTeacherUser()) {
          showToast('Chỉ giáo viên mới được xuất file kết quả.', 'warning');
          return;
        }
        exportResultAsJson(item);
      }
    });
  }

  async function handleDeleteCustomExam(exam) {
    if (!isTeacherUser()) {
      showToast('Chỉ giáo viên mới có quyền xóa đề thi.', 'warning');
      return;
    }
    if (!global.confirm(`Bạn có chắc muốn xóa đề "${exam.title}"?`)) return;
    deleteCustomExam(exam.id);
    await fetchCatalogAndRender();
    showToast('Đã xóa đề thi khỏi danh sách.', 'info');
  }

  async function fetchCatalogAndRender() {
    showBanner('');
    try {
      state.catalog = await loadExamCatalog();
      refreshHomeLists();
    } catch (err) {
      renderExamSelector([]);
      showBanner(err.message, 'error');
      const container = document.getElementById('exam-list');
      if (container) {
        container.innerHTML = '';
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = 'Không thể nạp danh sách bài kiểm tra.';
        container.appendChild(empty);
      }
    }
  }

  function renderQuizViewState() {
    if (!state.activeExam || !state.activeAttempt) return;
    renderActiveQuestion({
      exam: state.activeExam,
      attempt: state.activeAttempt,
      currentIndex: state.currentQuestionIndex,
      onSelectOption: handleSelectOption,
      onToggleFlag: handleToggleFlag
    });
    renderNavigator({
      attempt: state.activeAttempt,
      currentIndex: state.currentQuestionIndex,
      onJumpTo: handleJumpToQuestion
    });
  }

  function beginQuizSession(exam, attempt) {
    state.activeExam = exam;
    state.activeAttempt = attempt;
    state.currentQuestionIndex = Math.min(
      Math.max(0, Number(attempt.lastIndex) || 0),
      attempt.questionOrder.length - 1
    );
    state.warningShown = false;
    state.isSubmitting = false;

    renderAuthState(attempt.student, true);
    renderQuizHeader(exam);
    renderQuizViewState();
    showView('quiz');
    global.scrollTo({ top: 0, behavior: 'smooth' });

    stopTimer();
    state.countdown = createCountdown({
      deadlineAt: attempt.deadlineAt,
      warningThresholdSeconds: exam.settings.warningThresholdSeconds,
      onTick: ({ remainingSeconds, level }) => {
        updateTimerDisplay({ remainingSeconds, level });
        if (level === 'warning' && !state.warningShown && remainingSeconds > 0) {
          state.warningShown = true;
          showToast(
            `Sắp hết giờ! Chỉ còn ${remainingSeconds} giây để hoàn thành bài.`,
            'warning',
            5000
          );
        }
      },
      onExpire: () => {
        showToast('Đã hết thời gian làm bài! Hệ thống tự động nộp bài.', 'danger', 4500);
        finalizeAndSubmit('timed_out');
      }
    });
  }

  function resolveSelectedDurationMinutes(defaultMinutes) {
    if (dom.errDuration) dom.errDuration.textContent = '';
    if (dom.inputCustomDuration) dom.inputCustomDuration.classList.remove('input-invalid');

    const mode = dom.selectDuration?.value || 'default';
    if (mode === 'default') {
      return defaultMinutes;
    }
    if (mode === 'custom') {
      const val = Number(dom.inputCustomDuration?.value);
      if (!Number.isFinite(val) || !Number.isInteger(val) || val < 1 || val > 180) {
        if (dom.errDuration) {
          dom.errDuration.textContent = 'Vui lòng nhập số phút hợp lệ từ 1 đến 180.';
        }
        if (dom.inputCustomDuration) {
          dom.inputCustomDuration.classList.add('input-invalid');
          dom.inputCustomDuration.focus();
        }
        return null;
      }
      return val;
    }

    const preset = Number(mode);
    return Number.isFinite(preset) && preset > 0 ? preset : defaultMinutes;
  }

  async function handleStartExam(catalogEntry) {
    if (!state.currentUser || !state.currentUser.studentId) {
      state.pendingExamAfterLogin = catalogEntry;
      showToast('Bạn phải đăng nhập trước mới có thể làm bài kiểm tra.', 'warning');
      openLoginModal();
      return;
    }

    const student = state.currentUser;
    saveStudentProfile(student);
    renderAuthState(student, false);

    try {
      const loadedExam = await loadExamByPath(catalogEntry.filePath);
      const effectiveDurationMinutes = resolveSelectedDurationMinutes(loadedExam.durationMinutes);
      if (!effectiveDurationMinutes) {
        showToast('Vui lòng nhập thời gian làm bài hợp lệ (1–180 phút).', 'warning');
        return;
      }

      const exam = {
        ...loadedExam,
        durationMinutes: effectiveDurationMinutes
      };

      const shuffleQuestions = exam.settings.allowShuffleQuestions && dom.optShuffleQuestions.checked;
      const shuffleOptions = exam.settings.allowShuffleOptions && dom.optShuffleOptions.checked;

      const { questionOrder, optionOrderMap } = buildAttemptOrder(exam, {
        shuffleQuestions,
        shuffleOptions
      });

      const nowMs = Date.now();
      const deadlineAt = nowMs + exam.durationMinutes * 60 * 1000;

      const attempt = {
        attemptId: generateAttemptId(),
        examId: exam.id,
        examFilePath: catalogEntry.filePath,
        examTitle: exam.title,
        examDurationMinutes: exam.durationMinutes,
        student,
        config: { shuffleQuestions, shuffleOptions },
        questionOrder,
        optionOrderMap,
        answers: {},
        flaggedQuestions: [],
        lastIndex: 0,
        status: 'in_progress',
        startedAt: new Date(nowMs).toISOString(),
        deadlineAt
      };

      saveActiveAttempt(attempt);
      beginQuizSession(exam, attempt);
    } catch (err) {
      showBanner(`Lỗi khi mở bài kiểm tra: ${err.message}`, 'error');
    }
  }

  function handleSelectOption(questionId, optionId) {
    if (!state.activeAttempt || state.isSubmitting) return;
    state.activeAttempt.answers[questionId] = optionId;
    saveActiveAttempt(state.activeAttempt);
    renderQuizViewState();
  }

  function handleClearChoice() {
    if (!state.activeAttempt || state.isSubmitting) return;
    const qId = state.activeAttempt.questionOrder[state.currentQuestionIndex];
    if (!qId) return;
    delete state.activeAttempt.answers[qId];
    saveActiveAttempt(state.activeAttempt);
    renderQuizViewState();
  }

  function handleToggleFlag(questionId) {
    if (!state.activeAttempt || state.isSubmitting) return;
    const flags = state.activeAttempt.flaggedQuestions;
    const idx = flags.indexOf(questionId);
    if (idx >= 0) {
      flags.splice(idx, 1);
    } else {
      flags.push(questionId);
    }
    saveActiveAttempt(state.activeAttempt);
    renderQuizViewState();
  }

  function handleJumpToQuestion(index) {
    if (!state.activeAttempt) return;
    const total = state.activeAttempt.questionOrder.length;
    if (index < 0 || index >= total) return;
    state.currentQuestionIndex = index;
    state.activeAttempt.lastIndex = index;
    saveActiveAttempt(state.activeAttempt);
    setMobileNavOpen(false);
    renderQuizViewState();
  }

  function openSubmitConfirmModal() {
    if (!state.activeAttempt || state.isSubmitting) return;
    const total = state.activeAttempt.questionOrder.length;
    const answered = state.activeAttempt.questionOrder.filter((id) =>
      Boolean(state.activeAttempt.answers[id])
    ).length;
    const unanswered = total - answered;
    const flagged = state.activeAttempt.flaggedQuestions.length;

    let msg = `Bạn đã trả lời ${answered}/${total} câu.`;
    if (unanswered > 0) {
      msg += ` Còn ${unanswered} câu chưa trả lời.`;
    }
    if (flagged > 0) {
      msg += ` Có ${flagged} câu đang đánh dấu xem lại.`;
    }
    msg += ' Sau khi nộp sẽ không thể chỉnh sửa đáp án.';

    dom.modalMessage.textContent = msg;
    dom.confirmModal.hidden = false;
  }

  function closeSubmitConfirmModal() {
    dom.confirmModal.hidden = true;
  }

  function finalizeAndSubmit(status = 'completed') {
    if (state.isSubmitting || !state.activeExam || !state.activeAttempt) return;
    state.isSubmitting = true;

    closeSubmitConfirmModal();
    setMobileNavOpen(false);
    stopTimer();

    const result = gradeAttempt(state.activeExam, state.activeAttempt, status);
    clearActiveAttempt();
    addAttemptToHistory(result);
    state.history = loadHistory();

    state.activeExam = null;
    state.activeAttempt = null;
    state.currentQuestionIndex = 0;

    renderAuthState(state.currentUser, false);
    openResultView(result);
  }

  async function openResultView(resultRecord) {
    let fullResult = resultRecord;

    if (
      (!Array.isArray(fullResult.details) || fullResult.details.length === 0) &&
      fullResult.examId
    ) {
      const entry = state.catalog.find((e) => e.id === fullResult.examId);
      if (entry) {
        try {
          const exam = await loadExamByPath(entry.filePath);
          const reconstructed = gradeAttempt(exam, fullResult, fullResult.status || 'completed');
          fullResult = {
            ...fullResult,
            details: reconstructed.details
          };
        } catch (_) {
          // Vẫn hiển thị tổng điểm nếu không tải được đề gốc
        }
      }
    }

    state.currentResult = fullResult;
    state.reviewFilter = 'all';
    document.querySelectorAll('#review-filters .filter-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === 'all');
    });

    renderResultSummary(fullResult);
    renderReviewDetails(fullResult, 'all');

    const retakeBtn = document.getElementById('btn-retake-exam');
    const canRetake = state.catalog.some((e) => e.id === fullResult.examId);
    retakeBtn.hidden = !canRetake;

    showView('result');
    global.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goHome() {
    if (state.activeAttempt) {
      showToast('Bạn đang trong phiên làm bài. Hãy nộp bài trước khi quay lại trang chủ.', 'warning');
      return;
    }
    state.currentResult = null;
    refreshHomeLists();
    showView('home');
  }

  async function tryRestoreActiveAttempt() {
    const savedAttempt = loadActiveAttempt();
    if (!savedAttempt) return false;

    const catalogEntry = state.catalog.find((e) => e.id === savedAttempt.examId);
    const examPath = savedAttempt.examFilePath || catalogEntry?.filePath || 'assets/demo.json';

    try {
      const loadedExam = await loadExamByPath(examPath);
      const exam = savedAttempt.examDurationMinutes
        ? { ...loadedExam, durationMinutes: Number(savedAttempt.examDurationMinutes) }
        : loadedExam;

      if (savedAttempt.student) {
        state.currentUser = savedAttempt.student;
        saveAuthSession(savedAttempt.student);
        saveStudentProfile(savedAttempt.student);
        renderAuthState(savedAttempt.student, false);
      }

      if (Date.now() >= savedAttempt.deadlineAt) {
        const result = gradeAttempt(exam, savedAttempt, 'timed_out');
        clearActiveAttempt();
        addAttemptToHistory(result);
        state.history = loadHistory();
        showToast(
          'Phiên làm bài trước đã hết giờ. Hệ thống đã tự động chấm và lưu kết quả.',
          'warning',
          5000
        );
        await openResultView(result);
        return true;
      }

      showToast('Đã khôi phục bài làm đang thực hiện trước đó.', 'info');
      beginQuizSession(exam, savedAttempt);
      return true;
    } catch (err) {
      clearActiveAttempt();
      showBanner(`Không thể khôi phục phiên làm bài cũ: ${err.message}`, 'warning');
      return false;
    }
  }

  function prefillFromUrlParamsIfEmpty() {
    if (!global.location.search) return;
    try {
      const params = new URLSearchParams(global.location.search);
      const qStudentId = (params.get('studentId') || '').trim();
      const qFullName = (params.get('fullName') || '').trim();
      const qClassName = (params.get('className') || '').trim();
      if (qStudentId && qFullName && !state.currentUser) {
        saveStudentProfile({ studentId: qStudentId, fullName: qFullName, className: qClassName });
      }
      if (global.history && typeof global.history.replaceState === 'function') {
        global.history.replaceState(null, '', global.location.pathname);
      }
    } catch (_) {
      // Bỏ qua nếu URLSearchParams không hỗ trợ
    }
  }

  function bindEvents() {
    document.getElementById('btn-open-login').addEventListener('click', () => openLoginModal());
    document.getElementById('btn-open-login-card').addEventListener('click', () => openLoginModal());
    document.getElementById('btn-logout').addEventListener('click', handleLogout);
    document.getElementById('btn-switch-account').addEventListener('click', () => {
      openLoginModal({ studentId: '', fullName: '', className: '' });
    });
    document.getElementById('btn-cancel-login').addEventListener('click', () => closeLoginModal(true));
    document.getElementById('btn-close-login-x').addEventListener('click', () => closeLoginModal(true));

    dom.loginRoleTabs?.addEventListener('click', (e) => {
      const tab = e.target.closest('.role-tab');
      if (!tab) return;
      applyLoginRoleUI(tab.dataset.role);
      dom.loginStudentId.focus();
    });

    dom.loginStudentId.addEventListener('input', () => {
      if (state.loginRole !== 'student') return;
      const matched = lookupStudentById(dom.loginStudentId.value);
      if (matched) {
        if (!dom.loginFullName.value.trim()) dom.loginFullName.value = matched.fullName || '';
        if (!dom.loginClassName.value.trim()) dom.loginClassName.value = matched.className || '';
      }
    });

    dom.loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const account = validateLoginForm();
      if (!account) return;

      const user = {
        ...account,
        loggedInAt: new Date().toISOString()
      };
      state.currentUser = user;
      saveAuthSession(user);
      if (user.role === 'student') {
        saveStudentProfile(user);
      }
      renderAuthState(user, false);

      const pendingExam = state.pendingExamAfterLogin;
      closeLoginModal(true);
      refreshHomeLists();
      const roleText = user.role === 'teacher' ? 'Giáo viên' : 'Học sinh';
      showToast(`Đăng nhập (${roleText}): ${user.studentId} - ${user.fullName}`, 'success');

      if (pendingExam) {
        handleStartExam(pendingExam);
      }
    });

    // Modal đổi mật khẩu giáo viên
    const pinModal = document.getElementById('change-pin-modal');
    const pinInput = document.getElementById('input-new-teacher-pin');
    const pinErr = document.getElementById('error-new-teacher-pin');
    function openPinModal() {
      if (!isTeacherUser()) return;
      pinInput.value = '';
      pinErr.textContent = '';
      pinInput.classList.remove('input-invalid');
      pinModal.hidden = false;
      global.setTimeout(() => pinInput.focus(), 50);
    }
    function closePinModal() {
      pinModal.hidden = true;
    }
    document.getElementById('btn-change-teacher-pin').addEventListener('click', openPinModal);
    document.getElementById('btn-cancel-pin').addEventListener('click', closePinModal);
    document.getElementById('btn-close-pin-x').addEventListener('click', closePinModal);
    document.getElementById('change-pin-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (!isTeacherUser()) return;
      const val = pinInput.value.trim();
      if (val.length < 4) {
        pinErr.textContent = 'Mật khẩu mới phải có ít nhất 4 ký tự.';
        pinInput.classList.add('input-invalid');
        pinInput.focus();
        return;
      }
      setTeacherPassword(val);
      closePinModal();
      showToast('Đã cập nhật mật khẩu giáo viên mới.', 'success');
    });

    document.getElementById('select-exam').addEventListener('change', () => {
      updateDefaultDurationLabel(state.catalog);
      refreshHomeLists();
    });

    if (dom.selectDuration) {
      dom.selectDuration.addEventListener('change', () => {
        const isCustom = dom.selectDuration.value === 'custom';
        if (dom.customDurationWrap) dom.customDurationWrap.hidden = !isCustom;
        if (dom.errDuration) dom.errDuration.textContent = '';
        if (dom.inputCustomDuration) {
          dom.inputCustomDuration.classList.remove('input-invalid');
          if (isCustom) dom.inputCustomDuration.focus();
        }
        refreshHomeLists();
      });
    }

    if (dom.inputCustomDuration) {
      dom.inputCustomDuration.addEventListener('input', () => {
        refreshHomeLists();
      });
    }

    document.getElementById('student-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const select = document.getElementById('select-exam');
      const selectedId = select?.value;
      const entry = state.catalog.find((item) => item.id === selectedId) || state.catalog[0];
      if (!entry) {
        showToast('Chưa có bài kiểm tra nào để bắt đầu.', 'warning');
        return;
      }
      handleStartExam(entry);
    });

    document.getElementById('brand-home-btn').addEventListener('click', goHome);
    document.getElementById('brand-home-btn').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        goHome();
      }
    });

    document.getElementById('btn-reload-catalog').addEventListener('click', fetchCatalogAndRender);

    // Modal nạp đề (Word / PDF / TXT / JSON)
    const importModal = document.getElementById('import-exam-modal');
    const importStatus = document.getElementById('import-exam-status');
    const importPreviewSection = document.getElementById('import-preview-section');
    const importFileInput = document.getElementById('input-exam-file');
    const importFileName = document.getElementById('import-file-name');
    const importPasteInput = document.getElementById('input-exam-paste');
    const importDropzone = document.getElementById('import-dropzone');
    const btnSaveImport = document.getElementById('btn-save-imported-exam');
    const btnSaveAndStart = document.getElementById('btn-save-and-start-exam');

    const optAutoPickAnswers = document.getElementById('opt-auto-pick-answers');

    function setImportStatus(msg, type = 'info') {
      if (!msg) {
        importStatus.hidden = true;
        importStatus.textContent = '';
        return;
      }
      importStatus.className = `banner banner-${type}`;
      importStatus.textContent = msg;
      importStatus.hidden = false;
    }

    function applyAutoAnswerDefaults(draft) {
      const shouldAutoPick = Boolean(optAutoPickAnswers?.checked);
      draft.questions.forEach((q) => {
        if (shouldAutoPick && !q.correctOptionId && q.options.length > 0) {
          q.correctOptionId = q.options[0].id;
          q.answerSource = 'auto';
        } else if (!shouldAutoPick && q.answerSource === 'auto') {
          q.correctOptionId = '';
          q.answerSource = '';
        }
      });
    }

    function refreshImportPreview() {
      if (!state.draftImportedExam) return;
      renderImportedExamPreview(state.draftImportedExam, (qIdx, optId) => {
        state.draftImportedExam.questions[qIdx].correctOptionId = optId;
        state.draftImportedExam.questions[qIdx].answerSource = 'manual';
        refreshImportPreview();
      });
    }

    function openImportModal() {
      if (!isTeacherUser()) {
        showToast('Chỉ tài khoản Giáo viên mới có quyền nạp đề thi.', 'warning');
        return;
      }
      state.draftImportedExam = null;
      importPreviewSection.hidden = true;
      importFileInput.value = '';
      importFileName.textContent = 'Kéo thả file vào đây hoặc bấm để chọn từ máy';
      btnSaveImport.disabled = true;
      btnSaveAndStart.disabled = true;
      setImportStatus('');
      importModal.hidden = false;
    }

    function closeImportModal() {
      importModal.hidden = true;
    }

    function applyParsedDraft(draft) {
      applyAutoAnswerDefaults(draft);
      state.draftImportedExam = draft;
      document.getElementById('import-title').value = draft.title || 'Đề kiểm tra đã nạp';
      document.getElementById('import-subject').value = draft.subject || 'Đề đã nạp';
      document.getElementById('import-duration').value = String(draft.durationMinutes || 10);
      document.getElementById('import-passing-score').value = String(draft.passingScore ?? 5);
      importPreviewSection.hidden = false;
      btnSaveImport.disabled = false;
      btnSaveAndStart.disabled = false;

      const fromFileCount = draft.questions.filter((q) => q.answerSource === 'file').length;
      const autoCount = draft.questions.filter((q) => q.answerSource === 'auto').length;
      if (autoCount > 0) {
        setImportStatus(
          `Đã nhận diện ${fromFileCount}/${draft.questions.length} đáp án từ file; ${autoCount} câu chưa có đáp án trong file đã được tự động chọn sẵn để giáo viên kiểm tra hoặc cho làm bài ngay.`,
          'info'
        );
      } else {
        setImportStatus('');
      }
      refreshImportPreview();
    }

    if (optAutoPickAnswers) {
      optAutoPickAnswers.addEventListener('change', () => {
        if (!state.draftImportedExam) return;
        applyAutoAnswerDefaults(state.draftImportedExam);
        refreshImportPreview();
      });
    }

    async function handleExamFileSelected(file) {
      if (!file) return;
      importFileName.textContent = `Đang đọc: ${file.name}...`;
      setImportStatus('Đang phân tích nội dung đề thi...', 'info');
      try {
        const draft = await parseExamFile(file);
        importFileName.textContent = `Đã chọn: ${file.name}`;
        applyParsedDraft(draft);
      } catch (err) {
        importFileName.textContent = file.name;
        importPreviewSection.hidden = true;
        btnSaveImport.disabled = true;
        btnSaveAndStart.disabled = true;
        setImportStatus(err.message, 'error');
      }
    }

    async function commitImportedExam(andStartImmediately) {
      if (!state.draftImportedExam) return;
      const draft = state.draftImportedExam;
      draft.title = document.getElementById('import-title').value.trim() || 'Đề kiểm tra đã nạp';
      draft.subject = document.getElementById('import-subject').value.trim() || 'Đề đã nạp';
      draft.durationMinutes = Math.max(1, Number(document.getElementById('import-duration').value) || 10);
      draft.passingScore = Math.min(
        10,
        Math.max(0, Number(document.getElementById('import-passing-score').value) || 5)
      );

      const missingIdx = draft.questions.findIndex((q) => !q.correctOptionId);
      if (missingIdx >= 0) {
        setImportStatus(
          `Câu ${missingIdx + 1} chưa có đáp án đúng. Vui lòng bấm chọn đáp án đúng trong phần xem trước bên dưới.`,
          'warning'
        );
        const cards = document.querySelectorAll('#import-preview-list .preview-q-card');
        cards[missingIdx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      try {
        const validated = validateExamData(draft);
        saveCustomExam(validated);
        await fetchCatalogAndRender();
        const select = document.getElementById('select-exam');
        if (select) select.value = validated.id;
        refreshHomeLists();

        closeImportModal();
        showToast(`Đã nạp đề "${validated.title}" (${validated.questions.length} câu).`, 'success');

        if (andStartImmediately) {
          const entry = state.catalog.find((item) => item.id === validated.id);
          if (entry) {
            handleStartExam(entry);
          }
        }
      } catch (err) {
        setImportStatus(err.message, 'error');
      }
    }

    document.getElementById('btn-open-import-exam').addEventListener('click', openImportModal);
    document.getElementById('btn-close-import').addEventListener('click', closeImportModal);
    document.getElementById('btn-close-import-x').addEventListener('click', closeImportModal);

    importFileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleExamFileSelected(file);
    });

    importDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      importDropzone.classList.add('is-dragover');
    });
    importDropzone.addEventListener('dragleave', () => {
      importDropzone.classList.remove('is-dragover');
    });
    importDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      importDropzone.classList.remove('is-dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) handleExamFileSelected(file);
    });

    document.getElementById('btn-parse-pasted-text').addEventListener('click', () => {
      const raw = importPasteInput.value;
      try {
        const draft = parseQuizText(raw, 'Đề kiểm tra đã dán');
        applyParsedDraft(draft);
      } catch (err) {
        setImportStatus(err.message, 'error');
      }
    });

    btnSaveImport.addEventListener('click', () => commitImportedExam(false));
    btnSaveAndStart.addEventListener('click', () => commitImportedExam(true));

    document.getElementById('btn-prev-question').addEventListener('click', () => {
      handleJumpToQuestion(state.currentQuestionIndex - 1);
    });
    document.getElementById('btn-next-question').addEventListener('click', () => {
      handleJumpToQuestion(state.currentQuestionIndex + 1);
    });
    document.getElementById('btn-clear-choice').addEventListener('click', handleClearChoice);

    document.getElementById('btn-toggle-nav-mobile').addEventListener('click', () => setMobileNavOpen(true));
    document.getElementById('btn-close-nav-mobile').addEventListener('click', () => setMobileNavOpen(false));
    document.getElementById('nav-backdrop').addEventListener('click', () => setMobileNavOpen(false));

    document.getElementById('btn-open-submit').addEventListener('click', openSubmitConfirmModal);
    document.getElementById('btn-cancel-submit').addEventListener('click', closeSubmitConfirmModal);
    document.getElementById('btn-confirm-submit').addEventListener('click', () => finalizeAndSubmit('completed'));

    document.getElementById('btn-back-home').addEventListener('click', goHome);
    document.getElementById('btn-retake-exam').addEventListener('click', () => {
      if (!state.currentResult) return;
      const entry = state.catalog.find((e) => e.id === state.currentResult.examId);
      if (!entry) return;
      showView('home');
      handleStartExam(entry);
    });

    document.getElementById('btn-export-result-excel').addEventListener('click', () => {
      if (!isTeacherUser()) {
        showToast('Chỉ giáo viên mới được xuất file Excel.', 'warning');
        return;
      }
      if (state.currentResult) {
        const mssv = state.currentResult.student?.studentId || 'sinhvien';
        exportResultsAsExcel([state.currentResult], `ket-qua_${mssv}_${state.currentResult.examId}.xlsx`);
      }
    });
    document.getElementById('btn-export-result-json').addEventListener('click', () => {
      if (!isTeacherUser()) return;
      if (state.currentResult) exportResultAsJson(state.currentResult);
    });
    document.getElementById('btn-export-result-csv').addEventListener('click', () => {
      if (!isTeacherUser()) return;
      if (state.currentResult) {
        const mssv = state.currentResult.student?.studentId || 'sinhvien';
        exportResultsAsCsv([state.currentResult], `ket-qua_${mssv}_${state.currentResult.examId}.csv`);
      }
    });

    document.getElementById('review-filters').addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn');
      if (!btn || !state.currentResult) return;
      state.reviewFilter = btn.dataset.filter || 'all';
      document.querySelectorAll('#review-filters .filter-btn').forEach((node) => {
        node.classList.toggle('active', node === btn);
      });
      renderReviewDetails(state.currentResult, state.reviewFilter);
    });

    document.getElementById('btn-export-history-excel').addEventListener('click', () => {
      if (!isTeacherUser()) {
        showToast('Chỉ giáo viên mới được xuất file Excel.', 'warning');
        return;
      }
      if (state.history.length === 0) {
        showToast('Chưa có lịch sử làm bài để xuất Excel.', 'warning');
        return;
      }
      exportResultsAsExcel(state.history);
      showToast('Đã xuất file Excel (.xlsx) tổng hợp kết quả.', 'success');
    });

    document.getElementById('btn-export-history-csv').addEventListener('click', () => {
      if (!isTeacherUser()) return;
      if (state.history.length === 0) {
        showToast('Chưa có lịch sử làm bài để xuất CSV.', 'warning');
        return;
      }
      exportResultsAsCsv(state.history);
      showToast('Đã xuất file CSV tổng hợp chuyên cần.', 'success');
    });

    document.getElementById('btn-clear-history').addEventListener('click', () => {
      if (!isTeacherUser()) return;
      if (state.history.length === 0) return;
      if (!global.confirm('Bạn có chắc muốn xóa toàn bộ lịch sử làm bài trên trình duyệt này?')) return;
      clearHistory();
      state.history = [];
      refreshHomeLists();
      showToast('Đã xóa lịch sử làm bài.', 'info');
    });

    document.getElementById('input-import-result').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const parsed = await readJsonFile(file);
        const valid = validateImportedResult(parsed);
        await openResultView(valid);
        showToast('Đã mở file kết quả bài làm.', 'success');
      } catch (err) {
        showToast(err.message, 'danger', 4500);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!state.activeAttempt || !state.activeExam || !dom.confirmModal.hidden) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleJumpToQuestion(state.currentQuestionIndex - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleJumpToQuestion(state.currentQuestionIndex + 1);
      } else if (/^[1-6]$/.test(e.key)) {
        const qId = state.activeAttempt.questionOrder[state.currentQuestionIndex];
        const optOrder = state.activeAttempt.optionOrderMap[qId] || [];
        const targetOptId = optOrder[Number(e.key) - 1];
        if (qId && targetOptId) {
          handleSelectOption(qId, targetOptId);
        }
      }
    });
  }

  async function init() {
    prefillFromUrlParamsIfEmpty();
    state.currentUser = loadAuthSession();
    renderAuthState(state.currentUser, false);

    state.history = loadHistory();
    bindEvents();
    await fetchCatalogAndRender();

    const restored = await tryRestoreActiveAttempt();
    if (!restored) {
      showView('home');
    }
  }

  init();
})(window);
