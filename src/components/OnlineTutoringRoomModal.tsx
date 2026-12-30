import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Clock,
  Edit3,
  MonitorUp,
  Eraser,
  Trash2,
  Grid,
  Download,
  Lock,
  Unlock,
  Camera,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { SupportedLanguage, OnlineTutoringAssignment, OnlineTutoringSessionRecord } from '../types';
import { getInterviewTranslations } from '../data/interviewTranslations';
import { normalizeClassRoomId } from '../utils/tutorInterview';
import { syncManager } from '../utils/syncManager';

interface OnlineTutoringRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  assignment: OnlineTutoringAssignment;
  currentUser: {
    id: string;
    role: 'admin' | 'tutor' | 'parent';
    name: string;
    email?: string;
  };
  language?: SupportedLanguage;
  endCallLabel?: string;
  onSaveSessionRecord?: (record: OnlineTutoringSessionRecord) => void;
  showToast: (type: 'success' | 'error' | 'info', message: string, title?: string) => void;
}

type CallState = 'waiting' | 'connecting' | 'connected' | 'reconnecting' | 'ended';

export const OnlineTutoringRoomModal: React.FC<OnlineTutoringRoomModalProps> = (props) => {
  if (!props.isOpen) return null;
  return <OnlineTutoringRoomInner {...props} />;
};

