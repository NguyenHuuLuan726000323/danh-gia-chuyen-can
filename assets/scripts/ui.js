(function (global) {
  const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

  function getFormatters() {
    return {
      formatDuration: global.QuizApp.timer.formatDuration,
      formatScore10: global.QuizApp.grader.formatScore10
    };
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function showView(viewName) {
    const views = {
      home: document.getElementById('view-home'),
      quiz: document.getElementById('view-quiz'),
      result: document.getElementById('view-result')
    };
    Object.entries(views).forEach(([key, node]) => {
      if (node) node.hidden = key !== viewName;
    });
  }

  function showBanner(message, type = 'info') {
    const banner = document.getElementById('app-banner');
    if (!banner) return;
    if (!message) {
      banner.hidden = true;
      banner.textContent = '';
      banner.className = 'banner';
      return;
    }
    banner.className = `banner banner-${type}`;
    banner.textContent = message;
    banner.hidden = false;
  }

  function showToast(message, type = 'info', durationMs = 3500) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = el('div', `toast toast-${type}`, message);
    container.appendChild(toast);
    global.setTimeout(() => {
      toast.remove();
    }, durationMs);
  }

  function renderAuthState(user, isQuizActive = false) {
    const pill = document.getElementById('header-student-pill');
    const text = document.getElementById('header-student-info');
    const btnOpenLogin = document.getElementById('btn-open-login');
    const btnLogout = document.getElementById('btn-logout');
    const guestBox = document.getElementById('auth-guest-box');
    const userBox = document.getElementById('auth-user-box');
    const startBtn = document.getElementById('btn-start-quiz-form');
    const btnImportExam = document.getElementById('btn-open-import-exam');
    const historyActions = document.getElementById('history-actions');
    const historySubtitle = document.getElementById('history-subtitle');
    const btnChangePin = document.getElementById('btn-change-teacher-pin');
    const btnResultExcel = document.getElementById('btn-export-result-excel');
    const btnResultCsv = document.getElementById('btn-export-result-csv');
    const btnResultJson = document.getElementById('btn-export-result-json');

    const isLoggedIn = Boolean(user && user.studentId);
    const isTeacher = isLoggedIn && user.role === 'teacher';

    if (pill && text) {
      if (isLoggedIn) {
        const rolePrefix = isTeacher ? 'Giáo viên' : 'Học sinh';
        const classPart = !isTeacher && user.className ? ` • ${user.className}` : '';
        text.textContent = `[${rolePrefix}] ${user.studentId} - ${user.fullName || ''}${classPart}`;
        pill.hidden = false;
      } else {
        pill.hidden = true;
        text.textContent = '';
      }
    }

    if (btnOpenLogin) btnOpenLogin.hidden = isLoggedIn;
    if (btnLogout) btnLogout.hidden = !isLoggedIn || isQuizActive;
    if (guestBox) guestBox.hidden = isLoggedIn;
    if (userBox) userBox.hidden = !isLoggedIn;

    // Quyền chỉ dành cho Giáo viên: Nạp đề & Xuất Excel/CSV/JSON
    if (btnImportExam) btnImportExam.hidden = !isTeacher;
    if (historyActions) historyActions.hidden = !isTeacher;
    if (btnChangePin) btnChangePin.hidden = !isTeacher;
    if (btnResultExcel) btnResultExcel.hidden = !isTeacher;
    if (btnResultCsv) btnResultCsv.hidden = !isTeacher;
    if (btnResultJson) btnResultJson.hidden = !isTeacher;

    if (historySubtitle) {
      if (!isLoggedIn) {
        historySubtitle.textContent = 'Đăng nhập để xem lịch sử làm bài của bạn.';
      } else if (isTeacher) {
        historySubtitle.textContent =
          'Lưu cục bộ trên trình duyệt; giáo viên có thể xuất Excel/CSV/JSON tổng hợp.';
      } else {
        historySubtitle.textContent = 'Danh sách các bài kiểm tra bạn đã hoàn thành.';
      }
    }

    if (isLoggedIn) {
      const roleBadge = document.getElementById('auth-user-role-badge');
      const idLabel = document.getElementById('auth-user-id-label');
      const mssvEl = document.getElementById('auth-user-mssv');
      const nameEl = document.getElementById('auth-user-name');
      const classEl = document.getElementById('auth-user-class');
      const classRow = document.getElementById('auth-user-class-row');

      if (roleBadge) {
        roleBadge.textContent = isTeacher ? 'Giáo viên' : 'Học sinh';
        roleBadge.className = `badge ${isTeacher ? 'badge-teacher' : 'badge-success'}`;
      }
      if (idLabel) idLabel.textContent = isTeacher ? 'Mã GV:' : 'MSSV:';
      if (mssvEl) mssvEl.textContent = user.studentId;
      if (nameEl) nameEl.textContent = user.fullName;
      if (classEl && classRow) {
        classEl.textContent = user.className || '';
        classRow.hidden = isTeacher || !user.className;
      }
    }

    if (startBtn) {
      startBtn.textContent = isLoggedIn ? 'Bắt đầu làm bài' : 'Đăng nhập để làm bài';
    }
  }

  function updateDefaultDurationLabel(catalog) {
    const examSelect = document.getElementById('select-exam');
    const durationSelect = document.getElementById('select-duration');
    if (!durationSelect) return;
    const defaultOpt = durationSelect.querySelector('option[value="default"]');
    if (!defaultOpt) return;

    const selectedExam = Array.isArray(catalog)
      ? catalog.find((e) => e.id === examSelect?.value) || catalog[0]
      : null;

    defaultOpt.textContent = selectedExam
      ? `Theo mặc định của đề (${selectedExam.durationMinutes} phút)`
      : 'Theo mặc định của đề';
  }

  function renderExamSelector(catalog) {
    const select = document.getElementById('select-exam');
    const startBtn = document.getElementById('btn-start-quiz-form');
    if (!select) return;

    const previousValue = select.value;
    select.innerHTML = '';

    if (!Array.isArray(catalog) || catalog.length === 0) {
      select.appendChild(el('option', '', 'Chưa có bài kiểm tra'));
      select.disabled = true;
      if (startBtn) startBtn.disabled = true;
      updateDefaultDurationLabel([]);
      return;
    }

    select.disabled = false;
    if (startBtn) startBtn.disabled = false;

    for (const exam of catalog) {
      const opt = document.createElement('option');
      opt.value = exam.id;
      opt.textContent = `${exam.title} (${exam.durationMinutes} phút)`;
      select.appendChild(opt);
    }

    if (previousValue && catalog.some((e) => e.id === previousValue)) {
      select.value = previousValue;
    } else {
      select.value = catalog[0].id;
    }
    updateDefaultDurationLabel(catalog);
  }

  function renderExamList(catalog, history, currentStudentId, handlers) {
    const onStartExam = typeof handlers === 'function' ? handlers : handlers?.onStartExam;
    const onDeleteCustomExam = typeof handlers === 'object' ? handlers?.onDeleteCustomExam : null;
    const isLoggedIn = typeof handlers === 'object' ? Boolean(handlers?.isLoggedIn) : Boolean(currentStudentId);
    const isTeacher = typeof handlers === 'object' ? Boolean(handlers?.isTeacher) : false;
    const { formatScore10 } = getFormatters();
    const container = document.getElementById('exam-list');
    if (!container) return;
    container.innerHTML = '';

    if (!Array.isArray(catalog) || catalog.length === 0) {
      container.appendChild(el('div', 'empty-state', 'Chưa có bài kiểm tra nào trong danh mục.'));
      return;
    }

    const normalizedMssv = (currentStudentId || '').trim().toLowerCase();

    for (const exam of catalog) {
      const card = el('article', 'exam-card');

      const top = el('div');
      const badges = el('div', 'exam-card-badges');
      badges.appendChild(
        el(
          'span',
          `badge ${exam.isCustom ? 'badge-warning' : 'badge-primary'}`,
          exam.isCustom ? `${exam.subject || 'Đề đã nạp'} • Tự nạp` : exam.subject || 'Chuyên cần'
        )
      );

      const matchedAttempts = history.filter((h) => {
        if (h.examId !== exam.id) return false;
        if (!normalizedMssv) return true;
        return String(h.student?.studentId || '').trim().toLowerCase() === normalizedMssv;
      });

      const latestAttempt = matchedAttempts[0] || null;
      if (latestAttempt) {
        const passed = Boolean(latestAttempt.summary?.passed);
        badges.appendChild(
          el(
            'span',
            `badge ${passed ? 'badge-success' : 'badge-warning'}`,
            passed ? 'Đã đạt' : 'Chưa đạt'
          )
        );
      } else {
        badges.appendChild(el('span', 'badge badge-neutral', 'Chưa làm'));
      }

      top.appendChild(badges);
      top.appendChild(el('h3', 'exam-card-title', exam.title));
      if (exam.description) {
        top.appendChild(el('p', 'exam-card-desc', exam.description));
      }

      const meta = el('div', 'exam-meta');
      const qLabel = exam.questionCount > 0 ? `${exam.questionCount} câu` : 'Nhiều câu';
      meta.appendChild(el('span', '', `Số câu: ${qLabel}`));
      meta.appendChild(el('span', '', `Thời gian: ${exam.durationMinutes} phút`));
      meta.appendChild(el('span', '', `Đạt: >= ${formatScore10(exam.passingScore)}/10`));

      const footer = el('div', 'exam-card-footer');
      if (latestAttempt) {
        const bestScore = Math.max(...matchedAttempts.map((a) => Number(a.summary?.score10 ?? 0)));
        const who = normalizedMssv
          ? `MSSV ${currentStudentId.trim()}`
          : `Gần nhất (${latestAttempt.student?.studentId || ''})`;
        footer.appendChild(
          el(
            'div',
            'exam-last-score',
            `${who}: ${formatScore10(latestAttempt.summary?.score10)}/10 (Cao nhất: ${formatScore10(bestScore)}/10 • ${matchedAttempts.length} lượt)`
          )
        );
      }

      const btnRow = el('div', 'exam-card-btn-row');
      const startLabel = !isLoggedIn
        ? 'Đăng nhập để làm bài'
        : latestAttempt
          ? 'Làm lại bài kiểm tra'
          : 'Bắt đầu làm bài';
      const startBtn = el('button', 'btn btn-primary', startLabel);
      startBtn.type = 'button';
      startBtn.addEventListener('click', () => onStartExam && onStartExam(exam));
      btnRow.appendChild(startBtn);

      if (isTeacher && exam.isCustom && typeof onDeleteCustomExam === 'function') {
        const delBtn = el('button', 'btn btn-ghost btn-sm text-danger', 'Xóa');
        delBtn.type = 'button';
        delBtn.title = 'Xóa đề đã nạp này';
        delBtn.addEventListener('click', () => onDeleteCustomExam(exam));
        btnRow.appendChild(delBtn);
      }

      footer.appendChild(btnRow);

      card.appendChild(top);
      card.appendChild(meta);
      card.appendChild(footer);
      container.appendChild(card);
    }
  }

  function renderHistoryList(
    history,
    { currentUser, onViewResult, onExportExcel, onExportJson }
  ) {
    const { formatDuration, formatScore10 } = getFormatters();
    const container = document.getElementById('history-list');
    if (!container) return;
    container.innerHTML = '';

    if (!currentUser || !currentUser.studentId) {
      container.appendChild(
        el('div', 'empty-state', 'Vui lòng đăng nhập để xem lịch sử làm bài.')
      );
      return;
    }

    const isTeacher = currentUser.role === 'teacher';
    const visibleHistory = isTeacher
      ? history
      : history.filter(
          (item) =>
            String(item?.student?.studentId || '').trim().toLowerCase() ===
            currentUser.studentId.trim().toLowerCase()
        );

    if (!Array.isArray(visibleHistory) || visibleHistory.length === 0) {
      container.appendChild(
        el(
          'div',
          'empty-state',
          isTeacher
            ? 'Chưa có học sinh nào nộp bài. Kết quả làm bài sẽ hiển thị tại đây.'
            : 'Bạn chưa hoàn thành bài kiểm tra nào.'
        )
      );
      return;
    }

    for (const item of visibleHistory) {
      const row = el('div', 'history-item');

      const main = el('div', 'history-main');
      main.appendChild(el('h4', '', item.examTitle || item.examId));

      const submittedText = item.submittedAt
        ? new Date(item.submittedAt).toLocaleString('vi-VN')
        : '';
      const studentText = `${item.student?.studentId || ''} - ${item.student?.fullName || ''}`;
      main.appendChild(
        el(
          'div',
          'history-meta',
          `${studentText} • Đúng ${item.summary?.correctCount ?? 0}/${item.summary?.totalQuestions ?? 0} • ${formatDuration(item.durationUsedSeconds)} • ${submittedText}`
        )
      );

      const right = el('div', 'history-right');
      const passed = Boolean(item.summary?.passed);
      right.appendChild(
        el('span', `badge ${passed ? 'badge-success' : 'badge-danger'}`, passed ? 'Đạt' : 'Chưa đạt')
      );
      right.appendChild(el('span', 'history-score', `${formatScore10(item.summary?.score10)}/10`));

      const viewBtn = el('button', 'btn btn-outline btn-sm', 'Xem lại');
      viewBtn.type = 'button';
      viewBtn.addEventListener('click', () => onViewResult(item));
      right.appendChild(viewBtn);

      if (isTeacher) {
        const excelBtn = el('button', 'btn btn-secondary btn-sm', 'Excel');
        excelBtn.type = 'button';
        excelBtn.title = 'Tải kết quả học sinh này dưới dạng Excel (.xlsx)';
        excelBtn.addEventListener('click', () => onExportExcel && onExportExcel(item));

        const jsonBtn = el('button', 'btn btn-ghost btn-sm', 'JSON');
        jsonBtn.type = 'button';
        jsonBtn.addEventListener('click', () => onExportJson(item));

        right.appendChild(excelBtn);
        right.appendChild(jsonBtn);
      }

      row.appendChild(main);
      row.appendChild(right);
      container.appendChild(row);
    }
  }

  function renderQuizHeader(exam) {
    document.getElementById('quiz-subject-badge').textContent = exam.subject;
    document.getElementById('quiz-title').textContent = exam.title;
  }

  function updateTimerDisplay({ remainingSeconds, level }) {
    const { formatDuration } = getFormatters();
    const display = document.getElementById('timer-display');
    const box = document.getElementById('timer-box');
    if (!display || !box) return;

    display.textContent = formatDuration(remainingSeconds);
    box.classList.remove('timer-warning', 'timer-critical');
    if (level === 'warning') {
      box.classList.add('timer-warning');
    } else if (level === 'critical') {
      box.classList.add('timer-critical');
    }
  }

  function renderActiveQuestion({ exam, attempt, currentIndex, onSelectOption, onToggleFlag }) {
    const total = attempt.questionOrder.length;
    const qId = attempt.questionOrder[currentIndex];
    const question = exam.questions.find((q) => q.id === qId);
    if (!question) return;

    document.getElementById('q-current-num').textContent = String(currentIndex + 1);
    document.getElementById('q-total-num').textContent = String(total);
    document.getElementById('q-points-badge').textContent = `(${question.points} điểm trọng số)`;
    document.getElementById('q-content').textContent = question.content;

    const imgWrap = document.getElementById('q-image-wrap');
    const imgEl = document.getElementById('q-image');
    if (question.image) {
      imgEl.src = question.image;
      imgWrap.hidden = false;
    } else {
      imgEl.removeAttribute('src');
      imgWrap.hidden = true;
    }

    const isFlagged = attempt.flaggedQuestions.includes(qId);
    const flagBtn = document.getElementById('btn-flag-question');
    flagBtn.classList.toggle('flagged', isFlagged);
    flagBtn.setAttribute('aria-pressed', String(isFlagged));
    document.getElementById('btn-flag-text').textContent = isFlagged
      ? 'Đã đánh dấu xem lại'
      : 'Đánh dấu xem lại';
    flagBtn.onclick = () => onToggleFlag(qId);

    const answeredCount = attempt.questionOrder.filter((id) => Boolean(attempt.answers[id])).length;
    const pct = total > 0 ? Math.round((answeredCount / total) * 100) : 0;
    document.getElementById('quiz-progress-fill').style.width = `${pct}%`;

    const optionsContainer = document.getElementById('q-options');
    optionsContainer.innerHTML = '';

    const optOrder = attempt.optionOrderMap[qId] || question.options.map((o) => o.id);
    const optMap = new Map(question.options.map((o) => [o.id, o]));
    const selectedId = attempt.answers[qId] || null;

    optOrder.forEach((optId, idx) => {
      const opt = optMap.get(optId);
      if (!opt) return;

      const isSelected = selectedId === opt.id;
      const btn = el('button', `option-item${isSelected ? ' selected' : ''}`);
      btn.type = 'button';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(isSelected));

      const label = OPTION_LABELS[idx] || String(idx + 1);
      btn.appendChild(el('span', 'option-prefix', label));
      btn.appendChild(el('span', 'option-text', opt.text));

      btn.addEventListener('click', () => onSelectOption(qId, opt.id));
      optionsContainer.appendChild(btn);
    });

    document.getElementById('btn-prev-question').disabled = currentIndex <= 0;
    const nextBtn = document.getElementById('btn-next-question');
    nextBtn.disabled = currentIndex >= total - 1;
    document.getElementById('btn-clear-choice').disabled = !selectedId;
  }

  function renderNavigator({ attempt, currentIndex, onJumpTo }) {
    const grid = document.getElementById('question-nav-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const total = attempt.questionOrder.length;
    let answeredCount = 0;

    attempt.questionOrder.forEach((qId, idx) => {
      const isAnswered = Boolean(attempt.answers[qId]);
      const isFlagged = attempt.flaggedQuestions.includes(qId);
      const isCurrent = idx === currentIndex;
      if (isAnswered) answeredCount += 1;

      const classes = ['nav-btn'];
      if (isAnswered) classes.push('is-answered');
      if (isFlagged) classes.push('is-flagged');
      if (isCurrent) classes.push('is-current');

      const btn = el('button', classes.join(' '), String(idx + 1));
      btn.type = 'button';
      btn.title = `Câu ${idx + 1}${isAnswered ? ' (Đã làm)' : ' (Chưa làm)'}${isFlagged ? ' - Đánh dấu xem lại' : ''}`;
      btn.addEventListener('click', () => onJumpTo(idx));
      grid.appendChild(btn);
    });

    document.getElementById('nav-summary-text').textContent = `Đã làm ${answeredCount}/${total} câu`;
    document.getElementById('mobile-nav-progress').textContent = `${answeredCount}/${total}`;
  }

  function setMobileNavOpen(isOpen) {
    const panel = document.getElementById('navigator-panel');
    const backdrop = document.getElementById('nav-backdrop');
    if (!panel || !backdrop) return;
    panel.classList.toggle('open', isOpen);
    backdrop.hidden = !isOpen;
  }

  function renderResultSummary(result) {
    const { formatDuration, formatScore10 } = getFormatters();
    const s = result.summary || {};
    const passed = Boolean(s.passed);
    const passingScore = Number.isFinite(result.passingScore) ? result.passingScore : 5;

    const badge = document.getElementById('result-status-badge');
    badge.className = `badge ${passed ? 'badge-success' : 'badge-danger'}`;
    const timeoutSuffix = result.status === 'timed_out' ? ' • Hết giờ tự nộp' : '';
    badge.textContent = `${passed ? 'Đạt chuyên cần' : 'Chưa đạt'} (Ngưỡng >= ${formatScore10(passingScore)}/10)${timeoutSuffix}`;

    document.getElementById('result-exam-title').textContent = result.examTitle || result.examId;
    const classPart = result.student?.className ? ` • Lớp: ${result.student.className}` : '';
    document.getElementById('result-student-line').textContent =
      `MSSV: ${result.student?.studentId || ''} • Họ tên: ${result.student?.fullName || ''}${classPart}`;

    const showcase = document.getElementById('score-showcase');
    showcase.classList.remove('is-passed', 'is-failed');
    showcase.classList.add(passed ? 'is-passed' : 'is-failed');

    document.getElementById('result-score-10').textContent = formatScore10(s.score10);
    document.getElementById('stat-correct').textContent = String(s.correctCount ?? 0);
    document.getElementById('stat-wrong').textContent = String(s.wrongCount ?? 0);
    document.getElementById('stat-skipped').textContent = String(s.skippedCount ?? 0);
    document.getElementById('stat-duration').textContent = formatDuration(result.durationUsedSeconds);
  }

  function renderReviewDetails(result, filter = 'all') {
    const container = document.getElementById('review-list');
    if (!container) return;
    container.innerHTML = '';

    const details = Array.isArray(result.details) ? result.details : [];
    if (details.length === 0) {
      container.appendChild(
        el(
          'div',
          'empty-state',
          'Không có dữ liệu chi tiết từng câu hỏi cho bản ghi này (chỉ có thông tin tổng điểm).'
        )
      );
      return;
    }

    const filtered = details
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => {
        if (filter === 'correct') return item.isCorrect;
        if (filter === 'wrong') return !item.isCorrect && !item.isSkipped;
        if (filter === 'skipped') return item.isSkipped;
        return true;
      });

    if (filtered.length === 0) {
      container.appendChild(el('div', 'empty-state', 'Không có câu hỏi nào thuộc nhóm lọc này.'));
      return;
    }

    for (const { item, index } of filtered) {
      const stateClass = item.isSkipped
        ? 'review-skipped'
        : item.isCorrect
          ? 'review-correct'
          : 'review-wrong';

      const card = el('article', `review-item ${stateClass}`);
      const head = el('div', 'review-item-head');
      head.appendChild(el('strong', '', `Câu ${index + 1}`));

      const statusBadge = item.isSkipped
        ? el('span', 'badge badge-warning', 'Bỏ qua')
        : item.isCorrect
          ? el('span', 'badge badge-success', 'Đúng')
          : el('span', 'badge badge-danger', 'Sai');
      head.appendChild(statusBadge);
      card.appendChild(head);

      card.appendChild(el('p', 'review-question', item.content));

      if (item.image) {
        const imgWrap = el('div', 'question-image-wrap');
        const img = document.createElement('img');
        img.src = item.image;
        img.alt = 'Hình minh họa câu hỏi';
        imgWrap.appendChild(img);
        card.appendChild(imgWrap);
      }

      const optsBox = el('div', 'review-options');
      (item.options || []).forEach((opt, optIdx) => {
        const isCorrectOpt = opt.id === item.correctOptionId;
        const isSelectedOpt = opt.id === item.selectedOptionId;
        const classes = ['review-opt'];
        if (isCorrectOpt) classes.push('opt-correct');
        else if (isSelectedOpt) classes.push('opt-wrong-selected');

        const optRow = el('div', classes.join(' '));
        const label = OPTION_LABELS[optIdx] || String(optIdx + 1);
        optRow.appendChild(el('span', '', `${label}. ${opt.text}`));

        if (isCorrectOpt && isSelectedOpt) {
          optRow.appendChild(el('span', '', 'Bạn chọn (Đúng)'));
        } else if (isCorrectOpt) {
          optRow.appendChild(el('span', '', 'Đáp án đúng'));
        } else if (isSelectedOpt) {
          optRow.appendChild(el('span', '', 'Bạn chọn'));
        }

        optsBox.appendChild(optRow);
      });
      card.appendChild(optsBox);

      if (item.explanation) {
        const exp = el('div', 'review-explanation');
        const strong = el('strong', '', 'Giải thích: ');
        exp.appendChild(strong);
        exp.appendChild(document.createTextNode(item.explanation));
        card.appendChild(exp);
      }

      container.appendChild(card);
    }
  }

  function renderImportedExamPreview(draftExam, onSelectCorrectOption) {
    const list = document.getElementById('import-preview-list');
    const summary = document.getElementById('import-preview-summary');
    if (!list || !summary) return;

    list.innerHTML = '';
    const total = draftExam.questions.length;
    const fromFileCount = draftExam.questions.filter((q) => q.answerSource === 'file').length;
    const autoCount = draftExam.questions.filter((q) => q.answerSource === 'auto').length;
    const readyCount = draftExam.questions.filter((q) => Boolean(q.correctOptionId)).length;

    if (fromFileCount === total) {
      summary.textContent = `Đã nhận diện ${total} câu hỏi • Tự nhận diện đáp án từ file: ${fromFileCount}/${total}.`;
    } else if (readyCount === total) {
      summary.textContent = `Đã nhận diện ${total} câu hỏi (Từ file: ${fromFileCount}, Tự chọn sẵn: ${autoCount}). Có thể lưu làm bài ngay hoặc bấm sửa từng câu.`;
    } else {
      summary.textContent = `Đã nhận diện ${total} câu hỏi • Đã có đáp án: ${readyCount}/${total}. Hãy chọn đáp án đúng cho câu viền vàng.`;
    }

    draftExam.questions.forEach((q, idx) => {
      const card = el('div', `preview-q-card${q.correctOptionId ? '' : ' missing-answer'}`);
      const head = el('div', 'preview-q-head');
      head.appendChild(el('p', 'preview-q-title', `Câu ${idx + 1}: ${q.content}`));

      let badgeText = 'Chưa có đáp án';
      let badgeClass = 'badge badge-warning';
      if (q.answerSource === 'file') {
        badgeText = 'Từ file';
        badgeClass = 'badge badge-success';
      } else if (q.answerSource === 'auto') {
        badgeText = 'Tự chọn sẵn';
        badgeClass = 'badge badge-primary';
      } else if (q.correctOptionId) {
        badgeText = 'Đã chọn';
        badgeClass = 'badge badge-success';
      }
      head.appendChild(el('span', badgeClass, badgeText));
      card.appendChild(head);

      const optsGrid = el('div', 'preview-opts-grid');
      q.options.forEach((opt, optIdx) => {
        const prefix = OPTION_LABELS[optIdx] || opt.id.toUpperCase();
        const isCorrect = q.correctOptionId === opt.id;
        const btn = el(
          'button',
          `preview-opt-pill${isCorrect ? ' is-correct' : ''}`,
          `${prefix}. ${opt.text}${isCorrect ? ' ✓' : ''}`
        );
        btn.type = 'button';
        btn.addEventListener('click', () => onSelectCorrectOption(idx, opt.id));
        optsGrid.appendChild(btn);
      });

      card.appendChild(optsGrid);
      list.appendChild(card);
    });
  }

  global.QuizApp = global.QuizApp || {};
  global.QuizApp.ui = {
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
  };
})(window);
