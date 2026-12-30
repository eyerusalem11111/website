import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  SwitchCamera,
  PhoneOff,
  Radio,
  Wifi,
  Maximize2,
  Minimize2,
  Copy,
  Check,
  Send,
  ShieldAlert,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  X,
  UserCheck,
  Volume2,
} from 'lucide-react';
import { SupportedLanguage, TutorInterviewStatus } from '../types';
import { getInterviewTranslations, getLocalizedInterviewStatusLabel } from '../data/interviewTranslations';
import {
  buildDeterministicInterviewRoomId,
  buildInterviewPortalLink,
  formatInterviewScheduledAt,
  normalizeRoomKey,
  normalizeTutorInterviewStatus,
  sanitizeInterviewCustomUrl,
  sanitizeInterviewRoomId,
} from '../utils/tutorInterview';
import { formatShortTutorId } from '../utils/idGenerator';
import { getRtlLayoutAttrs } from '../data/dashboardLocalization';
import { copyTextToClipboard } from '../utils/seoAndRouting';
import { syncManager } from '../utils/syncManager';

let activeInterviewRoomMounts = 0;

export const InterviewStatusBadge: React.FC<{
  status?: TutorInterviewStatus | string;
  language?: SupportedLanguage;
  compact?: boolean;
}> = ({ status, language = 'en', compact = false }) => {
  const norm = normalizeTutorInterviewStatus(status);
  const label = getLocalizedInterviewStatusLabel(norm, language);

  const isSolidBlue = norm === 'passed' || norm === 'live_now' || norm === 'completed';
  const IconComp =
    norm === 'passed' || norm === 'completed'
      ? CheckCircle2
      : norm === 'live_now'
      ? Radio
      : norm === 'failed'
      ? XCircle
      : norm === 'needs_follow_up'
      ? AlertCircle
      : Clock;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-extrabold border-2 transition-colors ${
        compact ? 'px-2.5 py-0.5 text-[10px]' : 'px-3 py-1 text-xs'
      } ${
        isSolidBlue
          ? 'bg-[#004AAD] text-white border-white shadow-xs'
          : 'bg-white text-[#004AAD] border-[#004AAD]'
      }`}
    >
      <IconComp className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} shrink-0 ${norm === 'live_now' ? 'animate-pulse' : ''}`} />
      <span>{label}</span>
    </span>
  );
};

interface TutorInterviewRoomPanelProps {
  tutorId: string;
  displayId?: string;
  tutorName: string;
  tutorEmail?: string;
  viewerRole?: 'admin' | 'tutor';
  viewerName?: string;
  roomId: string;
  customUrl?: string;
  interviewStatus?: TutorInterviewStatus | string;
  scheduledAt?: string;
  language?: SupportedLanguage;
  mode?: 'inline' | 'modal';
  onClose: () => void;
  adminControlsSlot?: React.ReactNode;
}

type MediaAcquireStatus = 'acquiring' | 'ready' | 'error';
type MediaErrorKind = 'not_allowed' | 'not_found' | 'not_readable' | 'insecure_context' | 'generic' | null;
type CallLinkState = 'waiting' | 'connecting' | 'connected' | 'reconnecting' | 'ended';

interface RemotePeerInfo {
  peerId: string;
  role: 'admin' | 'tutor';
  name: string;
  audioEnabled: boolean;
  videoEnabled: boolean;
  audioOnly: boolean;
}

function getIsMobileViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(max-width: 767px)').matches;
}

function isMobileTouchDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '');
}