const OnlineTutoringRoomInner: React.FC<OnlineTutoringRoomModalProps> = ({
  onClose,
  assignment,
  currentUser,
  language = 'en',
  endCallLabel,
  onSaveSessionRecord,
  showToast,
}) => {
  const tr = useMemo(() => getInterviewTranslations(language), [language]);
  const roomId = useMemo(
    () => normalizeClassRoomId(assignment.roomId, assignment.tutorId, assignment.parentId, assignment.id),
    [assignment.roomId, assignment.tutorId, assignment.parentId, assignment.id]
  );
  const maxDurationMinutes = assignment.maxDurationMinutes || 120;
  const totalSecondsTotal = maxDurationMinutes * 60;
  const roleHint: 'admin' | 'tutor' | 'parent' =
    currentUser.role === 'admin' ? 'admin' : currentUser.role === 'parent' ? 'parent' : 'tutor';
  const isInitiator = roleHint === 'tutor' || roleHint === 'admin';
  const peerId = useMemo(
    () => `${roleHint}-${Math.random().toString(36).slice(2, 10)}`,
    [roleHint, roomId]
  );

  const [secondsElapsed, setSecondsElapsed] = useState<number>(0);
  const [callState, setCallState] = useState<CallState>('waiting');
  const [signalingError, setSignalingError] = useState<string>('');
  const [hasTurnRelay, setHasTurnRelay] = useState<boolean>(false);
  const [turnStatus, setTurnStatus] = useState<'unknown' | 'configured' | 'missing' | 'placeholder'>('unknown');
  const [remoteAutoplayBlocked, setRemoteAutoplayBlocked] = useState<boolean>(false);
  const [remotePresent, setRemotePresent] = useState<boolean>(false);
  const [reconnectTick, setReconnectTick] = useState<number>(0);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [videoEnabled, setVideoEnabled] = useState<boolean>(true);
  const [audioOnlyMode, setAudioOnlyMode] = useState<boolean>(false);
  const [permissionDenied, setPermissionDenied] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [isScreenSharing, setIsScreenSharing] = useState<boolean>(false);

  // Whiteboard state
  const [whiteboardOpen, setWhiteboardOpen] = useState<boolean>(false);
  const [penColor, setPenColor] = useState<string>('#004AAD');
  const [penWidth] = useState<number>(4);
  const [isEraser, setIsEraser] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [studentCanDraw, setStudentCanDraw] = useState<boolean>(true);
  const [drawingHistory, setDrawingHistory] = useState<any[]>([]);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const cameraTrackRef = useRef<MediaStreamTrack | null>(null);
  const audioSenderRef = useRef<RTCRtpSender | null>(null);
  const videoSenderRef = useRef<RTCRtpSender | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const iceServersRef = useRef<RTCIceServer[]>([
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  ]);
  const activeRemotePeerIdRef = useRef<string>('');
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const sinceSeqRef = useRef<number>(0);
  const makingOfferRef = useRef<boolean>(false);
  const signalChainRef = useRef<Promise<void>>(Promise.resolve());
  const isUnmountedRef = useRef<boolean>(false);
  const explicitEndRef = useRef<boolean>(false);
  const missedPeerPollsRef = useRef<number>(0);
  const lastIceRestartAtRef = useRef<number>(0);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const facingModeRef = useRef<'user' | 'environment'>(facingMode);
  facingModeRef.current = facingMode;
  const audioOnlyRef = useRef<boolean>(audioOnlyMode);
  audioOnlyRef.current = audioOnlyMode;
  const audioEnabledRef = useRef<boolean>(audioEnabled);
  audioEnabledRef.current = audioEnabled;
  const videoEnabledRef = useRef<boolean>(videoEnabled);
  videoEnabledRef.current = videoEnabled;
  const userNameRef = useRef<string>(currentUser.name);
  userNameRef.current = currentUser.name;
  const tutorIdRef = useRef<string>(assignment.tutorId);
  tutorIdRef.current = assignment.tutorId;
  const tutorEmailRef = useRef<string | undefined>(assignment.tutorEmail);
  tutorEmailRef.current = assignment.tutorEmail;
  const parentIdRef = useRef<string>(assignment.parentId);
  parentIdRef.current = assignment.parentId;
  const parentEmailRef = useRef<string | undefined>(assignment.parentEmail);
  parentEmailRef.current = assignment.parentEmail;

  const sessionStartTimeRef = useRef<number>(Date.now());
  const hasLoggedSessionRef = useRef<boolean>(false);
  const warningGivenRef = useRef<boolean>(false);

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
    };
  }, []);

  // Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsElapsed((prev) => {
        const next = prev + 1;
        const remaining = totalSecondsTotal - next;
        if (remaining === 600 && !warningGivenRef.current) {
          warningGivenRef.current = true;
          showToast('info', '10 minutes remaining in this live tutoring session block.', 'Session Time Warning');
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [totalSecondsTotal, showToast]);

  const formatTime = (secs: number) => {
    const remaining = Math.max(0, totalSecondsTotal - secs);
    const h = Math.floor(remaining / 3600);
    const m = Math.floor((remaining % 3600) / 60);
    const s = remaining % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const syncRemoteVideoPreview = useCallback(() => {
    const el = remoteVideoRef.current;
    if (!el) return;
    const stream = remoteStreamRef.current;
    el.muted = false;
    el.playsInline = true;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    if (stream && stream.getTracks().length > 0) {
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (!isUnmountedRef.current) setRemoteAutoplayBlocked(false);
        }).catch((err: any) => {
          if (!isUnmountedRef.current && (err?.name === 'NotAllowedError' || err?.name === 'AbortError')) {
            setRemoteAutoplayBlocked(true);
          }
        });
      }
    }
  }, []);

  const handleManualPlayRemoteMedia = useCallback(() => {
    const el = remoteVideoRef.current;
    if (!el) return;
    el.muted = false;
    el.playsInline = true;
    if (remoteStreamRef.current && el.srcObject !== remoteStreamRef.current) {
      el.srcObject = remoteStreamRef.current;
    }
    el.play()
      .then(() => setRemoteAutoplayBlocked(false))
      .catch(() => {});
  }, []);

  const syncLocalVideoPreview = useCallback(() => {
    const el = localVideoRef.current;
    if (!el) return;
    const stream = localStreamRef.current;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    if (stream) {
      el.play().catch(() => {});
    }
  }, []);

  const stopStreamTracks = useCallback((stream: MediaStream | null, kind?: 'audio' | 'video') => {
    if (!stream) return;
    for (const track of stream.getTracks()) {
      if (!kind || track.kind === kind) {
        try {
          track.stop();
        } catch {}
        if (kind) {
          try {
            stream.removeTrack(track);
          } catch {}
        }
      }
    }
  }, []);

  const destroyPeerConnection = useCallback(() => {
    if (dataChannelRef.current) {
      try {
        dataChannelRef.current.close();
      } catch {}
      dataChannelRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.ondatachannel = null;
        pcRef.current.oniceconnectionstatechange = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.close();
      } catch {}
      pcRef.current = null;
    }
    audioSenderRef.current = null;
    videoSenderRef.current = null;
    activeRemotePeerIdRef.current = '';
    pendingCandidatesRef.current = [];
    makingOfferRef.current = false;
    remoteStreamRef.current = null;
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
  }, []);

  const sendSignal = useCallback(
    async (
      signalType: 'offer' | 'answer' | 'candidate' | 'hangup' | 'media-state',
      signalPayload: any,
      toPeerId?: string
    ) => {
      await syncManager.signalWebRtcInterview({
        action: 'signal',
        roomId,
        tutorId: tutorIdRef.current,
        tutorEmail: tutorEmailRef.current,
        parentId: parentIdRef.current,
        parentEmail: parentEmailRef.current,
        roleHint,
        peerId,
        toPeerId,
        displayName: userNameRef.current,
        signalType,
        signalPayload,
      });
    },
    [roomId, roleHint, peerId]
  );

  // Acquire media stream with graceful audio-only fallback
  const acquireMedia = useCallback(async (useFacing: 'user' | 'environment', forceAudioOnly: boolean = false) => {
    stopStreamTracks(localStreamRef.current);
    localStreamRef.current = null;

    let stream: MediaStream | null = null;
    let isAudioOnly = forceAudioOnly;

    if (!isAudioOnly && navigator.mediaDevices?.getUserMedia) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: { width: { ideal: 960, max: 1280 }, height: { ideal: 540, max: 720 }, facingMode: { ideal: useFacing } },
        });
        setPermissionDenied(false);
        setAudioOnlyMode(false);
        setVideoEnabled(true);
      } catch (err: any) {
        isAudioOnly = true;
        setAudioOnlyMode(true);
        if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') {
          setPermissionDenied(true);
        }
      }
    }

    if ((isAudioOnly || !stream) && navigator.mediaDevices?.getUserMedia) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: false,
        });
        setAudioOnlyMode(true);
        setVideoEnabled(false);
        setPermissionDenied(false);
      } catch (audioErr: any) {
        setAudioOnlyMode(true);
        setVideoEnabled(false);
        if (audioErr?.name === 'NotAllowedError' || audioErr?.name === 'SecurityError') {
          setPermissionDenied(true);
        }
        stream = new MediaStream();
      }
    }

    if (!stream) {
      stream = new MediaStream();
    }

    localStreamRef.current = stream;
    cameraTrackRef.current = stream.getVideoTracks()[0] || null;
    syncLocalVideoPreview();
    return stream;
  }, [stopStreamTracks, syncLocalVideoPreview]);

  const drawLineOnCanvasRef = useRef<
    (x0: number, y0: number, x1: number, y1: number, color: string, width: number, eraser: boolean, broadcast: boolean) => void
  >(() => {});
  const clearCanvasLocalRef = useRef<(broadcast: boolean) => void>(() => {});

  const setupDataChannel = useCallback((dc: RTCDataChannel) => {
    dc.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'draw') {
          drawLineOnCanvasRef.current(msg.x0, msg.y0, msg.x1, msg.y1, msg.color, msg.width, msg.isEraser, false);
        } else if (msg.type === 'clear') {
          clearCanvasLocalRef.current(false);
        } else if (msg.type === 'whiteboard-toggle') {
          setWhiteboardOpen(Boolean(msg.open));
        } else if (msg.type === 'lock-toggle') {
          setStudentCanDraw(Boolean(msg.canDraw));
        }
      } catch {}
    };
  }, []);

  const createPeerConnectionForRemote = useCallback(
    (targetPeerId: string): RTCPeerConnection => {
      destroyPeerConnection();

      const pc = new RTCPeerConnection({
        iceServers: iceServersRef.current,
        iceCandidatePoolSize: 4,
      });
      pcRef.current = pc;
      activeRemotePeerIdRef.current = targetPeerId;
      remoteStreamRef.current = new MediaStream();
      syncRemoteVideoPreview();

      // Add local tracks cleanly BEFORE creating offer/answer
      const localStream = localStreamRef.current;
      if (localStream) {
        const audioTrack = localStream.getAudioTracks()[0] || null;
        const videoTrack = localStream.getVideoTracks()[0] || null;
        if (audioTrack) {
          audioSenderRef.current = pc.addTrack(audioTrack, localStream);
        } else {
          audioSenderRef.current = pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;
        }
        if (videoTrack && !audioOnlyRef.current) {
          videoSenderRef.current = pc.addTrack(videoTrack, localStream);
        } else {
          videoSenderRef.current = pc.addTransceiver('video', { direction: 'sendrecv' }).sender;
        }
      } else {
        audioSenderRef.current = pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;
        videoSenderRef.current = pc.addTransceiver('video', { direction: 'sendrecv' }).sender;
      }

      if (isInitiator) {
        const dc = pc.createDataChannel('ador-whiteboard', { ordered: true });
        setupDataChannel(dc);
        dataChannelRef.current = dc;
      } else {
        pc.ondatachannel = (event) => {
          setupDataChannel(event.channel);
          dataChannelRef.current = event.channel;
        };
      }

      pc.ontrack = (event) => {
        if (!remoteStreamRef.current) {
          remoteStreamRef.current = new MediaStream();
        }
        const incomingStreams = event.streams || [];
        if (incomingStreams.length > 0) {
          incomingStreams[0].getTracks().forEach((track) => {
            if (!remoteStreamRef.current?.getTracks().some((t) => t.id === track.id)) {
              remoteStreamRef.current?.addTrack(track);
            }
          });
        } else if (event.track) {
          if (!remoteStreamRef.current.getTracks().some((t) => t.id === event.track.id)) {
            remoteStreamRef.current.addTrack(event.track);
          }
        }
        syncRemoteVideoPreview();
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          void sendSignal('candidate', event.candidate.toJSON(), targetPeerId);
        }
      };

      const updateConnState = () => {
        if (isUnmountedRef.current || explicitEndRef.current) return;
        const iceState = pc.iceConnectionState;
        const connState = pc.connectionState;
        if (connState === 'connected' || iceState === 'connected' || iceState === 'completed') {
          missedPeerPollsRef.current = 0;
          setCallState('connected');
          setSignalingError('');
          syncRemoteVideoPreview();
        } else if (connState === 'connecting' || iceState === 'checking' || connState === 'new') {
          setCallState((prev) => (prev === 'connected' ? 'connected' : 'connecting'));
        } else if (iceState === 'disconnected' || connState === 'disconnected') {
          setCallState('reconnecting');
        } else if (iceState === 'failed' || connState === 'failed') {
          setCallState('reconnecting');
          const now = Date.now();
          if (isInitiator && !makingOfferRef.current && now - lastIceRestartAtRef.current > 5000) {
            lastIceRestartAtRef.current = now;
            try {
              pc.restartIce?.();
            } catch {}
            void (async () => {
              try {
                makingOfferRef.current = true;
                const offer = await pc.createOffer({ iceRestart: true });
                await pc.setLocalDescription(offer);
                if (pc.localDescription) {
                  await sendSignal('offer', pc.localDescription, targetPeerId);
                }
              } catch {} finally {
                makingOfferRef.current = false;
              }
            })();
          }
        }
      };

      pc.oniceconnectionstatechange = updateConnState;
      pc.onconnectionstatechange = updateConnState;

      return pc;
    },
    [destroyPeerConnection, isInitiator, sendSignal, setupDataChannel, syncRemoteVideoPreview]
  );

  const handleIncomingSignal = useCallback(
    async (sig: {
      seq: number;
      fromPeerId: string;
      fromRole: 'admin' | 'tutor' | 'parent';
      type: 'offer' | 'answer' | 'candidate' | 'hangup' | 'media-state';
      payload: any;
    }) => {
      if (isUnmountedRef.current || !sig || !sig.fromPeerId || sig.fromPeerId === peerId) return;

      if (sig.type === 'hangup') {
        if (activeRemotePeerIdRef.current === sig.fromPeerId) {
          destroyPeerConnection();
          setRemotePresent(false);
          setCallState('waiting');
        }
        return;
      }

      if (sig.type === 'media-state') return;

      let pc = pcRef.current;
      if (!pc || activeRemotePeerIdRef.current !== sig.fromPeerId) {
        if (sig.type === 'offer' || sig.type === 'candidate') {
          pc = createPeerConnectionForRemote(sig.fromPeerId);
        } else {
          return;
        }
      }

      if (sig.type === 'candidate' && sig.payload) {
        if (pc.remoteDescription && pc.remoteDescription.type) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(sig.payload));
          } catch {}
        } else {
          pendingCandidatesRef.current.push(sig.payload);
        }
        return;
      }

      if ((sig.type === 'offer' || sig.type === 'answer') && sig.payload) {
        const polite = !isInitiator;
        const offerCollision =
          sig.payload.type === 'offer' && (makingOfferRef.current || pc.signalingState !== 'stable');
        if (!polite && offerCollision) return;

        try {
          if (offerCollision && polite) {
            await pc.setLocalDescription({ type: 'rollback' } as any).catch(() => {});
          }
          await pc.setRemoteDescription(new RTCSessionDescription(sig.payload));
          while (pendingCandidatesRef.current.length > 0) {
            const cand = pendingCandidatesRef.current.shift()!;
            await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
          }
          if (sig.payload.type === 'offer') {
            setCallState('connecting');
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            if (pc.localDescription) {
              await sendSignal('answer', pc.localDescription, sig.fromPeerId);
            }
          }
        } catch {}
      }
    },
    [createPeerConnectionForRemote, destroyPeerConnection, isInitiator, peerId, sendSignal]
  );

  const processSyncResponse = useCallback(
    (resp: {
      iceServers?: RTCIceServer[];
      hasTurn?: boolean;
      turnStatus?: 'configured' | 'missing' | 'placeholder';
      peers?: Array<any>;
      signals?: Array<any>;
      latestSeq?: number;
    }) => {
      if (isUnmountedRef.current) return;
      if (Array.isArray(resp.iceServers) && resp.iceServers.length > 0) {
        iceServersRef.current = resp.iceServers;
      }
      if (typeof resp.hasTurn === 'boolean') {
        setHasTurnRelay(resp.hasTurn);
      }
      if (resp.turnStatus === 'configured' || resp.turnStatus === 'missing' || resp.turnStatus === 'placeholder') {
        setTurnStatus(resp.turnStatus);
      } else if (typeof resp.hasTurn === 'boolean') {
        setTurnStatus(resp.hasTurn ? 'configured' : 'missing');
      }
      if (typeof resp.latestSeq === 'number' && resp.latestSeq > sinceSeqRef.current) {
        sinceSeqRef.current = resp.latestSeq;
      }

      const peersList = Array.isArray(resp.peers) ? resp.peers : [];
      const otherPeer = peersList.find((p) => p && p.peerId !== peerId) || null;

      if (otherPeer) {
        missedPeerPollsRef.current = 0;
        setRemotePresent(true);
        const remoteId = String(otherPeer.peerId);
        if (activeRemotePeerIdRef.current !== remoteId) {
          const pc = createPeerConnectionForRemote(remoteId);
          setCallState('connecting');
          if (isInitiator) {
            void (async () => {
              try {
                makingOfferRef.current = true;
                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);
                if (pc.localDescription) {
                  await sendSignal('offer', pc.localDescription, remoteId);
                }
              } catch {} finally {
                makingOfferRef.current = false;
              }
            })();
          }
        }
      } else if (activeRemotePeerIdRef.current) {
        const pcIce = pcRef.current?.iceConnectionState;
        const pcConn = pcRef.current?.connectionState;
        if (pcIce === 'connected' || pcIce === 'completed' || pcConn === 'connected') {
          missedPeerPollsRef.current = 0;
        } else {
          missedPeerPollsRef.current += 1;
          setCallState('reconnecting');
          if (missedPeerPollsRef.current >= 8) {
            missedPeerPollsRef.current = 0;
            destroyPeerConnection();
            setRemotePresent(false);
            setCallState('waiting');
          }
        }
      } else {
        setRemotePresent(false);
        setCallState((prev) => (prev === 'connected' ? 'waiting' : prev));
      }

      const signals = Array.isArray(resp.signals) ? resp.signals : [];
      for (const s of signals) {
        if (typeof s.seq === 'number' && s.seq > sinceSeqRef.current) {
          sinceSeqRef.current = s.seq;
        }
        signalChainRef.current = signalChainRef.current
          .then(() => handleIncomingSignal(s))
          .catch(() => {});
      }
    },
    [createPeerConnectionForRemote, destroyPeerConnection, handleIncomingSignal, isInitiator, peerId, sendSignal]
  );

  const processSyncResponseRef = useRef(processSyncResponse);
  processSyncResponseRef.current = processSyncResponse;
  const acquireMediaRef = useRef(acquireMedia);
  acquireMediaRef.current = acquireMedia;

  // Main WebRTC signaling & media lifecycle (strictly keyed to roomId/roleHint/peerId/reconnectTick)
  useEffect(() => {
    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let pollInFlight = false;
    sinceSeqRef.current = 0;

    const doPoll = async () => {
      if (cancelled || isUnmountedRef.current || explicitEndRef.current || pollInFlight) return;
      pollInFlight = true;
      try {
        const res = await syncManager.signalWebRtcInterview({
          action: 'poll',
          roomId,
          tutorId: tutorIdRef.current,
          tutorEmail: tutorEmailRef.current,
          parentId: parentIdRef.current,
          parentEmail: parentEmailRef.current,
          roleHint,
          peerId,
          sinceSeq: sinceSeqRef.current,
        });
        if (!cancelled && res.success) {
          setSignalingError('');
          processSyncResponseRef.current(res);
        } else if (!cancelled && !res.success && res.error) {
          setSignalingError(res.error);
          setCallState((prev) => (prev === 'connected' ? 'connected' : 'reconnecting'));
        }
      } finally {
        pollInFlight = false;
      }
    };

    const startRoom = async () => {
      setCallState(reconnectTick > 0 ? 'reconnecting' : 'waiting');
      setSignalingError('');
      if (!localStreamRef.current) {
        await acquireMediaRef.current(facingModeRef.current, audioOnlyRef.current);
      }
      if (cancelled || isUnmountedRef.current || explicitEndRef.current) return;

      const joinRes = await syncManager.signalWebRtcInterview({
        action: 'join',
        roomId,
        tutorId: tutorIdRef.current,
        tutorEmail: tutorEmailRef.current,
        parentId: parentIdRef.current,
        parentEmail: parentEmailRef.current,
        roleHint,
        peerId,
        displayName: userNameRef.current,
        sinceSeq: 0,
        audioEnabled: audioEnabledRef.current,
        videoEnabled: !audioOnlyRef.current && videoEnabledRef.current,
        audioOnly: audioOnlyRef.current,
      });
      if (cancelled || isUnmountedRef.current || explicitEndRef.current) return;
      if (!joinRes.success) {
        setSignalingError(joinRes.error || 'Unable to connect to signaling room.');
        setCallState('reconnecting');
        pollTimer = setInterval(() => {
          void doPoll();
        }, 2500);
        return;
      }
      processSyncResponseRef.current(joinRes);
      pollTimer = setInterval(() => {
        void doPoll();
      }, 1000);
    };

    void startRoom();

    const onSseWake = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      if (!detail?.roomId || String(detail.roomId).toLowerCase() === roomId.toLowerCase()) {
        void doPoll();
      }
    };
    window.addEventListener('ador_webrtc_signal_wake', onSseWake);

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      window.removeEventListener('ador_webrtc_signal_wake', onSseWake);
    };
  }, [roomId, roleHint, peerId, reconnectTick]);

  // Clean up media & leave room ONLY on explicit end / full unmount
  useEffect(() => {
    explicitEndRef.current = false;
    return () => {
      if (explicitEndRef.current) {
        void syncManager.signalWebRtcInterview({
          action: 'leave',
          roomId,
          tutorId: tutorIdRef.current,
          tutorEmail: tutorEmailRef.current,
          parentId: parentIdRef.current,
          parentEmail: parentEmailRef.current,
          roleHint,
          peerId,
        });
      }
      stopStreamTracks(localStreamRef.current);
      localStreamRef.current = null;
      stopStreamTracks(screenStreamRef.current);
      screenStreamRef.current = null;
      destroyPeerConnection();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleReconnect = useCallback(() => {
    missedPeerPollsRef.current = 0;
    lastIceRestartAtRef.current = 0;
    destroyPeerConnection();
    setRemotePresent(false);
    setRemoteAutoplayBlocked(false);
    setCallState('reconnecting');
    setSignalingError('');
    setReconnectTick((n) => n + 1);
  }, [destroyPeerConnection]);

  const handleSwitchCamera = async () => {
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacing);
    try {
      const newStream = await acquireMedia(nextFacing, false);
      if (pcRef.current && newStream) {
        const videoTrack = newStream.getVideoTracks()[0];
        const sender = videoSenderRef.current || pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
        if (sender && videoTrack) {
          await sender.replaceTrack(videoTrack);
        }
      }
      showToast('success', `Switched to ${nextFacing === 'user' ? 'Front' : 'Back'} camera.`, 'Camera Switched');
    } catch {
      showToast('error', 'Failed to switch camera.', 'Switch Error');
    }
  };

  const broadcastDataMessage = (msg: any) => {
    if (dataChannelRef.current && dataChannelRef.current.readyState === 'open') {
      dataChannelRef.current.send(JSON.stringify(msg));
    }
  };

  const toggleWhiteboard = () => {
    const nextState = !whiteboardOpen;
    setWhiteboardOpen(nextState);
    broadcastDataMessage({ type: 'whiteboard-toggle', open: nextState });
  };

  const stopScreenShare = async () => {
    stopStreamTracks(screenStreamRef.current);
    screenStreamRef.current = null;
    if (pcRef.current && cameraTrackRef.current) {
      const sender = videoSenderRef.current || pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
      if (sender) {
        await sender.replaceTrack(cameraTrackRef.current).catch(() => {});
      }
    }
    setIsScreenSharing(false);
  };

  const toggleScreenShare = async () => {
    if (typeof navigator.mediaDevices?.getDisplayMedia !== 'function') {
      showToast('error', 'Screen sharing requires a desktop or laptop browser.', 'Not Supported on Mobile');
      return;
    }
    if (!isScreenSharing) {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
        const screenTrack = screenStream.getVideoTracks()[0];
        screenStreamRef.current = screenStream;
        screenTrack.onended = () => {
          void stopScreenShare();
        };
        if (pcRef.current) {
          const sender = videoSenderRef.current || pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
          if (sender) {
            await sender.replaceTrack(screenTrack);
          }
        }
        setIsScreenSharing(true);
      } catch {
        showToast('info', 'Screen share cancelled or blocked.', 'Screen Share');
      }
    } else {
      await stopScreenShare();
    }
  };

  const handleEndClass = () => {
    explicitEndRef.current = true;
    setCallState('ended');
    if (!hasLoggedSessionRef.current) {
      hasLoggedSessionRef.current = true;
      const endedAt = Date.now();
      const durationMinutes = Math.max(1, Math.round((endedAt - sessionStartTimeRef.current) / 60000));
      const sessionRecord: OnlineTutoringSessionRecord = {
        id: `session-${Date.now()}`,
        assignmentId: assignment.id,
        roomId,
        tutorId: assignment.tutorId,
        tutorName: assignment.tutorName,
        parentId: assignment.parentId,
        parentName: assignment.parentName,
        studentName: assignment.studentName,
        startedAt: sessionStartTimeRef.current,
        endedAt,
        durationMinutes,
        mode: 'p2p',
        whiteboardUsed: drawingHistory.length > 0,
        screenShareUsed: isScreenSharing,
      };
      if (onSaveSessionRecord) {
        onSaveSessionRecord(sessionRecord);
      }
      showToast('success', `Live class ended successfully (${durationMinutes} mins logged).`, 'Session Completed');
    }
    onClose();
  };

  const drawLineOnCanvas = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string,
    width: number,
    eraser: boolean,
    broadcast: boolean
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.strokeStyle = eraser ? '#FFFFFF' : color;
    ctx.lineWidth = eraser ? width * 3 : width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x0 * canvas.width, y0 * canvas.height);
    ctx.lineTo(x1 * canvas.width, y1 * canvas.height);
    ctx.stroke();

    if (broadcast) {
      setDrawingHistory((prev) => [...prev, { x0, y0, x1, y1, color, width, isEraser: eraser }]);
      broadcastDataMessage({ type: 'draw', x0, y0, x1, y1, color, width, isEraser: eraser });
    }
  };
  drawLineOnCanvasRef.current = drawLineOnCanvas;

  const clearCanvasLocal = (broadcast: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setDrawingHistory([]);
    if (broadcast) {
      broadcastDataMessage({ type: 'clear' });
    }
  };
  clearCanvasLocalRef.current = clearCanvasLocal;

  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (currentUser.role === 'parent' && !studentCanDraw) {
      showToast('info', 'Student drawing is currently locked by the tutor.', 'Permission Locked');
      return;
    }
    isDrawingRef.current = true;
    lastPointRef.current = getCanvasPoint(e);
  };

  const drawOnCanvas = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current) return;
    if (currentUser.role === 'parent' && !studentCanDraw) return;
    const currentPt = getCanvasPoint(e);
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawLineOnCanvas(
      lastPointRef.current.x / canvas.width,
      lastPointRef.current.y / canvas.height,
      currentPt.x / canvas.width,
      currentPt.y / canvas.height,
      penColor,
      penWidth,
      isEraser,
      true
    );
    lastPointRef.current = currentPt;
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const saveCanvasAsPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `ador-whiteboard-${assignment.studentName || 'class'}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const statusPillLabel = useMemo(() => {
    if (callState === 'connected') return tr.webrtcConnectedLabel;
    if (callState === 'connecting') return tr.webrtcConnectingLabel;
    if (callState === 'reconnecting') return tr.webrtcReconnectingLabel;
    return tr.webrtcWaitingPeerLabel;
  }, [callState, tr]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      lang={language}
      className="fixed inset-0 z-[100100] bg-[#004AAD] flex flex-col items-center justify-between p-2 sm:p-4 overflow-hidden"
    >
      {/* Header Bar */}
      <div className="w-full max-w-7xl bg-white rounded-2xl shadow-2xl border-2 border-[#004AAD] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#004AAD] text-white flex items-center justify-center font-black shrink-0">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-black text-[#004AAD] flex flex-wrap items-center gap-2">
              <bdi>{assignment.studentName} ({assignment.parentName})</bdi>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#004AAD] text-white border border-[#004AAD] inline-flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full bg-white ${callState === 'connected' ? '' : 'animate-pulse'}`} />
                <span>{statusPillLabel}</span>
              </span>
            </h2>
            <p className="text-xs text-[#004AAD] font-medium truncate">
              <strong className="text-[#004AAD]"><bdi>{assignment.tutorName}</bdi></strong> &bull; <bdi>{roomId}</bdi>
              {hasTurnRelay ? ' • TURN' : ''}
            </p>
          </div>
        </div>

        {/* Countdown Timer, Reconnect, Switch Cam, End Class */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#004AAD] text-white text-xs font-black border border-[#004AAD]">
            <Clock className="w-4 h-4 shrink-0" />
            <bdi>{formatTime(secondsElapsed)}</bdi>
          </div>

          <button
            type="button"
            onClick={handleReconnect}
            className="px-3 py-2 rounded-xl bg-white hover:bg-[#004AAD] hover:text-white text-[#004AAD] text-xs font-black border-2 border-[#004AAD] transition-colors cursor-pointer inline-flex items-center gap-1.5"
            title={tr.webrtcReconnectBtn}
          >
            <RefreshCw className={`w-4 h-4 shrink-0 ${callState === 'reconnecting' ? 'animate-spin' : ''}`} />
            <span>{tr.webrtcReconnectBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleSwitchCamera}
            className="p-2 rounded-xl bg-white hover:bg-[#004AAD] hover:text-white text-[#004AAD] text-xs font-black border-2 border-[#004AAD] transition-colors cursor-pointer inline-flex items-center gap-1"
            title={tr.switchCameraBtn}
          >
            <Camera className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={handleEndClass}
            className="px-4 py-2 rounded-xl bg-[#004AAD] hover:bg-white hover:text-[#004AAD] text-white text-xs font-black border-2 border-[#004AAD] transition-colors cursor-pointer inline-flex items-center gap-1.5"
          >
            <PhoneOff className="w-4 h-4 shrink-0" />
            <span>{endCallLabel || tr.endCallBtn}</span>
          </button>
        </div>
      </div>

      {/* Non-fatal Reconnecting / TURN / Signaling / Permission Notice */}
      {(permissionDenied || signalingError || callState === 'reconnecting' || turnStatus === 'missing' || turnStatus === 'placeholder') && (
        <div className="w-full max-w-7xl bg-white text-[#004AAD] rounded-2xl p-3 mt-2 border-2 border-[#004AAD] text-xs font-bold flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-lg">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 text-[#004AAD] shrink-0" />
            <span className="leading-snug">
              <bdi>
                {signalingError ||
                  (permissionDenied ? tr.mediaErrNotAllowedSteps : '') ||
                  (callState === 'reconnecting' ? tr.reconnectingBannerDesc : '') ||
                  (turnStatus === 'placeholder' ? tr.turnPlaceholderNotice : tr.turnMissingNotice)}
              </bdi>
            </span>
          </div>
          <button
            type="button"
            onClick={handleReconnect}
            className="px-3 py-1.5 rounded-xl bg-[#004AAD] text-white text-xs font-black cursor-pointer shrink-0 hover:opacity-90"
          >
            {tr.webrtcReconnectBtn}
          </button>
        </div>
      )}

      {/* Main Stage (Video + Whiteboard) */}
      <div className="w-full max-w-7xl flex-1 my-3 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-0">
        <div className={`col-span-1 ${whiteboardOpen ? 'lg:col-span-6' : 'lg:col-span-12'} grid grid-cols-1 sm:grid-cols-2 gap-3 h-full min-h-0`}>
          <div className="relative bg-[#004AAD] rounded-3xl border-2 border-white overflow-hidden shadow-2xl flex items-center justify-center">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              onLoadedMetadata={() => handleManualPlayRemoteMedia()}
              className={`w-full h-full ${isScreenSharing ? 'object-contain' : 'object-cover'}`}
            />
            {remoteAutoplayBlocked && remotePresent && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20">
                <button
                  type="button"
                  onClick={handleManualPlayRemoteMedia}
                  className="px-4 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] shadow-xl text-xs font-black cursor-pointer"
                >
                  {tr.tapToPlayMediaBtn}
                </button>
              </div>
            )}
            {!remotePresent && (
              <div className="absolute inset-0 bg-[#004AAD] flex flex-col items-center justify-center text-white p-4 text-center pointer-events-none">
                <Radio className="w-10 h-10 mb-2 animate-pulse" />
                <p className="text-sm font-black"><bdi>{statusPillLabel}</bdi></p>
              </div>
            )}
            <div className="absolute bottom-3 left-3 bg-[#004AAD] text-white border border-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-2 shadow-md">
              <span className={`w-2 h-2 rounded-full bg-white ${callState === 'connected' ? '' : 'animate-pulse'}`} />
              <span><bdi>{currentUser.role === 'tutor' ? assignment.parentName : assignment.tutorName}</bdi></span>
            </div>
          </div>

          <div className="relative bg-[#004AAD] rounded-3xl border-2 border-white overflow-hidden shadow-2xl flex items-center justify-center">
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover transform -scale-x-100"
            />
            {audioOnlyMode && (
              <div className="absolute inset-0 bg-[#004AAD] flex flex-col items-center justify-center text-white p-4 text-center pointer-events-none">
                <Camera className="w-12 h-12 mb-2" />
                <p className="text-sm font-black">{tr.audioOnlyActiveBadge}</p>
              </div>
            )}
            <div className="absolute bottom-3 left-3 bg-[#004AAD] text-white border border-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-2 shadow-md">
              <span>{currentUser.name}</span>
            </div>
          </div>
        </div>

        {whiteboardOpen && (
          <div className="col-span-1 lg:col-span-6 bg-white rounded-3xl border-2 border-[#004AAD] shadow-2xl flex flex-col overflow-hidden h-full min-h-0">
            <div className="bg-white border-b border-[#004AAD] px-3 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#004AAD]" />
                <span className="text-xs font-black text-[#004AAD]">Whiteboard</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {['#004AAD', '#FFFFFF'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => { setPenColor(c); setIsEraser(false); }}
                    className={`w-6 h-6 rounded-full border-2 border-[#004AAD] ${penColor === c && !isEraser ? 'scale-110' : ''}`}
                    style={{ backgroundColor: c }}
                    aria-label={c}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setIsEraser(!isEraser)}
                  className={`p-1.5 rounded-lg border-2 border-[#004AAD] ${isEraser ? 'bg-[#004AAD] text-white' : 'bg-white text-[#004AAD]'}`}
                >
                  <Eraser className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid(!showGrid)}
                  className={`p-1.5 rounded-lg border-2 border-[#004AAD] ${showGrid ? 'bg-[#004AAD] text-white' : 'bg-white text-[#004AAD]'}`}
                >
                  <Grid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => clearCanvasLocal(true)}
                  className="p-1.5 rounded-lg bg-white text-[#004AAD] border-2 border-[#004AAD] hover:bg-[#004AAD] hover:text-white transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={saveCanvasAsPng}
                  className="p-1.5 rounded-lg bg-[#004AAD] text-white border-2 border-[#004AAD]"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                {currentUser.role === 'tutor' && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = !studentCanDraw;
                      setStudentCanDraw(next);
                      broadcastDataMessage({ type: 'lock-toggle', canDraw: next });
                    }}
                    className="px-2.5 py-1 rounded-lg border-2 bg-[#004AAD] text-white border-[#004AAD] text-xs font-bold flex items-center gap-1"
                  >
                    {studentCanDraw ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>

            <div className={`flex-1 relative bg-white overflow-hidden cursor-crosshair ${showGrid ? 'bg-[linear-gradient(to_right,#004AAD_1px,transparent_1px),linear-gradient(to_bottom,#004AAD_1px,transparent_1px)] bg-[size:24px_24px]' : ''}`}>
              <canvas
                ref={canvasRef}
                width={1000}
                height={700}
                className="w-full h-full touch-none"
                onMouseDown={startDrawing}
                onMouseMove={drawOnCanvas}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={drawOnCanvas}
                onTouchEnd={stopDrawing}
              />
            </div>
          </div>
        )}
      </div>

      {/* Control Footer Bar */}
      <div className="w-full max-w-7xl bg-white rounded-2xl shadow-2xl border-2 border-[#004AAD] px-4 py-3 flex flex-wrap items-center justify-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            if (!localStreamRef.current) return;
            const track = localStreamRef.current.getAudioTracks()[0];
            if (track) {
              const next = !audioEnabled;
              track.enabled = next;
              setAudioEnabled(next);
            }
          }}
          className={`px-4 py-2.5 rounded-xl border-2 border-[#004AAD] text-xs font-black inline-flex items-center gap-2 cursor-pointer ${audioEnabled ? 'bg-white text-[#004AAD]' : 'bg-[#004AAD] text-white'}`}
        >
          {audioEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          <span>{audioEnabled ? tr.muteMicBtn : tr.unmuteMicBtn}</span>
        </button>

        <button
          type="button"
          onClick={async () => {
            if (videoEnabled) {
              stopStreamTracks(localStreamRef.current, 'video');
              if (videoSenderRef.current) {
                await videoSenderRef.current.replaceTrack(null).catch(() => {});
              }
              setVideoEnabled(false);
            } else {
              const newStream = await acquireMedia(facingMode, false);
              if (pcRef.current && newStream) {
                const videoTrack = newStream.getVideoTracks()[0];
                const sender = videoSenderRef.current || pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
                if (sender && videoTrack) {
                  await sender.replaceTrack(videoTrack).catch(() => {});
                }
              }
            }
          }}
          className={`px-4 py-2.5 rounded-xl border-2 border-[#004AAD] text-xs font-black inline-flex items-center gap-2 cursor-pointer ${videoEnabled ? 'bg-white text-[#004AAD]' : 'bg-[#004AAD] text-white'}`}
        >
          {videoEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
          <span>{videoEnabled ? tr.cameraOffBtn : tr.cameraOnBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => void toggleScreenShare()}
          className={`px-4 py-2.5 rounded-xl border-2 border-[#004AAD] text-xs font-black inline-flex items-center gap-2 cursor-pointer ${isScreenSharing ? 'bg-[#004AAD] text-white' : 'bg-white text-[#004AAD]'}`}
        >
          <MonitorUp className="w-4 h-4" />
          <span>{isScreenSharing ? 'Stop' : 'Screen'}</span>
        </button>

        <button
          type="button"
          onClick={toggleWhiteboard}
          className={`px-4 py-2.5 rounded-xl border-2 border-[#004AAD] text-xs font-black inline-flex items-center gap-2 cursor-pointer ${whiteboardOpen ? 'bg-[#004AAD] text-white' : 'bg-white text-[#004AAD]'}`}
        >
          <Edit3 className="w-4 h-4" />
          <span>Whiteboard</span>
        </button>
      </div>
    </div>,
    document.body
  );
};
