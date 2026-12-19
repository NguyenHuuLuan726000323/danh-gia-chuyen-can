(function (global) {
  function gradeAttempt(exam, attempt, status = 'completed') {
    const questionMap = new Map(exam.questions.map((q) => [q.id, q]));
    const orderedIds =
      Array.isArray(attempt.questionOrder) && attempt.questionOrder.length > 0
        ? attempt.questionOrder
        : exam.questions.map((q) => q.id);

    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    let earnedPoints = 0;
    let maxPoints = 0;

    const details = [];

    for (const qId of orderedIds) {
      const question = questionMap.get(qId);
      if (!question) continue;

      const qPoints = Number(question.points) > 0 ? Number(question.points) : 1;
      maxPoints += qPoints;

      const selectedOptionId = attempt.answers?.[qId] ?? null;
      const isSkipped = !selectedOptionId;
      const isCorrect = !isSkipped && selectedOptionId === question.correctOptionId;

      if (isSkipped) {
        skippedCount += 1;
      } else if (isCorrect) {
        correctCount += 1;
        earnedPoints += qPoints;
      } else {
        wrongCount += 1;
      }

      const orderedOptionIds = attempt.optionOrderMap?.[qId];
      const optMap = new Map(question.options.map((o) => [o.id, o]));
      const orderedOptions = Array.isArray(orderedOptionIds)
        ? orderedOptionIds.map((id) => optMap.get(id)).filter(Boolean)
        : question.options;

      details.push({
        questionId: question.id,
        content: question.content,
        image: question.image,
        options: orderedOptions,
        selectedOptionId,
        correctOptionId: question.correctOptionId,
        explanation: question.explanation || '',
        points: qPoints,
        isSkipped,
        isCorrect
      });
    }

    const totalQuestions = details.length;
    const answeredCount = correctCount + wrongCount;
    const score10 = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 10 * 100) / 100 : 0;
    const percentage = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 1000) / 10 : 0;
    const passingScore = Number.isFinite(exam.passingScore) ? exam.passingScore : 5;
    const passed = score10 >= passingScore;

    const startedMs = Date.parse(attempt.startedAt);
    const maxDurationSeconds = exam.durationMinutes * 60;
    const nowMs = Date.now();
    const submittedMs =
      status === 'timed_out' && attempt.deadlineAt
        ? Math.min(nowMs, attempt.deadlineAt)
        : nowMs;

    const elapsedSeconds = Number.isFinite(startedMs)
      ? Math.max(0, Math.round((submittedMs - startedMs) / 1000))
      : 0;
    const durationUsedSeconds = Math.min(maxDurationSeconds, elapsedSeconds);

    return {
      attemptId: attempt.attemptId,
      examId: exam.id,
      examTitle: exam.title,
      subject: exam.subject,
      passingScore,
      student: { ...attempt.student },
      config: { ...attempt.config },
      questionOrder: [...orderedIds],
      optionOrderMap: { ...attempt.optionOrderMap },
      answers: { ...attempt.answers },
      flaggedQuestions: Array.isArray(attempt.flaggedQuestions) ? [...attempt.flaggedQuestions] : [],
      status,
      startedAt: attempt.startedAt,
      deadlineAt: attempt.deadlineAt,
      submittedAt: new Date(submittedMs).toISOString(),
      durationUsedSeconds,
      summary: {
        totalQuestions,
        answeredCount,
        correctCount,
        wrongCount,
        skippedCount,
        earnedPoints,
        maxPoints,
        score10,
        percentage,
        passed
      },
      details
    };
  }

  function formatScore10(score) {
    const num = Number(score);
    if (!Number.isFinite(num)) return '0.00';
    return num.toFixed(2);
  }

  function validateImportedResult(raw) {
    if (!raw || typeof raw !== 'object') {
      throw new Error('File JSON không đúng định dạng đối tượng kết quả.');
    }
    if (!raw.examId || !raw.student?.studentId || !raw.summary || typeof raw.summary.score10 !== 'number') {
      throw new Error('File kết quả thiếu thông tin bắt buộc (examId, MSSV hoặc điểm số).');
    }
    return raw;
  }

  global.QuizApp = global.QuizApp || {};
  global.QuizApp.grader = {
    gradeAttempt,
    formatScore10,
    validateImportedResult
  };
})(window);
