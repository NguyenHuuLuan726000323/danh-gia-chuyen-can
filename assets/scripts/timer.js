(function (global) {
  function formatDuration(totalSeconds) {
    const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const seconds = safe % 60;

    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');
    if (hours > 0) {
      return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
    }
    return `${mm}:${ss}`;
  }

  function createCountdown({
    deadlineAt,
    warningThresholdSeconds = 60,
    onTick,
    onExpire
  }) {
    let intervalId = null;
    let expiredTriggered = false;

    function evaluate() {
      const remainingMs = deadlineAt - Date.now();
      const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));

      let level = 'normal';
      if (remainingSeconds <= 15) {
        level = 'critical';
      } else if (remainingSeconds <= warningThresholdSeconds) {
        level = 'warning';
      }

      if (typeof onTick === 'function') {
        onTick({ remainingSeconds, level });
      }

      if (remainingSeconds <= 0 && !expiredTriggered) {
        expiredTriggered = true;
        stop();
        if (typeof onExpire === 'function') {
          onExpire();
        }
      }
    }

    function start() {
      stop();
      evaluate();
      if (!expiredTriggered) {
        intervalId = global.setInterval(evaluate, 500);
      }
    }

    function stop() {
      if (intervalId !== null) {
        global.clearInterval(intervalId);
        intervalId = null;
      }
    }

    start();
    return { stop };
  }

  global.QuizApp = global.QuizApp || {};
  global.QuizApp.timer = {
    formatDuration,
    createCountdown
  };
})(window);
