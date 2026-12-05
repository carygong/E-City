import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BellRing,
  Camera,
  CheckCircle2,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import type { ExerciseAnalysisResult, ExerciseType, TargetUnit } from '../types/civic';
import {
  drawLimbOverlay,
  evaluateLimbExercise,
  getPoseLandmarker,
  type LimbMetrics,
  type LimbTrackerState,
} from '../utils/poseTracker';

interface ExerciseAlarmPanelProps {
  alarmTime: string;
  onAlarmTimeChange: (time: string) => void;
  exerciseType: ExerciseType;
  onExerciseTypeChange: (type: ExerciseType) => void;
  targetUnit: TargetUnit;
  onTargetUnitChange: (unit: TargetUnit) => void;
  targetReps: number;
  onTargetRepsChange: (amount: number) => void;
  completedReps: number;
  onRepVerified: (increment: number) => void;
  onResetExercise: () => void;
  alarmRinging: boolean;
  onTriggerAlarm: () => void;
  morningUnlocked: boolean;
}

const EXERCISE_LIST: ExerciseType[] = [
  'jumping_jacks',
  'squats',
  'pushups',
  'high_knees',
  'lunges',
  'plank_hold',
  'burpees',
  'mountain_climbers',
  'situps',
  'wall_sit',
];

const EXERCISE_META: Record<
  ExerciseType,
  {
    label: string;
    cue: string;
    defaultUnit: TargetUnit;
    repPresets: number[];
    secondPresets: number[];
  }
> = {
  jumping_jacks: {
    label: 'Jumping Jacks',
    cue: 'Keep full upper body in frame; bring arms overhead while stepping or jumping wide, then return.',
    defaultUnit: 'reps',
    repPresets: [15, 20, 30, 40],
    secondPresets: [20, 30, 45, 60],
  },
  squats: {
    label: 'Squats',
    cue: 'Step back so hips, knees, and ankles stay visible; squat parallel and drive upright cleanly.',
    defaultUnit: 'reps',
    repPresets: [10, 15, 20, 30],
    secondPresets: [20, 30, 45, 60],
  },
  pushups: {
    label: 'Push-ups',
    cue: 'Place camera at floor angle; lower chest cleanly to 90° and press back to full elbow extension.',
    defaultUnit: 'reps',
    repPresets: [5, 10, 15, 25],
    secondPresets: [20, 30, 45, 60],
  },
  high_knees: {
    label: 'High Knees',
    cue: 'Stand facing the camera with legs visible; drive alternating knees up to hip height cleanly.',
    defaultUnit: 'reps',
    repPresets: [16, 24, 30, 40],
    secondPresets: [20, 30, 45, 60],
  },
  lunges: {
    label: 'Lunges',
    cue: 'Step forward into a split stance; lower your back knee steadily until the front knee hits ~90°.',
    defaultUnit: 'reps',
    repPresets: [8, 12, 16, 24],
    secondPresets: [20, 30, 45, 60],
  },
  plank_hold: {
    label: 'Plank Hold',
    cue: 'Angle the camera sideways; hold shoulders, hips, and ankles in a straight horizontal line.',
    defaultUnit: 'seconds',
    repPresets: [5, 8, 10, 15],
    secondPresets: [20, 30, 45, 60],
  },
  burpees: {
    label: 'Burpees',
    cue: 'Keep full body visible; drop into a plank/squat, pop feet forward, and jump tall with arms up.',
    defaultUnit: 'reps',
    repPresets: [5, 10, 15, 20],
    secondPresets: [20, 30, 45, 60],
  },
  mountain_climbers: {
    label: 'Mountain Climbers',
    cue: 'Set camera at floor side angle in plank position; alternate driving knees rapidly toward your chest.',
    defaultUnit: 'reps',
    repPresets: [12, 20, 30, 40],
    secondPresets: [20, 30, 45, 60],
  },
  situps: {
    label: 'Sit-ups',
    cue: 'Position camera sideways on the floor; bend knees and curl torso smoothly upright toward thighs.',
    defaultUnit: 'reps',
    repPresets: [10, 15, 20, 30],
    secondPresets: [20, 30, 45, 60],
  },
  wall_sit: {
    label: 'Wall Sit',
    cue: 'Position camera sideways against a wall; lower hips until knees form ~90° and hold steady.',
    defaultUnit: 'seconds',
    repPresets: [5, 8, 10, 15],
    secondPresets: [20, 30, 45, 60],
  },
};

