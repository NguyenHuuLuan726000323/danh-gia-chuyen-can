(function (global) {
  const CATALOG_PATH = 'assets/bai-kiem-tra/catalog.json';
  const FALLBACK_DEMO_PATH = 'assets/demo.json';
  const CUSTOM_PATH_PREFIX = 'custom:';

  async function fetchJson(path) {
    const response = await fetch(path, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Không thể tải "${path}" (HTTP ${response.status}).`);
    }
    try {
      return await response.json();
    } catch (_) {
      throw new Error(`File "${path}" không phải JSON hợp lệ.`);
    }
  }

  function validateExamData(raw) {
    if (!raw || typeof raw !== 'object') {
      throw new Error('Dữ liệu đề thi không hợp lệ.');
    }
    if (!raw.id || typeof raw.id !== 'string') {
      throw new Error('Đề thi thiếu trường "id".');
    }
    if (!raw.title || typeof raw.title !== 'string') {
      throw new Error(`Đề "${raw.id}" thiếu tên bài kiểm tra ("title").`);
    }
    const durationMinutes = Number(raw.durationMinutes);
    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
      throw new Error(`Đề "${raw.title}" có thời gian làm bài không hợp lệ.`);
    }
    if (!Array.isArray(raw.questions) || raw.questions.length === 0) {
      throw new Error(`Đề "${raw.title}" chưa có câu hỏi nào.`);
    }

    const questionIds = new Set();
    const normalizedQuestions = raw.questions.map((q, index) => {
      const label = `Câu #${index + 1}`;
      if (!q || typeof q !== 'object') {
        throw new Error(`${label} trong đề "${raw.title}" không hợp lệ.`);
      }
      if (!q.id || typeof q.id !== 'string') {
        throw new Error(`${label} thiếu mã "id".`);
      }
      if (questionIds.has(q.id)) {
        throw new Error(`Trùng mã câu hỏi "${q.id}" trong đề "${raw.title}".`);
      }
      questionIds.add(q.id);

      if (!q.content || typeof q.content !== 'string') {
        throw new Error(`${label} (${q.id}) thiếu nội dung câu hỏi.`);
      }
      if (!Array.isArray(q.options) || q.options.length < 2) {
        throw new Error(`${label} (${q.id}) phải có ít nhất 2 đáp án.`);
      }

      const optionIds = new Set();
      const normalizedOptions = q.options.map((opt, optIdx) => {
        if (!opt || !opt.id || typeof opt.text !== 'string') {
          throw new Error(`${label} (${q.id}), đáp án #${optIdx + 1} không hợp lệ.`);
        }
        if (optionIds.has(opt.id)) {
          throw new Error(`${label} (${q.id}) bị trùng mã đáp án "${opt.id}".`);
        }
        optionIds.add(opt.id);
        return { id: String(opt.id), text: opt.text };
      });

      if (!q.correctOptionId || !optionIds.has(q.correctOptionId)) {
        throw new Error(`${label} (${q.id}) có "correctOptionId" không khớp với danh sách đáp án.`);
      }

      const points = Number(q.points);
      return {
        id: q.id,
        type: q.type || 'single',
        content: q.content,
        image: typeof q.image === 'string' && q.image.trim() ? q.image.trim() : null,
        points: Number.isFinite(points) && points > 0 ? points : 1,
        options: normalizedOptions,
        correctOptionId: q.correctOptionId,
        explanation: typeof q.explanation === 'string' ? q.explanation : ''
      };
    });

    const passingScore = Number(raw.passingScore);
    const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    const warningThresholdSeconds = Number(settings.warningThresholdSeconds);

    return {
      id: raw.id,
      title: raw.title,
      subject: typeof raw.subject === 'string' && raw.subject.trim() ? raw.subject : 'Chuyên cần',
      description: typeof raw.description === 'string' ? raw.description : '',
      durationMinutes,
      passingScore: Number.isFinite(passingScore) && passingScore >= 0 && passingScore <= 10 ? passingScore : 5,
      settings: {
        allowShuffleQuestions: settings.allowShuffleQuestions !== false,
        allowShuffleOptions: settings.allowShuffleOptions !== false,
        warningThresholdSeconds:
          Number.isFinite(warningThresholdSeconds) && warningThresholdSeconds > 0
            ? warningThresholdSeconds
            : 60
      },
      questions: normalizedQuestions
    };
  }

  function normalizeCatalogEntries(entries) {
    return entries.map((entry) => ({
      id: entry.id,
      title: entry.title || 'Bài kiểm tra',
      subject: entry.subject || 'Chuyên cần',
      description: entry.description || '',
      durationMinutes: Number(entry.durationMinutes) || 10,
      questionCount: Number(entry.questionCount) || 0,
      passingScore: Number.isFinite(Number(entry.passingScore)) ? Number(entry.passingScore) : 5,
      filePath: entry.filePath,
      isCustom: Boolean(entry.isCustom)
    }));
  }

  function getCustomCatalogEntries() {
    const customExams = global.QuizApp?.storage?.loadCustomExams?.() || [];
    return customExams.map((exam) => ({
      id: exam.id,
      title: exam.title,
      subject: exam.subject || 'Đề đã nạp',
      description: exam.description || `Đề thi được nạp từ tệp (${exam.questions?.length || 0} câu).`,
      durationMinutes: Number(exam.durationMinutes) || 10,
      questionCount: Array.isArray(exam.questions) ? exam.questions.length : 0,
      passingScore: Number.isFinite(Number(exam.passingScore)) ? Number(exam.passingScore) : 5,
      filePath: `${CUSTOM_PATH_PREFIX}${exam.id}`,
      isCustom: true
    }));
  }

  async function loadBuiltinCatalog() {
    const fallback = global.QuizApp?.fallbackData;

    if (global.location.protocol === 'file:') {
      if (fallback && Array.isArray(fallback.catalog)) {
        return normalizeCatalogEntries(fallback.catalog);
      }
      throw new Error('Không tìm thấy dữ liệu đề thi nội bộ cho chế độ mở trực tiếp file://.');
    }

    try {
      const catalog = await fetchJson(CATALOG_PATH);
      if (catalog && Array.isArray(catalog.exams) && catalog.exams.length > 0) {
        return normalizeCatalogEntries(catalog.exams);
      }
    } catch (err) {
      console.warn('[examLoader] Không đọc được catalog.json, thử fallback:', err.message);
    }

    try {
      const demoRaw = await fetchJson(FALLBACK_DEMO_PATH);
      const demoExam = validateExamData(demoRaw);
      return [
        {
          id: demoExam.id,
          title: demoExam.title,
          subject: demoExam.subject,
          description: demoExam.description,
          durationMinutes: demoExam.durationMinutes,
          questionCount: demoExam.questions.length,
          passingScore: demoExam.passingScore,
          filePath: FALLBACK_DEMO_PATH,
          isCustom: false
        }
      ];
    } catch (err) {
      if (fallback && Array.isArray(fallback.catalog)) {
        return normalizeCatalogEntries(fallback.catalog);
      }
      throw err;
    }
  }

  async function loadExamCatalog() {
    const customEntries = getCustomCatalogEntries();
    const builtinEntries = await loadBuiltinCatalog();
    return [...customEntries, ...builtinEntries];
  }

  async function loadExamByPath(filePath) {
    if (typeof filePath === 'string' && filePath.startsWith(CUSTOM_PATH_PREFIX)) {
      const customId = filePath.slice(CUSTOM_PATH_PREFIX.length);
      const customExams = global.QuizApp?.storage?.loadCustomExams?.() || [];
      const found = customExams.find((item) => item && item.id === customId);
      if (!found) {
        throw new Error('Không tìm thấy đề thi đã nạp trong bộ nhớ trình duyệt.');
      }
      return validateExamData(found);
    }

    const fallback = global.QuizApp?.fallbackData;

    if (global.location.protocol === 'file:') {
      const embedded = fallback?.examsByPath?.[filePath];
      if (!embedded) {
        throw new Error(`Không tìm thấy đề "${filePath}" trong dữ liệu offline.`);
      }
      return validateExamData(embedded);
    }

    try {
      const raw = await fetchJson(filePath);
      return validateExamData(raw);
    } catch (err) {
      const embedded = fallback?.examsByPath?.[filePath];
      if (embedded) {
        console.warn(`[examLoader] Dùng bản dự phòng cho "${filePath}":`, err.message);
        return validateExamData(embedded);
      }
      throw err;
    }
  }

  global.QuizApp = global.QuizApp || {};
  global.QuizApp.loader = {
    validateExamData,
    loadExamCatalog,
    loadExamByPath
  };
})(window);
