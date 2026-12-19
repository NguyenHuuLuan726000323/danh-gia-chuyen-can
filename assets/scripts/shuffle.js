(function (global) {
  function shuffleArray(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildAttemptOrder(exam, { shuffleQuestions, shuffleOptions }) {
    const rawQuestionIds = exam.questions.map((q) => q.id);
    const questionOrder = shuffleQuestions ? shuffleArray(rawQuestionIds) : rawQuestionIds;

    const optionOrderMap = {};
    for (const question of exam.questions) {
      const rawOptionIds = question.options.map((opt) => opt.id);
      optionOrderMap[question.id] = shuffleOptions ? shuffleArray(rawOptionIds) : rawOptionIds;
    }

    return { questionOrder, optionOrderMap };
  }

  global.QuizApp = global.QuizApp || {};
  global.QuizApp.shuffle = {
    shuffleArray,
    buildAttemptOrder
  };
})(window);
