import { useEffect, useRef, useState } from 'react';

const defaultWeights = {
  TAB_HIDDEN: 5,
  WINDOW_BLUR: 5,
  FULLSCREEN_EXIT: 10,
  QUESTION_COPY: 20,
  QUESTION_PASTE: 20,
  SCREEN_SHARE_STOPPED: 15,
  CRITICAL_EVENT: 35,
};

const getRiskLevel = (score) => {
  if (score >= 90) return 'LOW';
  if (score >= 70) return 'MEDIUM';
  if (score >= 40) return 'HIGH';
  return 'CRITICAL';
};

const useIntegrityMonitor = ({ enabled, onViolation, interviewId, sessionId }) => {
  const [integrityScore, setIntegrityScore] = useState(100);
  const [violations, setViolations] = useState([]);
  const eventCounterRef = useRef(0);

  const recordViolation = (eventType, metadata = {}, severity = 'MEDIUM') => {
    if (!enabled) return;

    const nextCount = eventCounterRef.current + 1;
    eventCounterRef.current = nextCount;

    const violation = {
      id: `${eventType}-${nextCount}-${Date.now()}`,
      interviewId,
      sessionId,
      eventType,
      severity,
      metadata,
      sequenceNumber: nextCount,
      timestamp: new Date().toISOString(),
    };

    setViolations((prev) => [violation, ...prev]);
    setIntegrityScore((prev) => Math.max(0, prev - (defaultWeights[eventType] || 5)));

    if (onViolation) {
      onViolation(violation);
    }
  };

  useEffect(() => {
    if (!enabled) return undefined;

    const onVisibilityChange = () => {
      if (document.hidden) {
        recordViolation('TAB_HIDDEN', { visibilityState: document.visibilityState }, 'LOW');
      }
    };

    const onBlur = () => {
      recordViolation('WINDOW_BLUR', { type: 'window-blur' }, 'LOW');
    };

    const onCopy = (event) => {
      const target = event.target || {};
      const text = (target.value || target.textContent || '').toString();
      if (text && text.length > 0) {
        recordViolation('QUESTION_COPY', { textLength: text.length }, 'HIGH');
      }
    };

    const onPaste = () => {
      recordViolation('QUESTION_PASTE', { type: 'paste' }, 'HIGH');
    };

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        recordViolation('FULLSCREEN_EXIT', { fullscreen: false }, 'MEDIUM');
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    document.addEventListener('copy', onCopy);
    document.addEventListener('paste', onPaste);
    document.addEventListener('fullscreenchange', onFullscreenChange);

    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [enabled, interviewId, sessionId]);

  return {
    integrityScore,
    riskLevel: getRiskLevel(integrityScore),
    violations,
    recordViolation,
  };
};

export default useIntegrityMonitor;
