import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Video, VideoOff, Mic, MicOff, Share2, Send, Code } from 'lucide-react';
import { getSocket } from '../services/socket';
import { interviewService, chatService, integrityService, submissionService } from '../services/api';
import toast from 'react-hot-toast';
import Editor from '@monaco-editor/react';
import Peer from 'simple-peer';
import useAuthStore from '../store/authStore';

const InterviewRoom = ({ interviewId }) => {
  const { user } = useAuthStore();
  const currentUserId = user?.id || user?._id;
  const [interview, setInterview] = useState(null);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [activeTab, setActiveTab] = useState('code'); // 'code', 'chat'
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [code, setCode] = useState('// Write your code here\n');
  const [participants, setParticipants] = useState([]);
  const [session, setSession] = useState(null);
  const [interviewOpenAt, setInterviewOpenAt] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [answer, setAnswer] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [isStartingInterview, setIsStartingInterview] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  const [codeOutput, setCodeOutput] = useState(null);
  const [precheck, setPrecheck] = useState({ camera: false, microphone: false, speaker: false, browser: true, network: true });
  const [selectedCandidateId, setSelectedCandidateId] = useState('');
  const [evaluationError, setEvaluationError] = useState('');
  const [isEndingInterview, setIsEndingInterview] = useState(false);
  const [evaluation, setEvaluation] = useState({
    rating: { communication: '', technicalKnowledge: '', problemSolving: '', codeQuality: '', overall: '' },
    comments: '',
    strengths: '',
    areasOfImprovement: '',
    codeReviewNotes: '',
  });
  const videoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const socketRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const messagesEndRef = useRef(null);
  const pendingSignalsRef = useRef([]);

  const fetchInterview = useCallback(async () => {
    try {
      const response = await interviewService.getInterview(interviewId);
      const loadedInterview = response.data.data.interview || response.data.data;
      setInterview(loadedInterview);
      setInterviewOpenAt(null);

      if (user?.role === 'candidate') {
        const candidate = loadedInterview.candidates?.find((entry) => (entry.userId?._id || entry.userId)?.toString() === currentUserId);
        if (candidate && loadedInterview.secretLink) {
          try {
            const sessionResponse = await interviewService.joinInterviewById(interviewId);
            setSession(sessionResponse.data.data.session);
          } catch (error) {
            const message = error.response?.data?.message;
            if (message === 'INTERVIEW_NOT_OPEN') {
              const scheduledAt = new Date(loadedInterview.scheduledAt || loadedInterview.scheduledDate);
              const earlyJoinMinutes = Number(loadedInterview.allowedEarlyJoinWindow ?? 10);
              setInterviewOpenAt(new Date(scheduledAt.getTime() - earlyJoinMinutes * 60000));
              return;
            }
            throw new Error(message || 'Unable to access the interview');
          }
        }
      }
    } catch (error) {
      toast.error(error.message || 'Failed to load interview');
    }
  }, [currentUserId, interviewId, user?.role]);

  useEffect(() => {
    fetchInterview();
  }, [fetchInterview]);

  useEffect(() => {
    const candidate = interview?.candidates?.find((entry) => entry.status === 'accepted') || interview?.candidates?.[0];
    const candidateId = candidate?.userId?._id || candidate?.userId;
    const selectedCandidate = interview?.candidates?.find((entry) =>
      (entry.userId?._id || entry.userId)?.toString() === selectedCandidateId
    );
    const hasAcceptedCandidate = interview?.candidates?.some((entry) => entry.status === 'accepted');
    if (candidateId && (!selectedCandidate || (hasAcceptedCandidate && selectedCandidate.status !== 'accepted'))) {
      setSelectedCandidateId(candidateId.toString());
    }
  }, [interview, selectedCandidateId]);

  const createPeerConnection = useCallback((participantId, initiator) => {
    if (!participantId || !localStreamRef.current || peerRef.current) return;
    const peer = new Peer({ initiator, trickle: true, stream: localStreamRef.current });
    peer.on('signal', (signal) => {
      if (signal.type === 'offer') socketRef.current?.emit('offer', { interviewId, to: participantId, offer: signal });
      else if (signal.type === 'answer') socketRef.current?.emit('answer', { interviewId, to: participantId, answer: signal });
      else if (signal.candidate) socketRef.current?.emit('ice-candidate', { interviewId, to: participantId, candidate: signal });
    });
    peer.on('stream', (stream) => {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = stream;
    });
    peer.on('error', (error) => {
      if (error.code !== 'ERR_DATA_CHANNEL') toast.error(`Video connection error: ${error.message}`);
    });
    peer.on('close', () => { peerRef.current = null; });
    peerRef.current = peer;
    pendingSignalsRef.current.splice(0).forEach(({ signal }) => {
      if (peerRef.current && !peerRef.current.destroyed) peerRef.current.signal(signal);
    });
    console.log('[WEBRTC] Peer connection created');
  }, [interviewId]);

  useEffect(() => {
    if (!interviewOpenAt) return undefined;

    const retryDelay = Math.max(interviewOpenAt.getTime() - Date.now(), 0) + 1000;
    const retryTimer = window.setTimeout(fetchInterview, retryDelay);

    return () => window.clearTimeout(retryTimer);
  }, [fetchInterview, interviewOpenAt]);

  const workflowState = session?.workflowState || interview?.currentState || interview?.status;

  const initializeSocket = useCallback(() => {
    socketRef.current = getSocket();

    if (!socketRef.current) {
      return;
    }

    socketRef.current?.on('session-terminated', (data) => {
      toast.error(data.reason || 'Your interview session was terminated due to a policy violation.');
      window.location.href = '/dashboard/candidate';
    });

    socketRef.current?.on('integrity-violation', (data) => {
      toast.error(`Integrity alert: ${data.eventType || 'Policy violation'}`);
    });

    socketRef.current?.emit('join-interview', { interviewId }, (result) => {
      if (!result?.ok) toast.error(result?.message || 'Unable to join interview room');
    });

    socketRef.current?.on('user-joined', (data) => {
      setParticipants(data.participants);
      const otherParticipant = data.participants?.find((participant) => participant.userId !== currentUserId);
      if (otherParticipant) createPeerConnection(otherParticipant.userId, user?.role === 'candidate');
      toast.success('A participant joined');
    });

    socketRef.current?.on('interview_started', (data) => {
      setSession((current) => ({ ...(current || {}), ...(data.session || {}), workflowState: 'question_active', currentQuestionId: data.question?.questionId }));
      fetchInterview();
      toast.success('Interviewer has started the interview.');
    });

    socketRef.current?.on('workflow_updated', fetchInterview);
    socketRef.current?.on('candidate_joined', fetchInterview);
    socketRef.current?.on('candidate_responses_complete', () => {
      fetchInterview();
      toast('Candidate responses are ready for your evaluation.');
    });
    socketRef.current?.on('interview_completed', (data) => {
      fetchInterview();
      if (user?.role === 'candidate' && data.candidateId?.toString() === currentUserId) {
        setSession((current) => ({ ...(current || {}), workflowState: 'completed', status: 'completed' }));
      }
    });

    socketRef.current?.on('offer', (data) => {
      if (!peerRef.current && localStreamRef.current) createPeerConnection(data.from, false);
      if (peerRef.current && !peerRef.current.destroyed) peerRef.current.signal(data.offer);
      else pendingSignalsRef.current.push({ signal: data.offer });
    });
    socketRef.current?.on('answer', (data) => {
      if (peerRef.current && !peerRef.current.destroyed) peerRef.current.signal(data.answer);
      else pendingSignalsRef.current.push({ signal: data.answer });
    });
    socketRef.current?.on('ice-candidate', (data) => {
      if (peerRef.current && !peerRef.current.destroyed) peerRef.current.signal(data.candidate);
      else pendingSignalsRef.current.push({ signal: data.candidate });
    });

    socketRef.current?.on('user-left', (data) => {
      setParticipants(data.participants);
      toast.info('A participant left');
    });

    socketRef.current?.on('receive-message', (data) => {
      setMessages(prev => [...prev, {
        sender: data.userId,
        message: data.message,
        timestamp: data.timestamp,
      }]);
    });

    socketRef.current?.on('code-update', (data) => {
      if (data.userId !== currentUserId) {
        setCode(data.code);
      }
    });

    socketRef.current?.on('video-toggled', () => {
      // Handle remote video toggle
    });

    socketRef.current?.on('audio-toggled', () => {
      // Handle remote audio toggle
    });

    return () => {
      ['session-terminated', 'integrity-violation', 'user-joined', 'interview_started', 'workflow_updated', 'candidate_joined', 'candidate_responses_complete', 'interview_completed', 'offer', 'answer', 'ice-candidate', 'user-left', 'receive-message', 'code-update', 'video-toggled', 'audio-toggled'].forEach((event) => socketRef.current?.off(event));
      socketRef.current?.emit('leave-interview', { interviewId });
    };
  }, [createPeerConnection, currentUserId, fetchInterview, interviewId, user?.role]);

  useEffect(() => {
    if (interview && (user?.role !== 'candidate' || session?._id)) {
      return initializeSocket();
    }
    return undefined;
  }, [interview, session?._id, user?.role, initializeSocket]);

  useEffect(() => {
    if (workflowState === 'precheck' || workflowState === 'active' || workflowState === 'question_active') initializeMedia();
  }, [workflowState]);

  useEffect(() => {
    const video = videoRef.current;
    const stream = localStreamRef.current;
    if (!video || !stream) return;
    video.srcObject = stream;
    video.play().catch(() => {});
  }, [workflowState, interview]);

  useEffect(() => {
    const otherParticipant = participants.find((participant) => participant.userId !== currentUserId);
    if (otherParticipant && localStreamRef.current && !peerRef.current) {
      createPeerConnection(otherParticipant.userId, user?.role === 'candidate');
    }
  }, [createPeerConnection, currentUserId, mediaReady, participants, user?.role]);

  useEffect(() => {
    if (!session?.endAt || !['active', 'question_active', 'submitting', 'evaluating'].includes(workflowState)) return undefined;
    const updateTimer = () => setRemainingSeconds(Math.max(0, Math.ceil((new Date(session.endAt).getTime() - Date.now()) / 1000)));
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    const heartbeat = setInterval(() => interviewService.heartbeat(interviewId, session._id).then((response) => setSession(response.data.data.session)).catch(() => {}), 10000);
    return () => { clearInterval(timer); clearInterval(heartbeat); };
  }, [interviewId, session?.endAt, session?._id, workflowState]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const initializeMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
      setPrecheck((current) => ({ ...current, camera: true, microphone: true, speaker: true }));
      setMediaReady(true);
      console.log('[WEBRTC] Local stream ready');
    } catch (error) {
      setMediaReady(false);
      setPrecheck((current) => ({ ...current, camera: false, microphone: false }));
      toast.error(`Camera/microphone unavailable: ${error.message}`);
    }
  };

  const completeStage = async (stage) => {
    if (isSubmitting) return;
    try {
      setIsSubmitting(true);
      const response = await interviewService.completeWorkflowStage(interviewId, stage);
      setInterview(response.data.data.interview);
      setSession(response.data.data.session);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Workflow stage cannot be completed yet');
    } finally {
      setIsSubmitting(false);
    }
  };

  const startAsInterviewer = async () => {
    const candidateId = selectedCandidateId || interview?.candidates?.[0]?.userId?._id || interview?.candidates?.[0]?.userId;
    if (!candidateId) {
      toast.error('No candidate is assigned to this interview.');
      return;
    }
    try {
      setIsStartingInterview(true);
      const response = await interviewService.startInterview(interviewId, candidateId);
      setInterview(response.data.data.interview);
      setSession(response.data.data.session);
      toast.success('Interview started.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Interview cannot be started yet.');
    } finally {
      setIsStartingInterview(false);
    }
  };

  const renderWorkflowGate = () => {
    if (user?.role !== 'candidate' || !interview) return null;
    const checksPassed = Object.values(precheck).every(Boolean);
    const labels = { camera: 'Camera', microphone: 'Microphone', speaker: 'Speaker', browser: 'Browser', network: 'Network' };
    if (!session) {
      const candidate = interview.candidates?.find((entry) => (entry.userId?._id || entry.userId)?.toString() === currentUserId);
      if (candidate && interviewOpenAt) {
        return <WorkflowGate
          title="Interview is not open yet"
          message={`Access opens at ${interviewOpenAt.toLocaleString()}. Return here after the opening time to enter the waiting room.`}
          action={fetchInterview}
          actionLabel="Check access"
        />;
      }
      return <WorkflowGate title="Interview unavailable" message="This interview is not available to your account." />;
    }
    if (workflowState === 'waiting') return <WorkflowGate title="Waiting to begin" message="The interview has not started. Begin your pre-check when you are ready." action={() => completeStage('precheck')} actionLabel="Begin pre-check" />;
    if (workflowState === 'precheck') return <WorkflowGate title="Pre-check" message="All required checks must pass before identity verification." checks={labels} checkValues={precheck} action={checksPassed ? () => completeStage('identity') : null} actionLabel="Continue to identity" />;
    if (workflowState === 'identity_verification') return <WorkflowGate title="Identity verification" message="Confirm your identity to continue to the interview rules." action={() => completeStage('consent')} actionLabel="Identity verified" />;
    if (workflowState === 'consent') return <WorkflowGate title="Interview rules and consent" message="Consent is required before secure interview mode can begin." action={() => completeStage('secure-mode')} actionLabel="Agree and continue" />;
    if (workflowState === 'secure_mode') return <WorkflowGate title="Secure interview mode" message="Secure mode is enabled for this session. Continue to the waiting room." action={() => completeStage('waiting-room')} actionLabel="Enter waiting room" />;
    if (workflowState === 'waiting_room' || workflowState === 'interviewer_ready') return <WorkflowGate title="Waiting room" message="You are all set. Please wait for the interviewer to start the interview." />;
    if (workflowState === 'evaluating') return <WorkflowGate title="Recruiter evaluation" message="Your interview responses are saved. The recruiter is reviewing the interview before the report is generated." action={() => { window.location.href = '/dashboard/candidate'; }} actionLabel="Return to dashboard" />;
    if (workflowState === 'completed') return <WorkflowGate title="Interview completed" message="Your interview is complete. The recruiter will notify you when the final decision is ready." action={() => { window.location.href = '/dashboard/candidate'; }} actionLabel="Return to dashboard" />;
    return null;
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsVideoEnabled(!isVideoEnabled);
      socketRef.current?.emit('toggle-video', { interviewId, enabled: !isVideoEnabled });
    }
  };

  const toggleAudio = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !track.enabled;
      });
      setIsAudioEnabled(!isAudioEnabled);
      socketRef.current?.emit('toggle-audio', { interviewId, enabled: !isAudioEnabled });
    }
  };

  const handleSendMessage = async () => {
    if (messageText.trim()) {
      const message = messageText.trim();
      try {
        await chatService.sendMessage({
          interviewId,
          message,
          messageType: 'text',
        });
      } catch (error) {
        toast.error(error.response?.data?.message || 'Message could not be saved.');
        return;
      }
      socketRef.current?.emit('send-message', {
        interviewId,
        message,
      });

      setMessages(prev => [...prev, {
        sender: currentUserId,
        senderName: `${user.firstName} ${user.lastName}`,
        message,
        timestamp: new Date(),
      }]);

      setMessageText('');
    }
  };

  const handleCodeChange = (value) => {
    const nextValue = value ?? '';
    setCode(nextValue);
    socketRef.current?.emit('code-update', {
      interviewId,
      code: nextValue,
    });
  };

  const handleShareScreen = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = stream.getVideoTracks()[0];
      const cameraTrack = localStreamRef.current?.getVideoTracks?.()[0];
      const videoSender = peerRef.current?._pc?.getSenders?.().find((sender) => sender.track?.kind === 'video');
      if (videoSender && screenTrack) await videoSender.replaceTrack(screenTrack);
      screenStreamRef.current = stream;
      socketRef.current?.emit('screen-share-started', { interviewId });
      setIsScreenSharing(true);

      stream.getTracks()[0].onended = () => {
        socketRef.current?.emit('screen-share-stopped', { interviewId });
        setIsScreenSharing(false);
        if (videoSender && cameraTrack) videoSender.replaceTrack(cameraTrack);
        screenStreamRef.current = null;
        if (videoRef.current) {
          videoRef.current.srcObject = localStreamRef.current;
        }
      };

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      toast.error('Failed to share screen');
    }
  };

  const handleLeaveInterview = async () => {
    try {
      await interviewService.leaveInterview(interviewId);
      socketRef.current?.emit('leave-interview', { interviewId });
      peerRef.current?.destroy();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
      }
      const dashboardPath = user?.role === 'interviewer' ? '/dashboard/interviewer' : user?.role === 'recruiter' ? '/dashboard/recruiter' : '/dashboard/candidate';
      window.location.href = dashboardPath;
    } catch (error) {
      toast.error('Failed to leave interview');
    }
  };

  const handleFinishInterview = async () => {
    if (!selectedCandidateId || !evaluation.comments.trim() || Object.values(evaluation.rating).some((value) => !value)) {
      toast.error('Add recruiter notes and complete all ratings before ending the interview.');
      return;
    }

    try {
      setIsEndingInterview(true);
      const feedback = {
        ...evaluation,
        strengths: evaluation.strengths.split('\n').map((item) => item.trim()).filter(Boolean),
        areasOfImprovement: evaluation.areasOfImprovement.split('\n').map((item) => item.trim()).filter(Boolean),
      };
      const response = await interviewService.endInterview(interviewId, selectedCandidateId, feedback);
      const data = response.data.data;
      setInterview(data.interview);
      setSession(data.session);
      setEvaluationError(data.evaluationError || '');
      if (data.evaluation?.report) {
        window.location.href = `/recruiter/interviews/${interviewId}/report/${selectedCandidateId}`;
      } else {
        toast.error(data.evaluationError || 'Interview completed, but an AI report could not be generated.');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to complete the interview.');
    } finally {
      setIsEndingInterview(false);
    }
  };

  const handleRetryEvaluation = async () => {
    try {
      const response = await interviewService.evaluateInterview(interviewId, selectedCandidateId);
      setEvaluationError('');
      if (response.data.data.report) {
        window.location.href = `/recruiter/interviews/${interviewId}/report/${selectedCandidateId}`;
      }
    } catch (error) {
      const message = error.response?.data?.message || 'AI report generation failed.';
      setEvaluationError(message);
      toast.error(message);
    }
  };

  const handleRunCode = async () => {
    const questionId = session?.currentQuestionId?._id || session?.currentQuestionId || interview?.questions?.find((item) => (item.questionId?._id || item.questionId)?.toString() === (session?.currentQuestionId?._id || session?.currentQuestionId)?.toString())?.questionId?._id || interview?.questions?.find((item) => (item.questionId?._id || item.questionId)?.toString() === (session?.currentQuestionId?._id || session?.currentQuestionId)?.toString())?.questionId || interview?.questions?.[0]?.questionId?._id || interview?.questions?.[0]?.questionId;

    if (!questionId || !code.trim()) {
      toast.error('Write code before running it.');
      return;
    }

    try {
      setIsRunningCode(true);
      setCodeOutput(null);
      const submissionResponse = await submissionService.submitCode({
        interviewId,
        questionId,
        code,
        language,
      });
      const submissionId = submissionResponse?.data?.data?.submission?._id;

      if (!submissionId) {
        throw new Error('No submission ID returned');
      }

      const executionResponse = await submissionService.executeCode(submissionId, { language, testInput: '' });
      const execution = executionResponse?.data?.data?.execution;
      const submission = executionResponse?.data?.data?.submission;
      const outputText = execution?.output || submission?.output || 'Code executed successfully with no console output.';
      const errorText = submission?.error || execution?.error || null;

      setCodeOutput({
        output: outputText,
        error: errorText,
        executionTime: execution?.executionTime || submission?.executionTime || null,
      });
      toast.success('Code executed successfully.');
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Unable to run code';
      setCodeOutput({ output: '', error: message });
      toast.error(message);
    } finally {
      setIsRunningCode(false);
    }
  };

  const handleSubmitAnswer = async () => {
    const questionId = session?.currentQuestionId?._id || session?.currentQuestionId || interview?.questions?.find((item) => (item.questionId?._id || item.questionId)?.toString() === (session?.currentQuestionId?._id || session?.currentQuestionId)?.toString())?.questionId?._id || interview?.questions?.find((item) => (item.questionId?._id || item.questionId)?.toString() === (session?.currentQuestionId?._id || session?.currentQuestionId)?.toString())?.questionId || interview?.questions?.[0]?.questionId?._id || interview?.questions?.[0]?.questionId;

    if (!questionId || (!answer.trim() && !code.trim())) {
      toast.error('Provide an answer or code before submitting.');
      return;
    }
    try {
      setIsSubmitting(true);
      const response = await interviewService.submitInterviewQuestion(interviewId, questionId, { answer, code, language });
      setSession(response.data.data.session);
      setAnswer('');
      setCodeOutput(null);
      toast.success('Answer submitted.');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to submit answer');
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && interview?.secureMode) {
        const violation = {
          interviewId,
          sessionId: session?._id,
          eventType: 'WINDOW_BLUR',
          severity: 'MEDIUM',
          metadata: { visibilityState: document.visibilityState },
        };
        if (session?._id && session.status === 'active') {
          integrityService.logViolation(violation).catch(() => {});
          socketRef.current?.emit('violation-detected', violation);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [interview?.secureMode, interviewId, session?._id, session?.status]);

  const WorkflowGate = ({ title, message, action, actionLabel, checks, checkValues }) => (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-700 p-8 shadow-2xl">
        <p className="text-sm uppercase tracking-[0.2em] text-cyan-300">{workflowState?.replace(/_/g, ' ')}</p>
        <h1 className="mt-3 text-3xl font-bold">{title}</h1>
        <p className="mt-3 text-slate-300">{message}</p>
        {checks && <div className="mt-6 grid gap-3 sm:grid-cols-2">{Object.entries(checks).map(([key, label]) => <div key={key} className="rounded-lg border border-slate-700 p-3">{checkValues[key] ? '✓' : '○'} {label}</div>)}</div>}
        {action && <button onClick={action} className="mt-7 rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950">{actionLabel}</button>}
      </div>
    </div>
  );

  const gate = renderWorkflowGate();
  if (gate) return gate;
  if (!interview) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">Loading interview...</div>;
  }
  const currentQuestion = interview.questions?.find((question) => (question.questionId?._id || question.questionId)?.toString() === session?.currentQuestionId?.toString()) || interview.questions?.[0];

  return (
    <div className="min-h-screen overflow-hidden bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-3 shadow-lg sm:p-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div>
            <h1 className="max-w-[70vw] truncate text-lg font-bold sm:text-2xl">{interview?.title}</h1>
            <p className="text-blue-100 text-sm">{participants.length} participant(s) {workflowState === 'question_active' && `| ${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, '0')} remaining`}</p>
          </div>
          <button
            onClick={handleLeaveInterview}
            className="shrink-0 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold transition hover:bg-red-700 sm:px-4"
          >
            Leave
          </button>
          {user?.role !== 'candidate' && ['waiting_room', 'interviewer_ready'].includes(workflowState) && interview?.startMode === 'interviewer' && (
            <button
              onClick={startAsInterviewer}
              disabled={isStartingInterview}
              className="shrink-0 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60 sm:px-4"
            >
              {isStartingInterview ? 'Starting...' : 'Start interview'}
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex min-h-[calc(100vh-92px)] flex-col md:h-[calc(100vh-80px)] md:flex-row">
        {/* Video Section */}
        <div className="relative flex min-h-[52vh] flex-1 flex-col items-center justify-center overflow-hidden bg-gray-800 p-3 sm:p-4 md:min-h-0">
          <div className="w-full h-full rounded-lg bg-black overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              onLoadedMetadata={(event) => event.currentTarget.play().catch(() => {})}
              className="w-full h-full object-cover"
            />
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              onLoadedMetadata={(event) => event.currentTarget.play().catch(() => {})}
              className="absolute right-5 top-5 h-28 w-40 rounded-lg border border-white/30 bg-gray-900 object-cover sm:h-36 sm:w-52"
            />
          </div>

          {/* Video Controls */}
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex space-x-4">
            <button
              onClick={toggleAudio}
              className={`p-3 rounded-full transition ${
                isAudioEnabled
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {isAudioEnabled ? <Mic size={24} /> : <MicOff size={24} />}
            </button>

            <button
              onClick={toggleVideo}
              className={`p-3 rounded-full transition ${
                isVideoEnabled
                  ? 'bg-blue-600 hover:bg-blue-700'
                  : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {isVideoEnabled ? <Video size={24} /> : <VideoOff size={24} />}
            </button>

            <button
              onClick={handleShareScreen}
              className={`p-3 rounded-full transition ${
                isScreenSharing
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              <Share2 size={24} />
            </button>
          </div>
        </div>

        {/* Tools Section */}
        <div className="flex w-full flex-col border-t border-gray-700 bg-gray-800 md:w-96 md:border-l md:border-t-0">
          {/* Tabs */}
          <div className="flex border-b border-gray-700">
            <button
              onClick={() => setActiveTab('code')}
              className={`flex-1 py-3 px-4 font-semibold transition ${
                activeTab === 'code'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              <Code size={18} className="inline mr-2" />
              Code
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex-1 py-3 px-4 font-semibold transition ${
                activeTab === 'chat'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:text-white'
              }`}
            >
              Chat
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden">
            {activeTab === 'code' ? (
              <div className="h-full">
                {currentQuestion && <div className="border-b border-gray-700 p-3 text-sm text-gray-200">{currentQuestion.questionId?.question || currentQuestion.questionId?.title || 'Current interview question'}</div>}
                <textarea
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  placeholder="Write your answer or explanation..."
                  className="h-24 w-full resize-none border-b border-gray-700 bg-gray-900 p-3 text-sm text-white outline-none"
                />
                <div className="flex items-center gap-2 border-b border-gray-700 p-2">
                  <select value={language} onChange={(event) => setLanguage(event.target.value)} className="rounded bg-gray-700 px-2 py-1 text-sm text-white">
                    {(interview.programmingLanguages?.length ? interview.programmingLanguages : ['javascript', 'python', 'java']).map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                  <button
                    type="button"
                    onClick={handleRunCode}
                    disabled={isRunningCode || !code.trim()}
                    className="rounded bg-blue-600 px-3 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isRunningCode ? 'Running...' : 'Run code'}
                  </button>
                  <button type="button" onClick={handleSubmitAnswer} disabled={isSubmitting || (!code.trim() && !answer.trim())} className="ml-auto rounded bg-emerald-600 px-3 py-1.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50">
                    {isSubmitting ? 'Submitting...' : 'Submit answer'}
                  </button>
                </div>
                <Editor
                  height="100%"
                  language={language}
                  value={code}
                  onChange={handleCodeChange}
                  theme="vs-dark"
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    automaticLayout: true,
                  }}
                />
                {codeOutput && (
                  <div className="border-t border-gray-700 bg-gray-900 p-3 text-sm text-gray-200">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">Output</span>
                      {codeOutput.executionTime && <span className="text-xs text-gray-400">{codeOutput.executionTime} ms</span>}
                    </div>
                    {codeOutput.error ? (
                      <pre className="whitespace-pre-wrap break-words text-red-400">{codeOutput.error}</pre>
                    ) : (
                      <pre className="whitespace-pre-wrap break-words text-green-300">{codeOutput.output}</pre>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col h-full">
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map((msg, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`${
                        msg.sender === currentUserId
                          ? 'ml-auto bg-blue-600'
                          : 'mr-auto bg-gray-700'
                      } p-2 rounded-lg max-w-xs`}
                    >
                      <p className="text-sm">{msg.message}</p>
                      <p className="text-xs text-gray-300 mt-1">
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </p>
                    </motion.div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <div className="border-t border-gray-700 p-3">
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Type a message..."
                      className="flex-1 bg-gray-700 text-white px-3 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      onClick={handleSendMessage}
                      className="bg-blue-600 hover:bg-blue-700 p-2 rounded-lg transition"
                    >
                      <Send size={18} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {user?.role !== 'candidate' && ['active', 'question_active', 'evaluating'].includes(workflowState) && (
            <details open={workflowState === 'evaluating'} className="border-t border-gray-700 bg-gray-900 p-4">
              <summary className="cursor-pointer font-semibold text-white">Recruiter evaluation</summary>
              <div className="mt-4 space-y-3">
                <label className="block text-sm text-gray-300">
                  Candidate
                  <select
                    value={selectedCandidateId}
                    onChange={(event) => setSelectedCandidateId(event.target.value)}
                    className="mt-1 w-full rounded bg-gray-700 px-3 py-2 text-white"
                  >
                    {interview?.candidates?.map((entry) => {
                      const candidate = entry.userId;
                      const candidateId = candidate?._id || candidate;
                      const candidateName = candidate?.firstName ? `${candidate.firstName} ${candidate.lastName || ''}` : 'Candidate';
                      return <option key={candidateId} value={candidateId}>{candidateName} · {entry.status}</option>;
                    })}
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ['communication', 'Communication'],
                    ['technicalKnowledge', 'Technical performance'],
                    ['problemSolving', 'Problem solving'],
                    ['codeQuality', 'Code quality'],
                    ['overall', 'Overall'],
                  ].map(([field, label]) => (
                    <label key={field} className="text-sm text-gray-300">
                      {label}
                      <select
                        value={evaluation.rating[field]}
                        onChange={(event) => setEvaluation((current) => ({
                          ...current,
                          rating: { ...current.rating, [field]: event.target.value },
                        }))}
                        className="mt-1 w-full rounded bg-gray-700 px-3 py-2 text-white"
                      >
                        <option value="">Select rating</option>
                        {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} / 5</option>)}
                      </select>
                    </label>
                  ))}
                </div>
                <textarea
                  value={evaluation.comments}
                  onChange={(event) => setEvaluation((current) => ({ ...current, comments: event.target.value }))}
                  placeholder="Recruiter observations from the interview"
                  rows={3}
                  className="w-full rounded bg-gray-700 p-3 text-sm text-white placeholder:text-gray-400"
                />
                <textarea
                  value={evaluation.strengths}
                  onChange={(event) => setEvaluation((current) => ({ ...current, strengths: event.target.value }))}
                  placeholder="Observed strengths, one per line"
                  rows={2}
                  className="w-full rounded bg-gray-700 p-3 text-sm text-white placeholder:text-gray-400"
                />
                <textarea
                  value={evaluation.areasOfImprovement}
                  onChange={(event) => setEvaluation((current) => ({ ...current, areasOfImprovement: event.target.value }))}
                  placeholder="Observed improvement areas, one per line"
                  rows={2}
                  className="w-full rounded bg-gray-700 p-3 text-sm text-white placeholder:text-gray-400"
                />
                <textarea
                  value={evaluation.codeReviewNotes}
                  onChange={(event) => setEvaluation((current) => ({ ...current, codeReviewNotes: event.target.value }))}
                  placeholder="Code review notes"
                  rows={2}
                  className="w-full rounded bg-gray-700 p-3 text-sm text-white placeholder:text-gray-400"
                />
                <button
                  type="button"
                  onClick={handleFinishInterview}
                  disabled={isEndingInterview}
                  className="w-full rounded bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isEndingInterview ? 'Completing and generating report...' : 'Complete interview and generate report'}
                </button>
              </div>
            </details>
          )}

          {user?.role !== 'candidate' && evaluationError && workflowState === 'completed' && (
            <div className="border-t border-gray-700 bg-gray-900 p-4">
              <p className="mb-3 text-sm text-amber-300">Interview completed; report generation failed: {evaluationError}</p>
              <button type="button" onClick={handleRetryEvaluation} className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                Retry report generation
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InterviewRoom;
