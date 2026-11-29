import {
  ArrowRight,
  Microphone,
  Stop,
  WarningCircle,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { usePatientApi } from "../hooks/usePatientApi.js";
import FeatureServiceStatus, { useFeatureAvailability } from "./FeatureServiceStatus.jsx";

const MAX_AUDIO_BYTES = 15 * 1024 * 1024;
const recordingFormats = [
  { recorderType: "audio/webm;codecs=opus", uploadType: "audio/webm" },
  { recorderType: "audio/webm", uploadType: "audio/webm" },
  { recorderType: "audio/mp4;codecs=mp4a.40.2", uploadType: "audio/mp4" },
  { recorderType: "audio/mp4", uploadType: "audio/mp4" },
  { recorderType: "audio/ogg;codecs=opus", uploadType: "audio/ogg" },
  { recorderType: "audio/ogg", uploadType: "audio/ogg" },
];
const languages = [
  { value: "bn", label: "বাংলা (Bengali)" },
  { value: "hi", label: "हिन्दी (Hindi)" },
  { value: "en", label: "English" },
];

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function recordingErrorMessage(error) {
  if (error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError") {
    return "Microphone access was denied. Allow microphone access in your browser settings and try again.";
  }
  if (error?.name === "NotFoundError") {
    return "No microphone was found. Connect a microphone and try again.";
  }
  if (error?.name === "NotReadableError") {
    return "Your microphone is busy or unavailable. Close other apps using it and try again.";
  }
  return error?.message || "Audio recording could not be started.";
}

export default function VoiceTranslator({ preferredLanguage }) {
  const request = usePatientApi();
  const translationAvailability = useFeatureAvailability(["groq", "deepl"]);
  const [language, setLanguage] = useState(
    languages.some(({ value }) => value === preferredLanguage) ? preferredLanguage : "bn",
  );
  const [audioBlob, setAudioBlob] = useState(null);
  const [duration, setDuration] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [transcript, setTranscript] = useState(null);
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const uploadTypeRef = useRef("");
  const mountedRef = useRef(true);
  const submittingRef = useRef(false);
  const recordingStartRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (recorderRef.current?.state === "recording") {
        recorderRef.current.onstop = null;
        recorderRef.current.onerror = null;
        recorderRef.current.stop();
      }
    };
  }, []);

  async function startRecording() {
    if (recordingStartRef.current || isRecording || isSubmitting || submittingRef.current) {
      return;
    }

    recordingStartRef.current = true;
    setError("");
    setTranscript(null);
    setAudioBlob(null);
    setDuration(0);

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Audio recording is not supported in this browser. Try a current browser on HTTPS or localhost.");
      recordingStartRef.current = false;
      return;
    }

    setIsPreparing(true);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        recordingStartRef.current = false;
        return;
      }
      streamRef.current = stream;
      const format = typeof MediaRecorder.isTypeSupported === "function"
        ? recordingFormats.find(({ recorderType }) => MediaRecorder.isTypeSupported(recorderType))
        : undefined;
      const recorder = format
        ? new MediaRecorder(stream, { mimeType: format.recorderType })
        : new MediaRecorder(stream);
      const uploadType = format?.uploadType || recorder.mimeType.split(";")[0].toLowerCase();
      if (!["audio/webm", "audio/mp4", "audio/ogg"].includes(uploadType)) {
        throw new Error("This browser cannot record an audio format accepted by BhasaCare.");
      }

      uploadTypeRef.current = uploadType;
      chunksRef.current = [];
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };
      recorder.onerror = () => {
        window.clearInterval(timerRef.current);
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (mountedRef.current) {
          setIsRecording(false);
          setIsPreparing(false);
          setError("Audio recording stopped unexpectedly. Please record again.");
        }
      };
      recorder.onstop = () => {
        window.clearInterval(timerRef.current);
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (!mountedRef.current) {
          return;
        }
        setIsRecording(false);
        const recording = new Blob(chunksRef.current, { type: uploadTypeRef.current });
        if (recording.size === 0) {
          setError("No audio was captured. Please record again.");
          return;
        }
        setAudioBlob(recording);
      };

      recorder.start(1000);
      setIsRecording(true);
      setIsPreparing(false);
      recordingStartRef.current = false;
      timerRef.current = window.setInterval(() => {
        setDuration((current) => current + 1);
      }, 1000);
    } catch (recordingError) {
      stream?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      recordingStartRef.current = false;
      if (mountedRef.current) {
        setIsRecording(false);
        setIsPreparing(false);
        setError(recordingErrorMessage(recordingError));
      }
    }
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") {
      window.clearInterval(timerRef.current);
      recorder.stop();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!audioBlob || submittingRef.current) {
      return;
    }
    setError("");
    if (translationAvailability.unavailable) {
      setError("Translation is unavailable because one or more required API keys are not configured.");
      return;
    }

    if (audioBlob.size > MAX_AUDIO_BYTES) {
      setError("This recording is larger than 15 MB. Record a shorter clip and try again.");
      return;
    }

    const extension = audioBlob.type === "audio/mp4"
      ? "mp4"
      : audioBlob.type === "audio/ogg" ? "ogg" : "webm";
    const formData = new FormData();
    formData.append("audio", new File([audioBlob], `patient-voice.${extension}`, {
      type: audioBlob.type,
    }));
    formData.append("originalLanguage", language);

    setIsSubmitting(true);
    submittingRef.current = true;
    try {
      const response = await request("/api/v1/patient/getTranscript", {
        method: "POST",
        body: formData,
      });
      const result = response?.data;
      if (!result?.originalTranscript || !result?.englishTranscript) {
        throw new Error("The server did not return both transcripts.");
      }
      setTranscript(result);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setIsSubmitting(false);
      submittingRef.current = false;
    }
  }

  return (
    <section className="voice-translation-section" aria-labelledby="voice-translation-title">
      <div className="voice-translation-heading">
        <p className="eyebrow">For patients</p>
        <h2 id="voice-translation-title">Speak in your language. Get an English translation.</h2>
        <p>Record a short message and we’ll transcribe and translate it. No care material is created.</p>
      </div>
      <form className="recording-form" onSubmit={handleSubmit}>
        <FeatureServiceStatus
          requiredServices={["groq", "deepl"]}
          className="feature-status-form"
        />
        <div className="form-field voice-language-field">
          <label htmlFor="voice-language">Language you’ll speak</label>
          <select
            id="voice-language"
            onChange={(event) => setLanguage(event.target.value)}
            value={language}
          >
            {languages.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
        <div className={`recorder-panel${isRecording ? " recorder-panel-active" : ""}`}>
          <span className="recorder-icon" aria-hidden="true">
            {isRecording ? <span className="recording-dot" /> : <Microphone size={25} />}
          </span>
          <div className="recorder-copy">
            <strong>
              {isRecording
                ? "Recording in progress"
                : isPreparing
                  ? "Waiting for microphone…"
                  : audioBlob ? "Recording ready" : "Record your voice"}
            </strong>
            <span>
              {isRecording
                ? "Speak clearly and take your time."
                : isPreparing
                  ? "Allow microphone access to start recording."
                  : "Use a quiet place for a clear translation."}
            </span>
          </div>
          <span className="recording-duration" aria-live="polite">{formatDuration(duration)}</span>
          {isRecording ? (
            <button className="button button-stop" onClick={stopRecording} type="button">
              <Stop size={18} weight="fill" />
              Stop
            </button>
          ) : (
            <button
              className="button button-primary"
              disabled={isSubmitting || isPreparing}
              onClick={startRecording}
              type="button"
            >
              <Microphone size={18} />
              {transcript ? "Record another audio" : audioBlob ? "Record again" : "Start recording"}
            </button>
          )}
        </div>

        {error && (
          <div className="form-alert form-alert-error" role="alert">
            <WarningCircle size={19} />
            {error}
          </div>
        )}

        {isSubmitting && (
          <div className="processing-notice" role="status" aria-live="polite">
            <span className="spinner" />
            <div>
              <strong>Translating your recording</strong>
              <p>Your audio is being transcribed and translated to English.</p>
            </div>
          </div>
        )}

        {audioBlob && !isRecording && (
          <div className="voice-translation-submit">
            <span>Recording length: {formatDuration(duration)}</span>
            <button className="button button-primary" disabled={isSubmitting || translationAvailability.unavailable} type="submit">
              {translationAvailability.unavailable ? "Translation — Unavailable" : isSubmitting ? "Translating…" : "Translate to English"}
              {!isSubmitting && <ArrowRight size={18} />}
            </button>
          </div>
        )}

        {transcript && (
          <div className="voice-translation-results" aria-live="polite">
            <article>
              <h3>Your transcription{transcript.detectedLanguage ? ` · ${transcript.detectedLanguage}` : ""}</h3>
              <p>{transcript.originalTranscript}</p>
            </article>
            <article>
              <h3>English translation</h3>
              <p>{transcript.englishTranscript}</p>
            </article>
          </div>
        )}
      </form>
    </section>
  );
}