export const TutorInterviewRoomPanel: React.FC<TutorInterviewRoomPanelProps> = ({
  tutorId,
  displayId,
  tutorName,
  tutorEmail,
  viewerRole,
  viewerName,
  roomId,
  customUrl,
  interviewStatus = 'scheduled',
  scheduledAt,
  language = 'en',
  mode = 'inline',
  onClose,
  adminControlsSlot,
}) => {
  const tr = getInterviewTranslations(language);
  const resolvedRole: 'admin' | 'tutor' = viewerRole || (adminControlsSlot ? 'admin' : 'tutor');
  const safeRoomId =
    sanitizeInterviewRoomId(roomId) ||
    buildDeterministicInterviewRoomId(tutorId || 'AT001');
  const roomMapKey = useMemo(
    () => normalizeRoomKey(safeRoomId).replace(/^ador-interview-/, 'adorinterview-'),
    [safeRoomId]
  );
  const safeCustomUrl = sanitizeInterviewCustomUrl(customUrl);
  const portalRoomUrl = buildInterviewPortalLink(safeRoomId, safeCustomUrl, tutorId);
  const displayTutorId = formatShortTutorId(displayId || tutorId);
  const normStatus = normalizeTutorInterviewStatus(interviewStatus);
  const formattedSchedule = formatInterviewScheduledAt(scheduledAt, language);
  const cleanTutorDisplay = (tutorName || 'Tutor Applicant').trim();
  const displaySelfName = (viewerName || (resolvedRole === 'admin' ? 'Ador Coordinator' : cleanTutorDisplay)).trim();

  const peerIdRef = useRef<string>('');
  const peerRoomScopeRef = useRef<string>('');
  const currentScopeKey = `${resolvedRole}:${roomMapKey}`;
  if (!peerIdRef.current || peerRoomScopeRef.current !== currentScopeKey) {
    peerIdRef.current = `${resolvedRole}-${Math.random().toString(36).slice(2, 10)}`;
    peerRoomScopeRef.current = currentScopeKey;
  }
  const peerId = peerIdRef.current;

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(getIsMobileViewport);
  const [linkCopied, setLinkCopied] = useState(false);

  // Media acquisition & controls
  const [mediaStatus, setMediaStatus] = useState<MediaAcquireStatus>('acquiring');
  const [mediaErrorKind, setMediaErrorKind] = useState<MediaErrorKind>(null);
  const [mediaErrorDetail, setMediaErrorDetail] = useState<string>('');
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [videoEnabled, setVideoEnabled] = useState<boolean>(true);
  const [lowBandwidthMode, setLowBandwidthMode] = useState<boolean>(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [videoDeviceIds, setVideoDeviceIds] = useState<string[]>([]);
  const [activeVideoDeviceIdx, setActiveVideoDeviceIdx] = useState<number>(0);

  // PeerConnection & signaling state
  const [callLinkState, setCallLinkState] = useState<CallLinkState>('waiting');
  const [remotePeer, setRemotePeer] = useState<RemotePeerInfo | null>(null);
  const [hasRemoteVideo, setHasRemoteVideo] = useState<boolean>(false);
  const [hasRemoteAudio, setHasRemoteAudio] = useState<boolean>(false);
  const [remoteAutoplayBlocked, setRemoteAutoplayBlocked] = useState<boolean>(false);
  const [hasTurnRelay, setHasTurnRelay] = useState<boolean>(false);
  const [turnStatus, setTurnStatus] = useState<'unknown' | 'configured' | 'missing' | 'placeholder'>('unknown');
  const [signalingError, setSignalingError] = useState<string>('');
  const [peerNotice, setPeerNotice] = useState<string>('');
  const [reconnectTick, setReconnectTick] = useState<number>(0);
  const [roomJoined, setRoomJoined] = useState<boolean>(false);
  const [offerSent, setOfferSent] = useState<number>(0);
  const [answerSent, setAnswerSent] = useState<number>(0);
  const [iceCount, setIceCount] = useState<number>(0);
  const [remoteTrackCount, setRemoteTrackCount] = useState<number>(0);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const activeRemotePeerIdRef = useRef<string>('');
  const audioSenderRef = useRef<RTCRtpSender | null>(null);
  const videoSenderRef = useRef<RTCRtpSender | null>(null);
  const iceServersRef = useRef<RTCIceServer[]>([
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  ]);
  const sinceSeqRef = useRef<number>(0);
  const makingOfferRef = useRef<boolean>(false);
  const ignoreOfferRef = useRef<boolean>(false);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const signalChainRef = useRef<Promise<void>>(Promise.resolve());
  const isUnmountedRef = useRef<boolean>(false);
  const mountedAtRef = useRef<number>(Date.now());
  const mediaReadyPromiseRef = useRef<Promise<void> | null>(null);
  const explicitEndRef = useRef<boolean>(false);
  const leaveSentRef = useRef<boolean>(false);
  const joinedScopeRef = useRef<string>('');
  const missedPeerPollsRef = useRef<number>(0);
  const lastIceRestartAtRef = useRef<number>(0);
  const audioEnabledRef = useRef<boolean>(true);
  const videoEnabledRef = useRef<boolean>(true);
  const lowBandwidthRef = useRef<boolean>(false);
  const safeRoomIdRef = useRef<string>(safeRoomId);
  const resolvedRoleRef = useRef<'admin' | 'tutor'>(resolvedRole);
  const tutorIdRef = useRef<string>(tutorId || displayTutorId);
  const tutorEmailRef = useRef<string | undefined>(tutorEmail);
  const displaySelfNameRef = useRef<string>(displaySelfName);
  const cleanTutorDisplayRef = useRef<string>(cleanTutorDisplay);
  const onCloseRef = useRef(onClose);

  audioEnabledRef.current = audioEnabled;
  videoEnabledRef.current = videoEnabled;
  lowBandwidthRef.current = lowBandwidthMode;
  safeRoomIdRef.current = safeRoomId;
  resolvedRoleRef.current = resolvedRole;
  tutorIdRef.current = tutorId || displayTutorId;
  tutorEmailRef.current = tutorEmail;
  displaySelfNameRef.current = displaySelfName;
  cleanTutorDisplayRef.current = cleanTutorDisplay;
  onCloseRef.current = onClose;

  const telegramGreeting = `Greeting Ador Tutorial Center Coordinator, I am ${cleanTutorDisplay} (${displayTutorId}). I am ready for my online tutor interview.`;
  const telegramUrl = `https://t.me/adortutors?text=${encodeURIComponent(telegramGreeting)}`;

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
    };
  }, []);

  // Responsive viewport listener
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const syncViewport = () => setIsMobileViewport(mq.matches);
    syncViewport();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', syncViewport);
      return () => mq.removeEventListener('change', syncViewport);
    }
    mq.addListener(syncViewport);
    return () => mq.removeListener(syncViewport);
  }, []);

  // Hide sticky bottom account pill bar while interview room is active
  useEffect(() => {
    if (typeof document === 'undefined' || !document.body) return;
    activeInterviewRoomMounts += 1;
    document.body.classList.add('ador-interview-room-active');
    return () => {
      activeInterviewRoomMounts = Math.max(0, activeInterviewRoomMounts - 1);
      if (activeInterviewRoomMounts === 0) {
        document.body.classList.remove('ador-interview-room-active');
      }
    };
  }, []);

  const stopStreamTracks = useCallback((stream: MediaStream | null, kind?: 'audio' | 'video') => {
    if (!stream) return;
    for (const track of stream.getTracks()) {
      if (!kind || track.kind === kind) {
        try {
          track.stop();
        } catch {
          // Ignore track cleanup error
        }
        if (kind) {
          try {
            stream.removeTrack(track);
          } catch {
            // Ignore removeTrack error
          }
        }
      }
    }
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
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (!isUnmountedRef.current) setRemoteAutoplayBlocked(false);
          })
          .catch((err: any) => {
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

  useEffect(() => {
    syncLocalVideoPreview();
  }, [mediaStatus, videoEnabled, lowBandwidthMode, syncLocalVideoPreview]);

  useEffect(() => {
    syncRemoteVideoPreview();
  }, [hasRemoteVideo, hasRemoteAudio, remotePeer, syncRemoteVideoPreview]);

  const sendRoomSignal = useCallback(
    async (
      signalType: 'offer' | 'answer' | 'candidate' | 'hangup' | 'media-state',
      signalPayload: any,
      toPeerId?: string
    ) => {
      if (signalType === 'offer') {
        setOfferSent((n) => n + 1);
        console.info('[AdorWebRTC] offerSent', {
          roomId: safeRoomIdRef.current,
          role: resolvedRoleRef.current,
          toPeerId,
        });
      } else if (signalType === 'answer') {
        setAnswerSent((n) => n + 1);
        console.info('[AdorWebRTC] answerSent', {
          roomId: safeRoomIdRef.current,
          role: resolvedRoleRef.current,
          toPeerId,
        });
      } else if (signalType === 'candidate') {
        setIceCount((n) => n + 1);
        console.info('[AdorWebRTC] iceCandidateOut', {
          roomId: safeRoomIdRef.current,
          role: resolvedRoleRef.current,
          toPeerId,
        });
      }
      await syncManager.signalWebRtcInterview({
        action: 'signal',
        roomId: safeRoomIdRef.current,
        tutorId: tutorIdRef.current,
        tutorEmail: tutorEmailRef.current,
        roleHint: resolvedRoleRef.current,
        peerId: peerIdRef.current,
        toPeerId,
        displayName: displaySelfNameRef.current,
        signalType,
        signalPayload,
      });
    },
    []
  );

  const applyAudioBandwidthConstraint = useCallback(async (audioOnly: boolean) => {
    const sender = audioSenderRef.current;
    if (!sender || typeof sender.getParameters !== 'function' || typeof sender.setParameters !== 'function') return;
    try {
      const params = sender.getParameters();
      if (!params.encodings || params.encodings.length === 0) {
        params.encodings = [{}];
      }
      if (audioOnly) {
        params.encodings[0].maxBitrate = 28000;
      } else {
        delete params.encodings[0].maxBitrate;
      }
      await sender.setParameters(params);
    } catch {
      // Some browsers omit audio encoding bitrate control — safe no-op
    }
  }, []);

  const destroyPeerConnection = useCallback(() => {
    if (pcRef.current) {
      try {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.onnegotiationneeded = null;
        pcRef.current.oniceconnectionstatechange = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.close();
      } catch {
        // Ignore close error
      }
      pcRef.current = null;
    }
    audioSenderRef.current = null;
    videoSenderRef.current = null;
    activeRemotePeerIdRef.current = '';
    pendingCandidatesRef.current = [];
    makingOfferRef.current = false;
    ignoreOfferRef.current = false;
    remoteStreamRef.current = null;
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    setHasRemoteVideo(false);
    setHasRemoteAudio(false);
    setRemoteTrackCount(0);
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

      const localStream = localStreamRef.current;
      if (localStream) {
        const audioTrack = localStream.getAudioTracks()[0] || null;
        const videoTrack = localStream.getVideoTracks()[0] || null;
        if (audioTrack) {
          audioSenderRef.current = pc.addTrack(audioTrack, localStream);
          void applyAudioBandwidthConstraint(lowBandwidthRef.current);
        } else {
          const atx = pc.addTransceiver('audio', { direction: 'sendrecv' });
          audioSenderRef.current = atx.sender;
        }
        if (videoTrack && !lowBandwidthRef.current) {
          videoSenderRef.current = pc.addTrack(videoTrack, localStream);
        } else {
          const vtx = pc.addTransceiver('video', { direction: 'sendrecv' });
          videoSenderRef.current = vtx.sender;
        }
      } else {
        const atx = pc.addTransceiver('audio', { direction: 'sendrecv' });
        const vtx = pc.addTransceiver('video', { direction: 'sendrecv' });
        audioSenderRef.current = atx.sender;
        videoSenderRef.current = vtx.sender;
      }

      pc.ontrack = (event) => {
        const nextStream = new MediaStream();
        if (remoteStreamRef.current) {
          for (const existingTrack of remoteStreamRef.current.getTracks()) {
            if (existingTrack.readyState !== 'ended') {
              nextStream.addTrack(existingTrack);
            }
          }
        }
        const incomingStreams = event.streams || [];
        if (incomingStreams.length > 0) {
          for (const t of incomingStreams[0].getTracks()) {
            const exists = nextStream.getTracks().some((ex) => ex.id === t.id);
            if (!exists) {
              nextStream.addTrack(t);
            }
          }
        } else if (event.track) {
          const exists = nextStream.getTracks().some((ex) => ex.id === event.track.id);
          if (!exists) {
            nextStream.addTrack(event.track);
          }
        }
        remoteStreamRef.current = nextStream;
        const totalTracks = nextStream.getTracks().length;
        setRemoteTrackCount(totalTracks);
        console.info('[AdorWebRTC] remoteTrackCount', {
          roomId: safeRoomIdRef.current,
          remoteTrackCount: totalTracks,
          kind: event.track?.kind,
        });
        if (event.track.kind === 'video') {
          setHasRemoteVideo(true);
          event.track.onmute = () => {};
          event.track.onunmute = () => {
            setHasRemoteVideo(true);
            syncRemoteVideoPreview();
          };
        } else if (event.track.kind === 'audio') {
          setHasRemoteAudio(true);
        }
        syncRemoteVideoPreview();
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          void sendRoomSignal('candidate', event.candidate.toJSON(), targetPeerId);
        }
      };

      const updateConnState = () => {
        if (isUnmountedRef.current || explicitEndRef.current) return;
        const iceState = pc.iceConnectionState;
        const connState = pc.connectionState;
        if (connState === 'connected' || iceState === 'connected' || iceState === 'completed') {
          missedPeerPollsRef.current = 0;
          setCallLinkState('connected');
          setPeerNotice('');
          syncRemoteVideoPreview();
        } else if (connState === 'connecting' || iceState === 'checking' || connState === 'new') {
          setCallLinkState((prev) => (prev === 'connected' ? 'connected' : 'connecting'));
        } else if (connState === 'disconnected' || iceState === 'disconnected') {
          // Non-fatal transient state — never kick out or close room
          setCallLinkState('reconnecting');
        } else if (connState === 'failed' || iceState === 'failed') {
          setCallLinkState('reconnecting');
          const now = Date.now();
          if (resolvedRoleRef.current === 'admin' && !makingOfferRef.current && now - lastIceRestartAtRef.current > 5000) {
            lastIceRestartAtRef.current = now;
            try {
              pc.restartIce?.();
            } catch {
              // Ignore ICE restart unsupported error
            }
            void (async () => {
              try {
                makingOfferRef.current = true;
                const offer = await pc.createOffer({ iceRestart: true });
                await pc.setLocalDescription(offer);
                if (pc.localDescription) {
                  await sendRoomSignal('offer', pc.localDescription, targetPeerId);
                }
              } catch {
                // Will retry on manual Reconnect or next failed transition
              } finally {
                makingOfferRef.current = false;
              }
            })();
          }
        }
      };

      pc.oniceconnectionstatechange = updateConnState;
      pc.onconnectionstatechange = updateConnState;

      pc.onnegotiationneeded = async () => {
        if (resolvedRoleRef.current !== 'admin' && pc.signalingState === 'stable' && !pc.currentRemoteDescription) {
          // Tutor waits for Admin initial offer unless already connected mid-call
          return;
        }
        if (makingOfferRef.current || pc.signalingState !== 'stable') return;
        try {
          makingOfferRef.current = true;
          await pc.setLocalDescription();
          if (pc.localDescription) {
            await sendRoomSignal('offer', pc.localDescription, targetPeerId);
          }
        } catch {
          // Ignore negotiation interruption
        } finally {
          makingOfferRef.current = false;
        }
      };

      return pc;
    },
    [applyAudioBandwidthConstraint, destroyPeerConnection, sendRoomSignal, syncRemoteVideoPreview]
  );

  const acquireLocalMedia = useCallback(
    (opts?: { audioOnly?: boolean; facing?: 'user' | 'environment'; deviceId?: string }) => {
      const task = (async () => {
        if (typeof window === 'undefined') return;
        const wantAudioOnly = opts?.audioOnly ?? lowBandwidthRef.current;
        const nextFacing = opts?.facing ?? facingMode;

        const isInsecure =
          window.isSecureContext === false &&
          window.location.hostname !== 'localhost' &&
          window.location.hostname !== '127.0.0.1';
        if (isInsecure || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
          setMediaStatus('error');
          setMediaErrorKind('insecure_context');
          setMediaErrorDetail(tr.mediaErrSecureContextDesc);
          return;
        }

        setMediaStatus('acquiring');
        setMediaErrorKind(null);
        setMediaErrorDetail('');

        const videoConstraints: boolean | MediaTrackConstraints = wantAudioOnly
          ? false
          : opts?.deviceId
          ? { deviceId: { exact: opts.deviceId }, width: { ideal: 960, max: 1280 }, height: { ideal: 540, max: 720 } }
          : { facingMode: { ideal: nextFacing }, width: { ideal: 960, max: 1280 }, height: { ideal: 540, max: 720 } };

        let stream: MediaStream | null = null;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
            video: videoConstraints,
          });
        } catch (err: any) {
          const errName = String(err?.name || '');
          if ((errName === 'OverconstrainedError' || errName === 'ConstraintNotSatisfiedError') && !wantAudioOnly) {
            try {
              stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
            } catch (fallbackErr: any) {
              err = fallbackErr;
            }
          }
          if (!stream) {
            const finalName = String(err?.name || 'Error');
            const finalMsg = String(err?.message || finalName);
            if (finalName === 'NotAllowedError' || finalName === 'PermissionDeniedError' || finalName === 'SecurityError') {
              setMediaErrorKind('not_allowed');
            } else if (finalName === 'NotFoundError' || finalName === 'DevicesNotFoundError') {
              setMediaErrorKind('not_found');
            } else if (finalName === 'NotReadableError' || finalName === 'TrackStartError' || finalName === 'AbortError') {
              setMediaErrorKind('not_readable');
            } else {
              setMediaErrorKind('generic');
            }
            setMediaErrorDetail(finalMsg);
            setMediaStatus('error');
            return;
          }
        }

        if (isUnmountedRef.current) {
          stopStreamTracks(stream);
          return;
        }

        // Stop old stream tracks cleanly and store new local stream
        stopStreamTracks(localStreamRef.current);
        localStreamRef.current = stream;

        for (const at of stream.getAudioTracks()) {
          at.enabled = audioEnabledRef.current;
        }
        for (const vt of stream.getVideoTracks()) {
          vt.enabled = wantAudioOnly ? false : videoEnabledRef.current;
        }

        if (wantAudioOnly) {
          setLowBandwidthMode(true);
          setVideoEnabled(false);
        }

        syncLocalVideoPreview();

        // Update live PeerConnection senders seamlessly without dropping call
        if (pcRef.current) {
          const at = stream.getAudioTracks()[0] || null;
          const vt = wantAudioOnly ? null : stream.getVideoTracks()[0] || null;
          if (audioSenderRef.current && at) {
            if (typeof (audioSenderRef.current as any).setStreams === 'function') {
              try {
                (audioSenderRef.current as any).setStreams(stream);
              } catch {}
            }
            await audioSenderRef.current.replaceTrack(at).catch(() => {});
            await applyAudioBandwidthConstraint(wantAudioOnly);
          }
          if (videoSenderRef.current) {
            if (typeof (videoSenderRef.current as any).setStreams === 'function') {
              try {
                (videoSenderRef.current as any).setStreams(stream);
              } catch {}
            }
            await videoSenderRef.current.replaceTrack(vt).catch(() => {});
          }
        }

        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const cams = devices.filter((d) => d.kind === 'videoinput' && d.deviceId).map((d) => d.deviceId);
          if (cams.length > 0) {
            setVideoDeviceIds(cams);
          }
        } catch {
          // Ignore enumerateDevices error
        }

        setMediaStatus('ready');
      })();
      mediaReadyPromiseRef.current = task;
      return task;
    },
    [applyAudioBandwidthConstraint, facingMode, stopStreamTracks, syncLocalVideoPreview, tr.mediaErrSecureContextDesc]
  );

  // Request camera/mic once per canonical room key (never re-trigger on prop/displayId refresh)
  useEffect(() => {
    explicitEndRef.current = false;
    void acquireLocalMedia();
    return () => {
      stopStreamTracks(localStreamRef.current);
      localStreamRef.current = null;
      destroyPeerConnection();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomMapKey]);

  const handleIncomingSignal = useCallback(
    async (sig: {
      seq: number;
      fromPeerId: string;
      fromRole: 'admin' | 'tutor';
      type: 'offer' | 'answer' | 'candidate' | 'hangup' | 'media-state';
      payload: any;
    }) => {
      if (isUnmountedRef.current || !sig || !sig.fromPeerId || sig.fromPeerId === peerIdRef.current) return;

      if (sig.type === 'hangup') {
        if (activeRemotePeerIdRef.current === sig.fromPeerId) {
          destroyPeerConnection();
          setRemotePeer(null);
          setCallLinkState('waiting');
          setPeerNotice(tr.webrtcPeerEndedLabel);
        }
        return;
      }

      if (sig.type === 'media-state' && sig.payload && typeof sig.payload === 'object') {
        setRemotePeer((prev) =>
          prev && prev.peerId === sig.fromPeerId
            ? {
                ...prev,
                audioEnabled: Boolean(sig.payload.audioEnabled),
                videoEnabled: Boolean(sig.payload.videoEnabled),
                audioOnly: Boolean(sig.payload.audioOnly),
              }
            : prev
        );
        return;
      }

      if (sig.type === 'offer' && !localStreamRef.current && mediaReadyPromiseRef.current) {
        await Promise.race([
          mediaReadyPromiseRef.current.catch(() => {}),
          new Promise<void>((resolve) => setTimeout(resolve, 2000)),
        ]);
        if (isUnmountedRef.current || explicitEndRef.current) return;
      }

      let pc = pcRef.current;
      if (!pc || activeRemotePeerIdRef.current !== sig.fromPeerId) {
        if (sig.type === 'offer' || sig.type === 'candidate') {
          pc = createPeerConnectionForRemote(sig.fromPeerId);
        } else {
          return;
        }
      }

      if (sig.type === 'candidate' && sig.payload) {
        setIceCount((n) => n + 1);
        console.info('[AdorWebRTC] iceCandidateIn', {
          roomId: safeRoomIdRef.current,
          fromPeerId: sig.fromPeerId,
        });
        if (pc.remoteDescription && pc.remoteDescription.type) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(sig.payload));
          } catch {
            // Ignore late candidate errors cleanly
          }
        } else {
          pendingCandidatesRef.current.push(sig.payload);
        }
        return;
      }

      if ((sig.type === 'offer' || sig.type === 'answer') && sig.payload) {
        const polite = resolvedRoleRef.current === 'tutor';
        const offerCollision =
          sig.payload.type === 'offer' && (makingOfferRef.current || pc.signalingState !== 'stable');
        ignoreOfferRef.current = !polite && offerCollision;
        if (ignoreOfferRef.current) {
          return;
        }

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
            setCallLinkState('connecting');
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            if (pc.localDescription) {
              await sendRoomSignal('answer', pc.localDescription, sig.fromPeerId);
            }
          }
        } catch {
          // Keep room alive and surface non-fatal reconnecting state
          if (!isUnmountedRef.current && !explicitEndRef.current) {
            setCallLinkState('reconnecting');
          }
        }
      }
    },
    [createPeerConnectionForRemote, destroyPeerConnection, peerId, sendRoomSignal, tr.webrtcPeerEndedLabel]
  );

  const processRoomSyncResponse = useCallback(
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
      const otherPeer = peersList.find((p) => p && p.peerId !== peerIdRef.current && p.role !== resolvedRoleRef.current) || null;

      if (otherPeer) {
        missedPeerPollsRef.current = 0;
        const normalizedPeer: RemotePeerInfo = {
          peerId: String(otherPeer.peerId),
          role: otherPeer.role === 'admin' ? 'admin' : 'tutor',
          name: String(
            otherPeer.name || (otherPeer.role === 'admin' ? 'Ador Coordinator' : cleanTutorDisplayRef.current)
          ),
          audioEnabled: otherPeer.audioEnabled !== false,
          videoEnabled: otherPeer.videoEnabled !== false,
          audioOnly: Boolean(otherPeer.audioOnly),
        };
        setRemotePeer(normalizedPeer);
        setPeerNotice('');

        if (activeRemotePeerIdRef.current !== normalizedPeer.peerId) {
          // Lock immediately so concurrent polls never duplicate offers
          activeRemotePeerIdRef.current = normalizedPeer.peerId;
          setCallLinkState('connecting');
          if (resolvedRoleRef.current === 'admin') {
            void (async () => {
              if (!localStreamRef.current && mediaReadyPromiseRef.current) {
                await Promise.race([
                  mediaReadyPromiseRef.current.catch(() => {}),
                  new Promise<void>((resolve) => setTimeout(resolve, 2000)),
                ]);
              }
              if (
                isUnmountedRef.current ||
                explicitEndRef.current ||
                activeRemotePeerIdRef.current !== normalizedPeer.peerId
              ) {
                return;
              }
              const pc = createPeerConnectionForRemote(normalizedPeer.peerId);
              try {
                makingOfferRef.current = true;
                const offer = await pc.createOffer();
                await pc.setLocalDescription(offer);
                if (pc.localDescription) {
                  await sendRoomSignal('offer', pc.localDescription, normalizedPeer.peerId);
                }
              } catch {
                // Retry on next state transition or manual reconnect
              } finally {
                makingOfferRef.current = false;
              }
            })();
          } else {
            createPeerConnectionForRemote(normalizedPeer.peerId);
          }
        }
      } else if (activeRemotePeerIdRef.current && !peersList.some((p) => p?.peerId === activeRemotePeerIdRef.current)) {
        // Never tear down an active call on polling hiccups; stay in non-fatal reconnecting state
        const pcIce = pcRef.current?.iceConnectionState;
        const pcConn = pcRef.current?.connectionState;
        if (pcIce === 'connected' || pcIce === 'completed' || pcConn === 'connected') {
          missedPeerPollsRef.current = 0;
        } else {
          missedPeerPollsRef.current += 1;
          if (missedPeerPollsRef.current >= 3) {
            setCallLinkState('reconnecting');
          }
        }
      } else if (!otherPeer && !activeRemotePeerIdRef.current) {
        setRemotePeer(null);
      }

      const signals = Array.isArray(resp.signals) ? resp.signals : [];
      if (signals.length > 0) {
        for (const s of signals) {
          if (typeof s.seq === 'number' && s.seq > sinceSeqRef.current) {
            sinceSeqRef.current = s.seq;
          }
          signalChainRef.current = signalChainRef.current
            .then(() => handleIncomingSignal(s))
            .catch(() => {});
        }
      }
    },
    [createPeerConnectionForRemote, destroyPeerConnection, handleIncomingSignal, sendRoomSignal]
  );

  const processRoomSyncResponseRef = useRef(processRoomSyncResponse);
  processRoomSyncResponseRef.current = processRoomSyncResponse;

  // Scoped room join + polling loop — strictly keyed to [roomMapKey, reconnectTick]
  // Never depends on session/auth/user objects or unstable callbacks, and NEVER calls leave/end on cleanup!
  useEffect(() => {
    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let pollInFlight = false;
    const scopeToken = `${roomMapKey}:${reconnectTick}`;

    const doPoll = async () => {
      if (cancelled || isUnmountedRef.current || explicitEndRef.current || pollInFlight) return;
      pollInFlight = true;
      try {
        const res = await syncManager.signalWebRtcInterview({
          action: 'poll',
          roomId: safeRoomIdRef.current,
          tutorId: tutorIdRef.current,
          tutorEmail: tutorEmailRef.current,
          roleHint: resolvedRoleRef.current,
          peerId: peerIdRef.current,
          sinceSeq: sinceSeqRef.current,
        });
        if (!cancelled && res.success) {
          setSignalingError('');
          processRoomSyncResponseRef.current(res);
        } else if (!cancelled && !res.success && res.error) {
          setSignalingError(res.error);
          setCallLinkState((prev) => (prev === 'connected' ? 'connected' : 'reconnecting'));
        }
      } finally {
        pollInFlight = false;
      }
    };

    const initJoin = async () => {
      if (joinedScopeRef.current === scopeToken) return;
      joinedScopeRef.current = scopeToken;
      setRoomJoined(false);
      const joinRes = await syncManager.signalWebRtcInterview({
        action: 'join',
        roomId: safeRoomIdRef.current,
        tutorId: tutorIdRef.current,
        tutorEmail: tutorEmailRef.current,
        roleHint: resolvedRoleRef.current,
        peerId: peerIdRef.current,
        displayName: displaySelfNameRef.current,
        sinceSeq: sinceSeqRef.current,
        audioEnabled: audioEnabledRef.current,
        videoEnabled: lowBandwidthRef.current ? false : videoEnabledRef.current,
        audioOnly: lowBandwidthRef.current,
      });
      if (cancelled || isUnmountedRef.current || explicitEndRef.current) return;
      if (!joinRes.success) {
        joinedScopeRef.current = '';
        setRoomJoined(false);
        setSignalingError(joinRes.error || 'Unable to authenticate interview signaling room.');
        setCallLinkState('reconnecting');
        // Retry polling gently instead of terminating the interview
        pollTimer = setInterval(() => {
          void doPoll();
        }, 2500);
        return;
      }
      setRoomJoined(true);
      console.info('[AdorWebRTC] roomJoined', {
        roomId: safeRoomIdRef.current,
        role: resolvedRoleRef.current,
        peerId: peerIdRef.current,
        peersCount: Array.isArray(joinRes.peers) ? joinRes.peers.length : 0,
      });
      setSignalingError('');
      processRoomSyncResponseRef.current(joinRes);
      pollTimer = setInterval(() => {
        void doPoll();
      }, 1000);
    };

    void initJoin();

    const onSseWake = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      const incomingKey = detail?.roomId
        ? normalizeRoomKey(detail.roomId).replace(/^ador-interview-/, 'adorinterview-')
        : '';
      if (!incomingKey || incomingKey === roomMapKey) {
        void doPoll();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('ador_webrtc_signal_wake', onSseWake);
    }

    return () => {
      cancelled = true;
      if (joinedScopeRef.current === scopeToken) {
        joinedScopeRef.current = '';
      }
      if (pollTimer) clearInterval(pollTimer);
      if (typeof window !== 'undefined') {
        window.removeEventListener('ador_webrtc_signal_wake', onSseWake);
      }
    };
  }, [roomMapKey, reconnectTick]);

  // Send 'leave' ONLY when End Call is explicitly clicked or when the modal genuinely unmounts
  useEffect(() => {
    mountedAtRef.current = Date.now();
    leaveSentRef.current = false;
    return () => {
      const aliveMs = Date.now() - mountedAtRef.current;
      if (!leaveSentRef.current && (explicitEndRef.current || aliveMs > 350)) {
        leaveSentRef.current = true;
        void syncManager.signalWebRtcInterview({
          action: 'leave',
          roomId: safeRoomIdRef.current,
          tutorId: tutorIdRef.current,
          tutorEmail: tutorEmailRef.current,
          roleHint: resolvedRoleRef.current,
          peerId: peerIdRef.current,
        });
      }
    };
  }, []);

  const handleReconnectCall = useCallback(() => {
    const oldPeerId = peerIdRef.current;
    if (oldPeerId) {
      void syncManager.signalWebRtcInterview({
        action: 'leave',
        roomId: safeRoomIdRef.current,
        tutorId: tutorIdRef.current,
        tutorEmail: tutorEmailRef.current,
        roleHint: resolvedRoleRef.current,
        peerId: oldPeerId,
      });
    }
    peerIdRef.current = `${resolvedRoleRef.current}-${Math.random().toString(36).slice(2, 10)}`;
    missedPeerPollsRef.current = 0;
    lastIceRestartAtRef.current = 0;
    joinedScopeRef.current = '';
    setRoomJoined(false);
    setOfferSent(0);
    setAnswerSent(0);
    setIceCount(0);
    setRemoteTrackCount(0);
    destroyPeerConnection();
    sinceSeqRef.current = 0;
    setRemotePeer(null);
    setPeerNotice('');
    setSignalingError('');
    setRemoteAutoplayBlocked(false);
    setCallLinkState('reconnecting');
    setReconnectTick((n) => n + 1);
  }, [destroyPeerConnection]);

  // Interactive WebRTC Controls
  const handleToggleMute = useCallback(() => {
    const nextAudio = !audioEnabled;
    setAudioEnabled(nextAudio);
    const stream = localStreamRef.current;
    if (stream) {
      for (const track of stream.getAudioTracks()) {
        track.enabled = nextAudio;
      }
    }
    void sendRoomSignal('media-state', {
      audioEnabled: nextAudio,
      videoEnabled: lowBandwidthMode ? false : videoEnabled,
      audioOnly: lowBandwidthMode,
    });
  }, [audioEnabled, lowBandwidthMode, sendRoomSignal, videoEnabled]);

  const handleToggleCamera = useCallback(async () => {
    if (lowBandwidthMode || !videoEnabled) {
      // Turn camera back on cleanly (exits audio-only mode if needed)
      setLowBandwidthMode(false);
      setVideoEnabled(true);
      await applyAudioBandwidthConstraint(false);
      let stream = localStreamRef.current;
      const existingVid = stream?.getVideoTracks().find((t) => t.readyState === 'live') || null;
      if (existingVid) {
        existingVid.enabled = true;
        if (videoSenderRef.current) {
          await videoSenderRef.current.replaceTrack(existingVid).catch(() => {});
        }
      } else {
        try {
          const camStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: facingMode }, width: { ideal: 960, max: 1280 }, height: { ideal: 540, max: 720 } },
          });
          const newTrack = camStream.getVideoTracks()[0];
          if (newTrack) {
            if (!stream) {
              stream = new MediaStream();
              localStreamRef.current = stream;
            }
            stream.addTrack(newTrack);
            syncLocalVideoPreview();
            if (videoSenderRef.current) {
              await videoSenderRef.current.replaceTrack(newTrack).catch(() => {});
            }
          }
        } catch {
          setVideoEnabled(false);
          return;
        }
      }
      void sendRoomSignal('media-state', {
        audioEnabled,
        videoEnabled: true,
        audioOnly: false,
      });
    } else {
      // Turn camera off cleanly and release camera track
      setVideoEnabled(false);
      if (videoSenderRef.current) {
        await videoSenderRef.current.replaceTrack(null).catch(() => {});
      }
      stopStreamTracks(localStreamRef.current, 'video');
      syncLocalVideoPreview();
      void sendRoomSignal('media-state', {
        audioEnabled,
        videoEnabled: false,
        audioOnly: lowBandwidthMode,
      });
    }
  }, [
    applyAudioBandwidthConstraint,
    audioEnabled,
    facingMode,
    lowBandwidthMode,
    sendRoomSignal,
    stopStreamTracks,
    syncLocalVideoPreview,
    videoEnabled,
  ]);

  const handleSwitchCamera = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    const nextFacing: 'user' | 'environment' = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacing);
    setLowBandwidthMode(false);
    setVideoEnabled(true);

    let nextDeviceId: string | undefined;
    if (videoDeviceIds.length > 1) {
      const nextIdx = (activeVideoDeviceIdx + 1) % videoDeviceIds.length;
      setActiveVideoDeviceIdx(nextIdx);
      nextDeviceId = videoDeviceIds[nextIdx];
    }

    try {
      const camStream = await navigator.mediaDevices.getUserMedia({
        video: nextDeviceId
          ? { deviceId: { exact: nextDeviceId }, width: { ideal: 960, max: 1280 }, height: { ideal: 540, max: 720 } }
          : { facingMode: { exact: nextFacing }, width: { ideal: 960, max: 1280 }, height: { ideal: 540, max: 720 } },
      }).catch(() =>
        navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: nextFacing }, width: { ideal: 960, max: 1280 }, height: { ideal: 540, max: 720 } },
        })
      );
      const newTrack = camStream.getVideoTracks()[0];
      if (!newTrack) return;

      stopStreamTracks(localStreamRef.current, 'video');
      if (!localStreamRef.current) {
        localStreamRef.current = new MediaStream();
      }
      localStreamRef.current.addTrack(newTrack);
      syncLocalVideoPreview();

      if (videoSenderRef.current) {
        await videoSenderRef.current.replaceTrack(newTrack).catch(() => {});
      }
      void sendRoomSignal('media-state', {
        audioEnabled,
        videoEnabled: true,
        audioOnly: false,
      });
    } catch {
      // Revert facing toggle if device only has one camera
      setFacingMode(facingMode);
    }
  }, [
    activeVideoDeviceIdx,
    audioEnabled,
    facingMode,
    sendRoomSignal,
    stopStreamTracks,
    syncLocalVideoPreview,
    videoDeviceIds,
  ]);

  const handleToggleLowBandwidthAudioOnly = useCallback(async () => {
    const nextLow = !lowBandwidthMode;
    setLowBandwidthMode(nextLow);
    await applyAudioBandwidthConstraint(nextLow);
    if (nextLow) {
      setVideoEnabled(false);
      if (videoSenderRef.current) {
        await videoSenderRef.current.replaceTrack(null).catch(() => {});
      }
      stopStreamTracks(localStreamRef.current, 'video');
      syncLocalVideoPreview();
      void sendRoomSignal('media-state', {
        audioEnabled,
        videoEnabled: false,
        audioOnly: true,
      });
    } else {
      setVideoEnabled(true);
      await acquireLocalMedia({ audioOnly: false, facing: facingMode });
      void sendRoomSignal('media-state', {
        audioEnabled,
        videoEnabled: true,
        audioOnly: false,
      });
    }
  }, [
    acquireLocalMedia,
    applyAudioBandwidthConstraint,
    audioEnabled,
    facingMode,
    lowBandwidthMode,
    sendRoomSignal,
    stopStreamTracks,
    syncLocalVideoPreview,
  ]);

  const handleEndCall = useCallback(() => {
    explicitEndRef.current = true;
    setCallLinkState('ended');
    if (!leaveSentRef.current) {
      leaveSentRef.current = true;
      void syncManager.signalWebRtcInterview({
        action: 'leave',
        roomId: safeRoomIdRef.current,
        tutorId: tutorIdRef.current,
        tutorEmail: tutorEmailRef.current,
        roleHint: resolvedRoleRef.current,
        peerId: peerIdRef.current,
      });
    }
    stopStreamTracks(localStreamRef.current);
    localStreamRef.current = null;
    destroyPeerConnection();
    setIsFullscreen(false);
    onCloseRef.current();
  }, [destroyPeerConnection, stopStreamTracks]);

  useEffect(() => {
    if (mode !== 'modal' && !isFullscreen && !isMobileViewport) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          handleEndCall();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, isFullscreen, isMobileViewport, handleEndCall]);

  const handleCopyRoomLink = async () => {
    const ok = await copyTextToClipboard(portalRoomUrl);
    if (ok) {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    }
  };

  const canShowSwitchCamera = videoDeviceIds.length > 1 || isMobileTouchDevice() || isMobileViewport;
  const renderAsOverlay = mode === 'modal' || isFullscreen || isMobileViewport;

  const statusText = useMemo(() => {
    if (callLinkState === 'connected') return tr.webrtcConnectedLabel;
    if (callLinkState === 'connecting') return tr.webrtcConnectingLabel;
    if (callLinkState === 'reconnecting') return tr.webrtcReconnectingLabel;
    return tr.webrtcWaitingPeerLabel;
  }, [callLinkState, tr]);

  const renderErrorTitleAndMessage = () => {
    if (mediaErrorKind === 'not_allowed') {
      return {
        title: tr.mediaErrNotAllowedTitle,
        desc: tr.mediaErrNotAllowedSteps,
        showAudioOnlyOption: false,
      };
    }
    if (mediaErrorKind === 'not_found') {
      return {
        title: tr.mediaErrNotFoundTitle,
        desc: tr.mediaErrNotFoundDesc,
        showAudioOnlyOption: true,
      };
    }
    if (mediaErrorKind === 'not_readable') {
      return {
        title: tr.mediaErrNotReadableTitle,
        desc: tr.mediaErrNotReadableDesc,
        showAudioOnlyOption: true,
      };
    }
    if (mediaErrorKind === 'insecure_context') {
      return {
        title: tr.mediaErrGenericTitle,
        desc: tr.mediaErrSecureContextDesc,
        showAudioOnlyOption: false,
      };
    }
    return {
      title: tr.mediaBlockedTitle,
      desc: tr.mediaBlockedDesc,
      showAudioOnlyOption: true,
    };
  };

  const errInfo = renderErrorTitleAndMessage();
  const remoteShowsVideo = Boolean(
    hasRemoteVideo && (!remotePeer || (!remotePeer.audioOnly && remotePeer.videoEnabled !== false))
  );

  const panelBody = (
    <div
      {...getRtlLayoutAttrs(language)}
      className={`ador-interview-stage bg-white text-[#004AAD] overflow-y-auto overflow-x-hidden shadow-2xl min-w-0 ${
        isFullscreen || isMobileViewport
          ? 'w-full h-[100dvh] max-w-none max-h-none rounded-none border-0'
          : mode === 'modal'
          ? 'w-full max-w-5xl max-h-[92dvh] rounded-3xl border-2 border-[#004AAD]'
          : 'w-full max-w-full rounded-2xl border-2 border-[#004AAD]'
      }`}
    >
      {/* Top Bar — Royal Blue (#004AAD) & White (#FFFFFF) */}
      <div className="bg-[#004AAD] text-white px-3 py-2 sm:px-5 sm:py-3 border-b-2 border-white flex flex-wrap items-center justify-between gap-2 shrink-0 min-w-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-xl bg-white text-[#004AAD] flex items-center justify-center shrink-0">
            <Video className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="px-2 py-0.5 rounded-md bg-white text-[#004AAD] font-mono text-[11px] font-black shrink-0">
                <bdi>{displayTutorId}</bdi>
              </span>
              <h3 className="text-xs sm:text-sm font-black text-white truncate max-w-[140px] sm:max-w-xs">
                <bdi>{cleanTutorDisplay}</bdi>
              </h3>
              <InterviewStatusBadge status={normStatus} language={language} compact />
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 text-[10px] sm:text-[11px] text-white/90 font-semibold mt-0.5 min-w-0">
              <span className="font-mono bg-white/15 px-1.5 py-0.5 rounded truncate max-w-[200px] sm:max-w-none">
                {tr.roomIdLabel}: <bdi>{safeRoomId}</bdi>
              </span>
              <span className="inline-flex items-center gap-1">
                <Wifi className="w-3 h-3 shrink-0" />
                <bdi>{hasTurnRelay ? tr.natTurnRelayLabel : tr.natStunP2pLabel}</bdi>
              </span>
              {formattedSchedule && (
                <span className="hidden md:inline truncate">
                  {tr.scheduledDateTimeLabel}: <bdi>{formattedSchedule}</bdi>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyRoomLink()}
            title={tr.copyRoomLinkBtn}
            aria-label={tr.copyRoomLinkBtn}
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white text-white hover:text-[#004AAD] border border-white text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            {linkCopied ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
            <span>{linkCopied ? tr.roomLinkCopiedBtn : tr.copyRoomLinkBtn}</span>
          </button>

          {!isMobileViewport && (
            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              aria-label={isFullscreen ? tr.exitFullscreenBtn : tr.fullscreenBtn}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white text-white hover:text-[#004AAD] border border-white text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="hidden md:inline">{isFullscreen ? tr.exitFullscreenBtn : tr.fullscreenBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleEndCall}
            aria-label={tr.leaveCloseInterviewBtn}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white text-[#004AAD] hover:bg-white/90 border border-white text-[11px] sm:text-xs font-black transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>{tr.adminCancelBtn}</span>
          </button>
        </div>
      </div>

      {/* Optional Admin Quick Outcome Controls Inside Video Room */}
      {adminControlsSlot && (
        <div className="bg-white border-b-2 border-[#004AAD] px-3 py-2 sm:px-4 sm:py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0 min-w-0">
          {adminControlsSlot}
        </div>
      )}

      {/* Main WebRTC Stage */}
      {mediaStatus === 'error' ? (
        <div className="flex-1 min-h-0 overflow-y-auto bg-white text-[#004AAD] flex items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-lg rounded-2xl border-2 border-[#004AAD] bg-white p-5 sm:p-7 shadow-lg space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#004AAD] text-white flex items-center justify-center mx-auto shadow-md">
              <ShieldAlert className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-lg bg-[#004AAD] text-white font-mono text-xs font-black">
                  <bdi>{displayTutorId}</bdi>
                </span>
                <InterviewStatusBadge status={normStatus} language={language} compact />
              </div>
              <h4 className="text-lg sm:text-xl font-black text-[#004AAD]">
                {errInfo.title}
              </h4>
              <p className="text-xs sm:text-sm font-semibold text-[#004AAD]/90 leading-relaxed text-left bg-white border border-[#004AAD]/25 rounded-xl p-3">
                {errInfo.desc}
              </p>
              {mediaErrorDetail && (
                <p className="text-[11px] font-mono text-[#004AAD]/75 bg-white border border-[#004AAD]/30 rounded-lg px-2.5 py-1 inline-block break-all">
                  {mediaErrorDetail}
                </p>
              )}
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => void acquireLocalMedia()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] border-2 border-[#004AAD] text-sm font-black shadow-md transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                <span>{tr.retryMediaBtn}</span>
              </button>

              {errInfo.showAudioOnlyOption && (
                <button
                  type="button"
                  onClick={() => void acquireLocalMedia({ audioOnly: true })}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white text-[#004AAD] hover:bg-[#004AAD] hover:text-white border-2 border-[#004AAD] text-xs font-black transition-colors cursor-pointer"
                >
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>{tr.continueAudioOnlyBtn}</span>
                </button>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void handleCopyRoomLink()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#004AAD] hover:bg-[#004AAD] hover:text-white border border-[#004AAD] text-xs font-bold transition-colors cursor-pointer"
                >
                  {linkCopied ? <Check className="w-4 h-4 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
                  <span>{linkCopied ? tr.roomLinkCopiedBtn : tr.copyRoomLinkBtn}</span>
                </button>

                <a
                  href={telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#004AAD] hover:bg-[#004AAD] hover:text-white border border-[#004AAD] text-xs font-bold transition-colors no-underline cursor-pointer"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>{tr.joinViaTelegramBtn}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative flex-1 min-h-0 w-full bg-[#004AAD] flex flex-col overflow-hidden">
          {/* Live Connection & Low-Bandwidth Status Strip */}
          <div className="px-3 py-1.5 sm:px-4 bg-white text-[#004AAD] border-b border-[#004AAD]/25 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  callLinkState === 'connected'
                    ? 'bg-[#004AAD]'
                    : 'bg-[#004AAD]/50 animate-pulse'
                }`}
              />
              <span className="truncate"><bdi>{peerNotice || statusText}</bdi></span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <span className="px-2 py-0.5 rounded-md border border-[#004AAD]/40 bg-white text-[#004AAD] font-mono text-[10px] font-bold">
                roomJoined:<bdi>{roomJoined ? '1' : '0'}</bdi> offerSent:<bdi>{offerSent}</bdi> answerSent:<bdi>{answerSent}</bdi> iceCount:<bdi>{iceCount}</bdi> remoteTrackCount:<bdi>{remoteTrackCount}</bdi>
              </span>
              {lowBandwidthMode && (
                <span className="px-2 py-0.5 rounded-md bg-[#004AAD] text-white text-[10px] font-black">
                  <bdi>{tr.audioOnlyActiveBadge}</bdi>
                </span>
              )}
              {signalingError && (
                <span className="px-2 py-0.5 rounded-md border border-[#004AAD] text-[#004AAD] text-[10px] font-bold truncate max-w-[220px]">
                  <bdi>{signalingError}</bdi>
                </span>
              )}
              <button
                type="button"
                onClick={handleReconnectCall}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-[#004AAD] hover:bg-[#004AAD] hover:text-white border border-[#004AAD] text-[10px] font-black transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3 h-3 shrink-0 ${callLinkState === 'reconnecting' ? 'animate-spin' : ''}`} />
                <span>{tr.webrtcReconnectBtn}</span>
              </button>
            </div>
          </div>

          {/* Non-fatal Reconnecting Banner */}
          {callLinkState === 'reconnecting' && (
            <div
              role="status"
              className="px-3 py-2 sm:px-4 bg-[#004AAD] text-white border-b border-white flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold shrink-0"
            >
              <div className="flex items-center gap-2 min-w-0">
                <RefreshCw className="w-3.5 h-3.5 shrink-0 animate-spin" />
                <span className="leading-snug"><bdi>{tr.reconnectingBannerDesc}</bdi></span>
              </div>
              <button
                type="button"
                onClick={handleReconnectCall}
                className="px-3 py-1 rounded-lg bg-white text-[#004AAD] text-[11px] font-black cursor-pointer hover:opacity-90 shrink-0"
              >
                {tr.webrtcReconnectBtn}
              </button>
            </div>
          )}

          {/* TURN Configuration Status Notice (missing or placeholder credentials) */}
          {(turnStatus === 'missing' || turnStatus === 'placeholder') && (
            <div
              role="note"
              className="px-3 py-1.5 sm:px-4 bg-white text-[#004AAD] border-b border-[#004AAD]/25 flex items-center gap-2 text-[10px] sm:text-[11px] font-bold shrink-0"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#004AAD]" />
              <span className="leading-snug">
                <bdi>{turnStatus === 'placeholder' ? tr.turnPlaceholderNotice : tr.turnMissingNotice}</bdi>
              </span>
            </div>
          )}

          {/* Primary Video / Audio Viewport */}
          <div className="relative flex-1 min-h-[180px] sm:min-h-[340px] w-full bg-[#004AAD] flex items-center justify-center overflow-hidden">
            {/* Remote Video Stream Element (Always mounted so audio plays even in audio-only mode!) */}
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              onLoadedMetadata={() => handleManualPlayRemoteMedia()}
              className={`w-full h-full object-cover ${remoteShowsVideo ? 'block' : 'opacity-0 pointer-events-none absolute inset-0'}`}
            />

            {/* Tap-to-Play Audio/Video Recovery if browser autoplay policy blocks playback */}
            {remoteAutoplayBlocked && remotePeer && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30">
                <button
                  type="button"
                  onClick={handleManualPlayRemoteMedia}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#004AAD] border-2 border-[#004AAD] shadow-xl text-xs font-black cursor-pointer hover:bg-[#004AAD] hover:text-white transition-colors"
                >
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>{tr.tapToPlayMediaBtn}</span>
                </button>
              </div>
            )}

            {/* Remote Placeholder / Waiting or Remote Audio-Only Overlay */}
            {!remoteShowsVideo && (
              <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 py-8 max-w-md space-y-4 text-white">
                <div className="w-20 h-20 rounded-full bg-white text-[#004AAD] border-4 border-white shadow-xl flex items-center justify-center">
                  {mediaStatus === 'acquiring' ? (
                    <RefreshCw className="w-9 h-9 animate-spin" />
                  ) : remotePeer ? (
                    <Volume2 className="w-9 h-9" />
                  ) : (
                    <UserCheck className="w-9 h-9" />
                  )}
                </div>
                <div className="space-y-1.5">
                  <p className="text-base sm:text-lg font-black text-white">
                    <bdi>{remotePeer ? remotePeer.name : tr.videoRoomTitle}</bdi>
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-white/90 leading-relaxed">
                    <bdi>
                      {remotePeer
                        ? remotePeer.audioOnly
                          ? tr.audioOnlyActiveBadge
                          : tr.webrtcConnectedLabel
                        : tr.webrtcWaitingPeerLabel}
                    </bdi>
                  </p>
                  {remotePeer && (
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#004AAD] text-[10px] font-black">
                        {remotePeer.audioEnabled ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
                        <span>{remotePeer.audioEnabled ? tr.unmuteMicBtn : tr.muteMicBtn}</span>
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Local Self-View PiP Card */}
            <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 w-28 h-36 sm:w-44 sm:h-32 rounded-2xl overflow-hidden border-2 border-white bg-[#004AAD] shadow-2xl flex flex-col items-center justify-center">
              {videoEnabled && !lowBandwidthMode && mediaStatus === 'ready' ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-white p-2 text-center gap-1">
                  <VideoOff className="w-6 h-6" />
                  <span className="text-[10px] font-black leading-tight">
                    {lowBandwidthMode ? tr.lowBandwidthOnBtn : tr.cameraOffBtn}
                  </span>
                </div>
              )}
              <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between gap-1 px-1.5 py-0.5 rounded-lg bg-[#004AAD]/90 text-white text-[10px] font-black">
                <span className="truncate">{displaySelfName} ({tr.youLabel})</span>
                {audioEnabled ? <Mic className="w-3 h-3 shrink-0" /> : <MicOff className="w-3 h-3 shrink-0" />}
              </div>
            </div>
          </div>

          {/* Interactive Live Controls Dock */}
          <div className="bg-white border-t-2 border-[#004AAD] px-2.5 py-2.5 sm:px-4 sm:py-3 shrink-0">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              {/* Mute / Unmute Mic */}
              <button
                type="button"
                onClick={handleToggleMute}
                aria-pressed={!audioEnabled}
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl border-2 text-xs font-black transition-colors cursor-pointer touch-manipulation ${
                  audioEnabled
                    ? 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'
                    : 'bg-[#004AAD] text-white border-[#004AAD]'
                }`}
              >
                {audioEnabled ? <Mic className="w-4 h-4 shrink-0" /> : <MicOff className="w-4 h-4 shrink-0" />}
                <span>{audioEnabled ? tr.muteMicBtn : tr.unmuteMicBtn}</span>
              </button>

              {/* Camera On / Off */}
              <button
                type="button"
                onClick={() => void handleToggleCamera()}
                aria-pressed={!videoEnabled || lowBandwidthMode}
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl border-2 text-xs font-black transition-colors cursor-pointer touch-manipulation ${
                  videoEnabled && !lowBandwidthMode
                    ? 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'
                    : 'bg-[#004AAD] text-white border-[#004AAD]'
                }`}
              >
                {videoEnabled && !lowBandwidthMode ? (
                  <Video className="w-4 h-4 shrink-0" />
                ) : (
                  <VideoOff className="w-4 h-4 shrink-0" />
                )}
                <span>{videoEnabled && !lowBandwidthMode ? tr.cameraOffBtn : tr.cameraOnBtn}</span>
              </button>

              {/* Switch Front / Back Camera */}
              {canShowSwitchCamera && (
                <button
                  type="button"
                  onClick={() => void handleSwitchCamera()}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-white text-[#004AAD] hover:bg-[#004AAD] hover:text-white border-2 border-[#004AAD] text-xs font-black transition-colors cursor-pointer touch-manipulation"
                >
                  <SwitchCamera className="w-4 h-4 shrink-0" />
                  <span>{tr.switchCameraBtn}</span>
                </button>
              )}

              {/* Low-Bandwidth Audio-Only Mode */}
              <button
                type="button"
                onClick={() => void handleToggleLowBandwidthAudioOnly()}
                aria-pressed={lowBandwidthMode}
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl border-2 text-xs font-black transition-colors cursor-pointer touch-manipulation ${
                  lowBandwidthMode
                    ? 'bg-[#004AAD] text-white border-[#004AAD]'
                    : 'bg-white text-[#004AAD] border-[#004AAD] hover:bg-[#004AAD] hover:text-white'
                }`}
              >
                <Wifi className="w-4 h-4 shrink-0" />
                <span>{lowBandwidthMode ? tr.lowBandwidthOffBtn : tr.lowBandwidthOnBtn}</span>
              </button>

              {/* End Call */}
              <button
                type="button"
                onClick={handleEndCall}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2 rounded-xl bg-[#004AAD] text-white hover:bg-white hover:text-[#004AAD] border-2 border-[#004AAD] text-xs font-black shadow-md transition-colors cursor-pointer touch-manipulation"
              >
                <PhoneOff className="w-4 h-4 shrink-0" />
                <span>{tr.endCallBtn}</span>
              </button>
            </div>
          </div>

          {/* Compact Helper Footer */}
          <div className="bg-white border-t border-[#004AAD]/20 px-3 py-1.5 sm:px-4 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] font-semibold text-[#004AAD] shrink-0 min-w-0">
            <span className="leading-snug truncate max-w-full">{tr.mobilePermissionHint}</span>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyRoomLink()}
                className="inline-flex items-center gap-1 font-black text-[#004AAD] hover:underline cursor-pointer"
              >
                {linkCopied ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
                <span>{linkCopied ? tr.roomLinkCopiedBtn : tr.copyRoomLinkBtn}</span>
              </button>
              <a
                href={telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-black text-[#004AAD] underline hover:opacity-80 cursor-pointer"
              >
                <Send className="w-3 h-3 shrink-0" />
                <span>@adortutors</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (renderAsOverlay) {
    const modalWrapper = (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${tr.videoRoomTitle} — ${displayTutorId}`}
        className={`ador-context-ignore ador-interview-backdrop fixed inset-0 z-[100020] bg-[#004AAD]/80 backdrop-blur-xs flex items-center justify-center overflow-y-auto ${
          isFullscreen || isMobileViewport ? 'p-0' : 'p-4'
        }`}
        onClick={(e) => {
          if (!isFullscreen && !isMobileViewport && e.target === e.currentTarget) {
            handleEndCall();
          }
        }}
      >
        {panelBody}
      </div>
    );
    return typeof document !== 'undefined' && document.body
      ? createPortal(modalWrapper, document.body)
      : modalWrapper;
  }

  return panelBody;
};