function ExerciseFormDiagram({ type }: { type: ExerciseType }) {
  if (type === 'pushups') {
    return (
      <svg
        viewBox="0 0 36 16"
        shapeRendering="crispEdges"
        className="w-full h-20 pixel-art-crisp text-slate-800 dark:text-slate-200"
        aria-hidden="true"
      >
        <rect x="2" y="14" width="32" height="1" fill="#94A3B8" />
        <rect x="7" y="5" width="3" height="3" fill="currentColor" />
        <rect x="10" y="7" width="8" height="2" fill="currentColor" />
        <rect x="18" y="9" width="7" height="2" fill="currentColor" />
        <rect x="25" y="11" width="4" height="3" fill="currentColor" />
        <rect x="10" y="9" width="2" height="5" fill="#2563EB" />
        <rect x="15" y="2" width="1" height="3" fill="#2563EB" />
        <rect x="14" y="4" width="3" height="1" fill="#2563EB" />
      </svg>
    );
  }
  if (type === 'squats') {
    return (
      <svg
        viewBox="0 0 36 16"
        shapeRendering="crispEdges"
        className="w-full h-20 pixel-art-crisp text-slate-800 dark:text-slate-200"
        aria-hidden="true"
      >
        <rect x="4" y="14" width="28" height="1" fill="#94A3B8" />
        <rect x="16" y="2" width="3" height="3" fill="currentColor" />
        <rect x="14" y="5" width="3" height="4" fill="currentColor" />
        <rect x="17" y="6" width="5" height="1" fill="#2563EB" />
        <rect x="13" y="9" width="6" height="2" fill="#2563EB" />
        <rect x="17" y="11" width="2" height="3" fill="currentColor" />
        <rect x="10" y="5" width="1" height="4" fill="#2563EB" />
        <rect x="9" y="8" width="3" height="1" fill="#2563EB" />
      </svg>
    );
  }
  if (type === 'high_knees') {
    return (
      <svg
        viewBox="0 0 36 16"
        shapeRendering="crispEdges"
        className="w-full h-20 pixel-art-crisp text-slate-800 dark:text-slate-200"
        aria-hidden="true"
      >
        <rect x="4" y="14" width="28" height="1" fill="#94A3B8" />
        <rect x="16" y="2" width="3" height="3" fill="currentColor" />
        <rect x="16" y="5" width="3" height="4" fill="currentColor" />
        <rect x="14" y="6" width="2" height="2" fill="#2563EB" />
        <rect x="19" y="6" width="3" height="1" fill="#2563EB" />
        {/* Standing leg */}
        <rect x="16" y="9" width="2" height="5" fill="currentColor" />
        {/* Raised knee */}
        <rect x="18" y="8" width="4" height="2" fill="#2563EB" />
        <rect x="21" y="10" width="2" height="2" fill="#2563EB" />
        {/* Up arrow */}
        <rect x="24" y="6" width="1" height="4" fill="#16A34A" />
        <rect x="23" y="7" width="3" height="1" fill="#16A34A" />
      </svg>
    );
  }
  if (type === 'lunges') {
    return (
      <svg
        viewBox="0 0 36 16"
        shapeRendering="crispEdges"
        className="w-full h-20 pixel-art-crisp text-slate-800 dark:text-slate-200"
        aria-hidden="true"
      >
        <rect x="3" y="14" width="30" height="1" fill="#94A3B8" />
        <rect x="16" y="2" width="3" height="3" fill="currentColor" />
        <rect x="16" y="5" width="3" height="4" fill="currentColor" />
        {/* Front bent leg */}
        <rect x="18" y="9" width="4" height="2" fill="#2563EB" />
        <rect x="21" y="11" width="2" height="3" fill="#2563EB" />
        {/* Back dropped leg */}
        <rect x="12" y="9" width="4" height="2" fill="currentColor" />
        <rect x="10" y="11" width="2" height="3" fill="currentColor" />
      </svg>
    );
  }
  if (type === 'plank_hold') {
    return (
      <svg
        viewBox="0 0 36 16"
        shapeRendering="crispEdges"
        className="w-full h-20 pixel-art-crisp text-slate-800 dark:text-slate-200"
        aria-hidden="true"
      >
        <rect x="2" y="14" width="32" height="1" fill="#94A3B8" />
        {/* Flat alignment guide */}
        <rect x="8" y="6" width="20" height="1" fill="#16A34A" />
        <rect x="7" y="8" width="3" height="3" fill="currentColor" />
        <rect x="10" y="9" width="14" height="2" fill="#2563EB" />
        <rect x="24" y="10" width="4" height="2" fill="currentColor" />
        <rect x="27" y="12" width="2" height="2" fill="currentColor" />
        {/* Forearm brace */}
        <rect x="9" y="11" width="2" height="3" fill="currentColor" />
        <rect x="11" y="13" width="3" height="1" fill="currentColor" />
      </svg>
    );
  }
  if (type === 'burpees') {
    return (
      <svg
        viewBox="0 0 36 16"
        shapeRendering="crispEdges"
        className="w-full h-20 pixel-art-crisp text-slate-800 dark:text-slate-200"
        aria-hidden="true"
      >
        <rect x="2" y="14" width="32" height="1" fill="#94A3B8" />
        {/* Low plank phase */}
        <rect x="5" y="9" width="3" height="2" fill="currentColor" />
        <rect x="8" y="10" width="8" height="2" fill="#2563EB" />
        <rect x="7" y="12" width="2" height="2" fill="currentColor" />
        <rect x="16" y="12" width="2" height="2" fill="currentColor" />
        {/* Up arrow */}
        <rect x="19" y="6" width="1" height="5" fill="#16A34A" />
        <rect x="18" y="7" width="3" height="1" fill="#16A34A" />
        {/* Jump tall phase */}
        <rect x="25" y="2" width="3" height="3" fill="currentColor" />
        <rect x="25" y="5" width="3" height="4" fill="currentColor" />
        <rect x="23" y="2" width="2" height="3" fill="#2563EB" />
        <rect x="28" y="2" width="2" height="3" fill="#2563EB" />
        <rect x="25" y="9" width="3" height="3" fill="currentColor" />
      </svg>
    );
  }
  if (type === 'mountain_climbers') {
    return (
      <svg
        viewBox="0 0 36 16"
        shapeRendering="crispEdges"
        className="w-full h-20 pixel-art-crisp text-slate-800 dark:text-slate-200"
        aria-hidden="true"
      >
        <rect x="2" y="14" width="32" height="1" fill="#94A3B8" />
        <rect x="7" y="6" width="3" height="3" fill="currentColor" />
        <rect x="10" y="8" width="10" height="2" fill="currentColor" />
        <rect x="9" y="10" width="2" height="4" fill="currentColor" />
        {/* Driven knee */}
        <rect x="14" y="10" width="4" height="2" fill="#2563EB" />
        <rect x="13" y="12" width="2" height="2" fill="#2563EB" />
        {/* Extended back leg */}
        <rect x="20" y="10" width="7" height="2" fill="currentColor" />
        <rect x="26" y="12" width="2" height="2" fill="currentColor" />
      </svg>
    );
  }
  if (type === 'situps') {
    return (
      <svg
        viewBox="0 0 36 16"
        shapeRendering="crispEdges"
        className="w-full h-20 pixel-art-crisp text-slate-800 dark:text-slate-200"
        aria-hidden="true"
      >
        <rect x="2" y="14" width="32" height="1" fill="#94A3B8" />
        <rect x="11" y="4" width="3" height="3" fill="currentColor" />
        <rect x="13" y="7" width="4" height="5" fill="#2563EB" />
        <rect x="15" y="6" width="4" height="2" fill="currentColor" />
        {/* Bent knees */}
        <rect x="17" y="11" width="5" height="2" fill="currentColor" />
        <rect x="21" y="9" width="3" height="2" fill="#2563EB" />
        <rect x="23" y="11" width="2" height="3" fill="currentColor" />
        <rect x="14" y="2" width="1" height="3" fill="#16A34A" />
        <rect x="15" y="3" width="2" height="1" fill="#16A34A" />
      </svg>
    );
  }
  if (type === 'wall_sit') {
    return (
      <svg
        viewBox="0 0 36 16"
        shapeRendering="crispEdges"
        className="w-full h-20 pixel-art-crisp text-slate-800 dark:text-slate-200"
        aria-hidden="true"
      >
        <rect x="4" y="14" width="28" height="1" fill="#94A3B8" />
        {/* Wall */}
        <rect x="9" y="2" width="2" height="12" fill="#64748B" />
        {/* Seated pose against wall */}
        <rect x="12" y="3" width="3" height="3" fill="currentColor" />
        <rect x="12" y="6" width="3" height="4" fill="#2563EB" />
        <rect x="15" y="9" width="6" height="2" fill="#2563EB" />
        <rect x="19" y="11" width="2" height="3" fill="currentColor" />
        <rect x="16" y="7" width="4" height="1" fill="#16A34A" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 36 16"
      shapeRendering="crispEdges"
      className="w-full h-20 pixel-art-crisp text-slate-800 dark:text-slate-200"
      aria-hidden="true"
    >
      <rect x="4" y="14" width="28" height="1" fill="#94A3B8" />
      <rect x="16" y="3" width="3" height="3" fill="currentColor" />
      <rect x="16" y="6" width="3" height="4" fill="currentColor" />
      <rect x="13" y="4" width="3" height="1" fill="#2563EB" />
      <rect x="11" y="2" width="2" height="2" fill="#2563EB" />
      <rect x="19" y="4" width="3" height="1" fill="#2563EB" />
      <rect x="22" y="2" width="2" height="2" fill="#2563EB" />
      <rect x="14" y="10" width="2" height="4" fill="currentColor" />
      <rect x="19" y="10" width="2" height="4" fill="currentColor" />
    </svg>
  );
}

export const ExerciseAlarmPanel: React.FC<ExerciseAlarmPanelProps> = ({
  alarmTime,
  onAlarmTimeChange,
  exerciseType,
  onExerciseTypeChange,
  targetUnit,
  onTargetUnitChange,
  targetReps,
  onTargetRepsChange,
  completedReps,
  onRepVerified,
  onResetExercise,
  alarmRinging,
  onTriggerAlarm,
  morningUnlocked,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previousStageRef = useRef<string>('ready');
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const limbStateRef = useRef<LimbTrackerState>({
    phase: 'ready',
    lastRepAt: 0,
    lastSecondTickAt: 0,
    activeHighKneeSide: null,
    peakFrames: 0,
    readyFrames: 0,
  });
  const lastRepTimestampRef = useRef<number>(0);
  const completedRepsRef = useRef<number>(completedReps);

  useEffect(() => {
    completedRepsRef.current = completedReps;
  }, [completedReps]);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [autoMonitor, setAutoMonitor] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState<ExerciseAnalysisResult | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [repFlash, setRepFlash] = useState(false);
  const [limbStatus, setLimbStatus] = useState<'idle' | 'loading' | 'active' | 'unavailable'>('idle');
  const [limbMetrics, setLimbMetrics] = useState<LimbMetrics>({
    detected: false,
    primaryMetricLabel: 'Waiting for camera',
    primaryAngleDeg: null,
    stage: 'no_pose',
    incrementAmount: 0,
    limbsTrackedCount: 0,
    formScore: 0,
    confidencePct: 0,
    phaseProgressPct: 0,
    coachingHint: 'Start your camera to activate live skeletal posture tracking.',
  });

  // Elapsed workout timer while alarm is active or camera is running until morningUnlocked
  useEffect(() => {
    if (morningUnlocked) return;
    if (!cameraActive && completedReps === 0) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [cameraActive, completedReps, morningUnlocked]);

  useEffect(() => {
    if (completedReps === 0 && !cameraActive) {
      setElapsedSeconds(0);
    }
  }, [cameraActive, completedReps]);

  const stopCamera = useCallback(() => {
    setAutoMonitor(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setApiError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'Camera API is unavailable in this browser context. Upload an exercise photo frame below to verify with AI.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      setAutoMonitor(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Camera permission denied.';
      setCameraError(`Unable to access camera (${msg}). You can upload a frame below for AI verification.`);
      setCameraActive(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const analyzeImageBase64 = useCallback(
    async (base64DataUrl: string, mimeType = 'image/jpeg') => {
      if (isAnalyzing || morningUnlocked) return;
      setIsAnalyzing(true);
      setApiError(null);
      try {
        const res = await fetch('/api/exercise/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            exerciseType,
            imageBase64: base64DataUrl,
            mimeType,
            completedReps: completedRepsRef.current,
            targetReps,
            previousStage: previousStageRef.current,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Exercise verification failed.');
        }
        const result = data as ExerciseAnalysisResult;
        previousStageRef.current = result.formStage;
        setLastAnalysis(result);

        // Only award AI-frame increment when skeletal limb tracker isn't actively driving counts
        const now = Date.now();
        if (
          limbStatus !== 'active' &&
          result.repIncrement > 0 &&
          now - lastRepTimestampRef.current > 420
        ) {
          lastRepTimestampRef.current = now;
          onRepVerified(result.repIncrement);
        }
      } catch (err) {
        setApiError(err instanceof Error ? err.message : 'Failed to reach AI exercise verifier.');
      } finally {
        setIsAnalyzing(false);
      }
    },
    [exerciseType, isAnalyzing, limbStatus, morningUnlocked, onRepVerified, targetReps]
  );

  const captureAndAnalyze = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !cameraActive || video.readyState < 2) return;
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.55);
    void analyzeImageBase64(dataUrl, 'image/jpeg');
  }, [analyzeImageBase64, cameraActive]);

  // Background Gemini Vision form coaching & secondary verification every 2.2s
  useEffect(() => {
    if (!autoMonitor || !cameraActive || morningUnlocked) return;
    captureAndAnalyze();
    const timer = window.setInterval(() => {
      captureAndAnalyze();
    }, 2200);
    return () => window.clearInterval(timer);
  }, [autoMonitor, cameraActive, captureAndAnalyze, morningUnlocked]);

  // Real-time 30fps MediaPipe Skeletal Limb Tracking + Joint-Angle / Hold-Time Counting
  useEffect(() => {
    if (!autoMonitor || !cameraActive || morningUnlocked) {
      setLimbStatus('idle');
      const overlay = overlayCanvasRef.current;
      if (overlay) {
        const ctx = overlay.getContext('2d');
        ctx?.clearRect(0, 0, overlay.width, overlay.height);
      }
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lastVideoTime = -1;
    let lastDetectTs = 0;
    limbStateRef.current = {
      phase: 'ready',
      lastRepAt: 0,
      lastSecondTickAt: 0,
      activeHighKneeSide: null,
      peakFrames: 0,
      readyFrames: 0,
    };

    setLimbStatus('loading');

    getPoseLandmarker()
      .then((landmarker) => {
        if (cancelled) return;
        setLimbStatus('active');

        const loop = () => {
          if (cancelled) return;
          const video = videoRef.current;
          const overlay = overlayCanvasRef.current;

          if (video && overlay && video.readyState >= 2 && video.videoWidth > 0) {
            if (
              overlay.width !== video.videoWidth ||
              overlay.height !== video.videoHeight
            ) {
              overlay.width = video.videoWidth;
              overlay.height = video.videoHeight;
            }

            if (video.currentTime !== lastVideoTime) {
              lastVideoTime = video.currentTime;
              try {
                const nowTs = Math.max(lastDetectTs + 1, Math.round(performance.now()));
                lastDetectTs = nowTs;
                const result = landmarker.detectForVideo(video, nowTs);
                const landmarks = result.landmarks?.[0];
                const ctx = overlay.getContext('2d');

                if (ctx) {
                  ctx.clearRect(0, 0, overlay.width, overlay.height);
                  const metrics = evaluateLimbExercise(
                    landmarks,
                    exerciseType,
                    targetUnit,
                    limbStateRef.current
                  );
                  setLimbMetrics(metrics);

                  const drawLandmarks = limbStateRef.current.smoothedLandmarks ?? landmarks;
                  if (drawLandmarks && drawLandmarks.length > 0) {
                    drawLimbOverlay(ctx, drawLandmarks, metrics.stage);
                  }

                  if (metrics.incrementAmount > 0) {
                    if (targetUnit === 'seconds') {
                      onRepVerified(metrics.incrementAmount);
                      setRepFlash(true);
                      window.setTimeout(() => setRepFlash(false), 280);
                    } else {
                      const now = Date.now();
                      if (now - lastRepTimestampRef.current >= 260) {
                        lastRepTimestampRef.current = now;
                        onRepVerified(metrics.incrementAmount);
                        setRepFlash(true);
                        window.setTimeout(() => setRepFlash(false), 320);
                      }
                    }
                  }
                }
              } catch {
                // Ignore transient video frame decode errors while stream stabilizes
              }
            }
          }

          rafId = window.requestAnimationFrame(loop);
        };

        rafId = window.requestAnimationFrame(loop);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('PoseLandmarker init failed:', err);
        setLimbStatus('unavailable');
      });

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [autoMonitor, cameraActive, exerciseType, morningUnlocked, onRepVerified, targetUnit]);

  const handleFrameUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void analyzeImageBase64(reader.result, file.type || 'image/jpeg');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const progressPct = Math.min(100, Math.round((completedReps / Math.max(1, targetReps)) * 100));
  const meta = EXERCISE_META[exerciseType];
  const unitLabel = targetUnit === 'seconds' ? 'sec' : 'reps';
  const activePresets = targetUnit === 'seconds' ? meta.secondPresets : meta.repPresets;

  return (
    <section aria-labelledby="alarm-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Alarm & Exercise Configuration */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-700">Morning Wake-Up Gate</p>
            <h2 id="alarm-heading" className="text-xl font-bold text-slate-900 mt-0.5">
              Mandatory Exercise Alarm
            </h2>
          </div>
          {alarmRinging && !morningUnlocked ? (
            <span className="text-xs font-semibold text-red-700 flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <Volume2 className="w-4 h-4" />
              <span>Alarm Ringing</span>
            </span>
          ) : morningUnlocked ? (
            <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5 whitespace-nowrap shrink-0">
              <CheckCircle2 className="w-4 h-4" />
              Verified
            </span>
          ) : null}
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          Your alarm remains locked until the AI camera tracks your limbs and verifies your wake-up goal, getting you out of bed and ready for the day.
        </p>

        {/* Alarm Time & Trigger */}
        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label htmlFor="wake-alarm-time" className="block text-xs font-medium text-slate-600 mb-1.5">
              Wake-Up Time
            </label>
            <input
              id="wake-alarm-time"
              type="time"
              value={alarmTime}
              onChange={(e) => onAlarmTimeChange(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="flex items-end">
            {!alarmRinging && !morningUnlocked ? (
              <button
                type="button"
                onClick={onTriggerAlarm}
                className="w-full h-11 px-4 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <BellRing className="w-4 h-4" />
                <span>Ring Alarm Now</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onResetExercise}
                className="w-full h-11 px-4 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Morning Gate</span>
              </button>
            )}
          </div>
        </div>

        {/* Mandatory Exercise Selector */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <span className="block text-xs font-medium text-slate-600">Select Mandatory Exercise</span>
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
            {EXERCISE_LIST.map((type) => {
              const active = exerciseType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    onExerciseTypeChange(type);
                    previousStageRef.current = 'ready';
                    if ((type === 'plank_hold' || type === 'wall_sit') && targetUnit !== 'seconds') {
                      onTargetUnitChange('seconds');
                      onTargetRepsChange(30);
                    }
                  }}
                  className={`min-h-[40px] px-2.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {EXERCISE_META[type].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Target Amount or Time */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="target-reps-range" className="text-xs font-medium text-slate-600">
              {targetUnit === 'seconds' ? 'Target Hold Duration' : 'Target Repetitions'}
            </label>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => {
                  onTargetUnitChange('reps');
                  if (targetUnit !== 'reps' && targetReps > 50) {
                    onTargetRepsChange(15);
                  }
                }}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  targetUnit === 'reps'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Amount (Reps)
              </button>
              <button
                type="button"
                onClick={() => {
                  onTargetUnitChange('seconds');
                  if (targetUnit !== 'seconds' && targetReps < 10) {
                    onTargetRepsChange(30);
                  }
                }}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  targetUnit === 'seconds'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Time (Seconds)
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">Goal</span>
            <span className="text-sm font-mono font-semibold tabular-nums text-slate-900">
              {targetReps} {unitLabel}
            </span>
          </div>

          <input
            id="target-reps-range"
            type="range"
            min={targetUnit === 'seconds' ? 10 : 3}
            max={targetUnit === 'seconds' ? 120 : 50}
            step={targetUnit === 'seconds' ? 5 : 1}
            value={targetReps}
            onChange={(e) => onTargetRepsChange(Number(e.target.value))}
            className="w-full accent-blue-600 cursor-pointer"
          />
          <div className="flex items-center gap-2">
            {activePresets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onTargetRepsChange(preset)}
                className={`flex-1 h-9 rounded-md text-xs font-mono font-medium border transition-colors ${
                  targetReps === preset
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                {preset}
                {targetUnit === 'seconds' ? 's' : ''}
              </button>
            ))}
          </div>
        </div>

        {/* Form Diagram */}
        <div className="pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-slate-600">Reference Form</span>
            <span className="text-xs text-slate-500">{meta.label}</span>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <ExerciseFormDiagram type={exerciseType} />
            <p className="text-xs text-slate-600 mt-1">{meta.cue}</p>
          </div>
        </div>
      </div>

      {/* Right Column: Live AI Camera Monitor */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">AI Camera Exercise Verification</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live skeletal limb tracking & AI counter for {meta.label.toLowerCase()}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            Elapsed {String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')}:
            {String(elapsedSeconds % 60).padStart(2, '0')}
          </span>
        </div>

        {/* Dedicated Live Exercise Counter */}
        <div className="py-4 border-y border-slate-100 flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90" aria-hidden="true">
                <circle cx="32" cy="32" r="27" fill="none" stroke="#E2E8F0" strokeWidth="5" />
                <circle
                  cx="32"
                  cy="32"
                  r="27"
                  fill="none"
                  stroke={morningUnlocked ? '#16A34A' : '#2563EB'}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 27}
                  strokeDashoffset={2 * Math.PI * 27 * (1 - progressPct / 100)}
                  className="transition-all duration-300"
                />
              </svg>
              <span className="absolute text-xs font-mono font-bold tabular-nums text-slate-900">
                {progressPct}%
              </span>
            </div>

            <div>
              <span className="text-xs font-medium text-slate-500 block">
                {meta.label} Counter
              </span>
              <div className="flex items-baseline gap-1.5">
                <span
                  aria-live="polite"
                  className={`text-4xl font-display font-extrabold tabular-nums leading-none transition-colors duration-200 ${
                    repFlash ? 'text-emerald-600' : 'text-slate-900'
                  }`}
                >
                  {completedReps}
                </span>
                <span className="text-lg font-mono font-medium tabular-nums text-slate-400">
                  / {targetReps} {unitLabel}
                </span>
              </div>
              <span className="text-xs text-slate-600 block mt-1 tabular-nums">
                {morningUnlocked
                  ? 'Target reached — alarm silenced'
                  : `${Math.max(0, targetReps - completedReps)} ${unitLabel} remaining`}
              </span>
            </div>
          </div>

          {/* AI-Only Verification Status & Reset */}
          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-xs font-semibold text-slate-800 flex items-center justify-end gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>AI Limb Tracking</span>
              </span>
              <span className="block text-[11px] text-slate-500 tabular-nums">
                {cameraActive
                  ? limbStatus === 'active'
                    ? `${limbMetrics.limbsTrackedCount}/12 joints · Form ${limbMetrics.formScore}/100 · Conf ${limbMetrics.confidencePct}%`
                    : limbStatus === 'loading'
                      ? 'Loading limb skeleton model...'
                      : 'AI frame verification active'
                  : 'Camera verification required'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setElapsedSeconds(0);
                limbStateRef.current = {
                  phase: 'ready',
                  lastRepAt: 0,
                  lastSecondTickAt: 0,
                  activeHighKneeSide: null,
                  peakFrames: 0,
                  readyFrames: 0,
                };
                onResetExercise();
              }}
              aria-label="Reset exercise counter"
              className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Visual Progress Blocks Strip */}
        <div className="space-y-1.5">
          <div className="flex gap-1" aria-hidden="true">
            {Array.from({ length: Math.min(targetReps, 25) }).map((_, idx) => {
              const stepThreshold = Math.ceil(((idx + 1) / Math.min(targetReps, 25)) * targetReps);
              const filled = completedReps >= stepThreshold;
              return (
                <div
                  key={idx}
                  className={`h-2 flex-1 rounded-sm transition-colors duration-200 ${
                    filled
                      ? morningUnlocked
                        ? 'bg-emerald-600'
                        : 'bg-blue-600'
                      : 'bg-slate-100 dark:bg-slate-800'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Video Viewport */}
        <div className="relative aspect-video w-full bg-slate-950 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-contain ${cameraActive ? 'block' : 'hidden'}`}
          />
          <canvas
            ref={overlayCanvasRef}
            className={`absolute inset-0 w-full h-full object-contain pointer-events-none ${
              cameraActive ? 'block' : 'hidden'
            }`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {!cameraActive && (
            <div className="text-center px-6 py-8 max-w-md space-y-4">
              <div className="w-12 h-12 rounded-lg bg-slate-900 border border-slate-700 mx-auto flex items-center justify-center text-slate-300">
                <Camera className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">
                  {morningUnlocked
                    ? 'Wake-Up Exercise Verified'
                    : 'Enable Camera to Verify Morning Exercise'}
                </p>
                <p className="text-xs text-slate-400">
                  {morningUnlocked
                    ? 'You completed your mandatory morning set and earned +40 Dawn Coins.'
                    : 'Your camera feed tracks your limb skeleton in real time and inspects posture with Gemini Vision.'}
                </p>
              </div>
              {!morningUnlocked && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="min-h-[44px] px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-500 transition-colors flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Start Camera</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-200 text-sm font-medium hover:bg-slate-800 transition-colors flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Frame</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {cameraActive && (
            <>
              <div className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-700 text-white font-mono text-xs tabular-nums">
                {limbStatus === 'active'
                  ? `${limbMetrics.primaryMetricLabel} · ${limbMetrics.stage === 'active_peak' ? 'Peak Active' : limbMetrics.stage === 'ready' ? 'Ready' : 'No Pose'} · Form ${limbMetrics.formScore}`
                  : limbStatus === 'loading'
                    ? 'Initializing limb skeleton...'
                    : 'AI frame mode'}
              </div>
              <div
                className={`absolute top-3 right-3 px-3 py-1.5 rounded-lg border font-mono text-sm font-bold tabular-nums transition-colors ${
                  repFlash
                    ? 'bg-emerald-600 border-emerald-400 text-white'
                    : 'bg-slate-950/80 border-slate-700 text-white'
                }`}
              >
                {completedReps} / {targetReps} {unitLabel}
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex flex-wrap items-center justify-between gap-3">
                <div className="text-white space-y-1 flex-1 min-w-[200px]">
                  <p className="text-xs font-medium text-slate-100">
                    {limbStatus === 'active'
                      ? limbMetrics.coachingHint
                      : isAnalyzing
                        ? 'Confirming posture with Gemini Vision...'
                        : 'Monitoring limbs'}
                  </p>
                  {limbStatus === 'active' && (
                    <div className="flex items-center gap-2 max-w-xs">
                      <span className="text-[10px] font-mono uppercase text-slate-300 whitespace-nowrap">
                        Depth {limbMetrics.phaseProgressPct}%
                      </span>
                      <div className="h-1.5 flex-1 bg-slate-800 border border-slate-600 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-100 ${
                            limbMetrics.stage === 'active_peak' ? 'bg-emerald-400' : 'bg-sky-400'
                          }`}
                          style={{ width: `${limbMetrics.phaseProgressPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {lastAnalysis && (
                    <p className="text-[11px] text-slate-300">
                      Gemini Vision: {lastAnalysis.formScore}/100 · {lastAnalysis.coachingCue}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={captureAndAnalyze}
                    disabled={isAnalyzing || morningUnlocked}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-500 disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                    <span>Verify Frame</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoMonitor((v) => !v)}
                    className="min-h-[40px] px-3 py-2 rounded-lg bg-slate-900/90 border border-slate-600 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap"
                  >
                    {autoMonitor ? 'Pause Auto' : 'Resume Auto'}
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="min-h-[40px] px-3 py-2 rounded-lg bg-red-600/90 text-white text-xs font-medium hover:bg-red-600 flex items-center gap-1 whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Stop</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFrameUpload}
          className="hidden"
        />

        {cameraError && (
          <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-3">
            <span>{cameraError}</span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-md bg-amber-900 text-white font-medium hover:bg-amber-800 whitespace-nowrap"
            >
              Upload Exercise Photo
            </button>
          </div>
        )}

        {apiError && (
          <div role="alert" className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-red-800 text-xs">
            {apiError}
          </div>
        )}

        {/* Live Biomechanical Form & AI Feedback */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 flex-1 min-w-[220px]">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="font-medium">Live Biomechanics &amp; AI Coach</span>
              {cameraActive && limbStatus === 'active' && (
                <span className="font-mono tabular-nums text-blue-700 font-semibold">
                  Form {limbMetrics.formScore}/100 · Joint Confidence {limbMetrics.confidencePct}%
                </span>
              )}
            </div>
            <p className="text-sm text-slate-800">
              {cameraActive && limbStatus === 'active'
                ? limbMetrics.coachingHint
                : lastAnalysis
                  ? lastAnalysis.coachingCue
                  : morningUnlocked
                    ? 'Morning wake-up requirement satisfied. Commute & Dawn Coin rewards are unlocked.'
                    : 'Start your camera or upload an exercise frame to begin AI verification.'}
            </p>
          </div>
          {!morningUnlocked && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isAnalyzing}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Verify via Photo</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
