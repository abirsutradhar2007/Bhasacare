import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Microphone,
  Stop,
  WarningCircle,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth.js";
import { usePatientApi } from "../hooks/usePatientApi.js";
import FeatureServiceStatus, { useFeatureAvailability } from "../components/FeatureServiceStatus.jsx";

const MAX_AUDIO_BYTES = 15 * 1024 * 1024;
const DOCTOR_PUBLIC_ID_PATTERN = /^BHC-D-\d{5}$/;
const allowedAudioTypes = new Set([
  "audio/mpeg",
  "audio/wav",
  "audio/mp4",
  "audio/webm",
  "audio/ogg",
  "audio/x-m4a",
  "audio/mp3",
]);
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

function fileExtension(mimeType) {
  const extensions = {
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/mp4": "mp4",
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/x-m4a": "m4a",
    "audio/mp3": "mp3",
  };
  return extensions[mimeType] || "webm";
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

export default function NewMaterialPage() {
  const { profile } = useAuth();
  const request = usePatientApi();
  const materialAvailability = useFeatureAvailability(["groq", "deepl", "gemini"]);
  const navigate = useNavigate();
  const [preferredLanguage, setPreferredLanguage] = useState(
    profile?.preferredLanguage || "bn",
  );
  const [doctorId, setDoctorId] = useState("");
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [duration, setDuration] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const audioUrlRef = useRef("");
  const uploadTypeRef = useRef("");
  const submittingRef = useRef(false);
  const recordingStartRef = useRef(false);
  const mountedRef = useRef(true);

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
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  function clearPreview() {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = "";
    }
    setAudioUrl("");
    setAudioBlob(null);
  }

  async function startRecording() {
    if (recordingStartRef.current || isRecording || isSubmitting || submittingRef.current) {
      return;
    }
    recordingStartRef.current = true;
    setError("");

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Audio recording is not supported in this browser. Try a current browser on HTTPS or localhost.");
      recordingStartRef.current = false;
      return;
    }

    clearPreview();
    setDuration(0);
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

      if (!allowedAudioTypes.has(uploadType)) {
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
        setError("Audio recording stopped unexpectedly. Please record again.");
        window.clearInterval(timerRef.current);
        setIsRecording(false);
        setIsPreparing(false);
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      };
      recorder.onstop = () => {
        window.clearInterval(timerRef.current);
        setIsRecording(false);
        setIsPreparing(false);
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;

        const recording = new Blob(chunksRef.current, { type: uploadTypeRef.current });
        if (recording.size === 0) {
          setError("No audio was captured. Please record again.");
          return;
        }
        setAudioBlob(recording);
        const previewUrl = URL.createObjectURL(recording);
        audioUrlRef.current = previewUrl;
        setAudioUrl(previewUrl);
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
      if (!mountedRef.current) {
        return;
      }
      setIsRecording(false);
      setIsPreparing(false);
      setError(recordingErrorMessage(recordingError));
    }
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (recorder?.state !== "recording") {
      return;
    }
    setIsPreparing(true);
    window.clearInterval(timerRef.current);
    recorder.stop();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }
    setError("");
    if (materialAvailability.unavailable) {
      setError("This feature is unavailable because one or more required API keys are not configured.");
      return;
    }

    const doctorPublicId = doctorId.trim().toUpperCase();
    if (!DOCTOR_PUBLIC_ID_PATTERN.test(doctorPublicId)) {
      setError("Enter a Doctor Public ID in the format BHC-D-12345.");
      return;
    }
    if (!audioBlob) {
      setError("Record and preview your audio before submitting.");
      return;
    }
    if (audioBlob.size > MAX_AUDIO_BYTES) {
      setError("This recording is larger than 15 MB. Record a shorter clip and try again.");
      return;
    }

    const mimeType = audioBlob.type.split(";")[0].toLowerCase();
    if (!allowedAudioTypes.has(mimeType)) {
      setError("This recording format is not supported. Please record again in a supported browser.");
      return;
    }

    const extension = fileExtension(mimeType);
    const audioFile = new File(
      [audioBlob],
      `patient-recording.${extension}`,
      { type: mimeType },
    );
    const formData = new FormData();
    formData.append("audio", audioFile);
    formData.append("doctorId", doctorPublicId);
    formData.append("originalLanguage", preferredLanguage);

    setIsSubmitting(true);
    submittingRef.current = true;
    try {
      const response = await request("/api/v1/patient/materials/generate", {
        method: "POST",
        body: formData,
      });
      const materialId = response?.data?.materialId;
      if (!materialId) {
        throw new Error("The server did not return the generated material ID.");
      }
      navigate(`/patient/materials/${encodeURIComponent(materialId)}`, {
        replace: true,
        state: { notice: "Your material was generated successfully." },
      });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setIsSubmitting(false);
      submittingRef.current = false;
    }
  }

  const hasSavedLanguage = languages.some(({ value }) => value === preferredLanguage);

  return (
    <section className="new-material-page">
      <Link className="text-link detail-back-link" to="/patient">
        <ArrowLeft size={17} />
        Dashboard
      </Link>
      <div className="page-heading">
        <p className="eyebrow">Create a care material</p>
        <h1>Tell us what’s going on.</h1>
        <p>Record a short description of your health concern. You can listen before sending it to your doctor.</p>
      </div>

      <form className="recording-form" onSubmit={handleSubmit}>
        <FeatureServiceStatus
          requiredServices={["groq", "deepl", "gemini"]}
          className="feature-status-form"
        />
        <div className="recording-fields">
          <div className="form-field">
            <label htmlFor="recording-language">Language you’ll speak</label>
            <select
              id="recording-language"
              onChange={(event) => {
                setPreferredLanguage(event.target.value);
                setError("");
              }}
              required
              value={preferredLanguage}
            >
              {!hasSavedLanguage && preferredLanguage && (
                <option value={preferredLanguage}>{preferredLanguage.toUpperCase()}</option>
              )}
              {languages.map((language) => (
                <option key={language.value} value={language.value}>{language.label}</option>
              ))}
            </select>
            <span className="field-hint">Choose the language used in your recording.</span>
          </div>
          <div className="form-field">
            <label htmlFor="doctor-id">Doctor Public ID</label>
            <input
              autoComplete="off"
              id="doctor-id"
              onChange={(event) => {
                setDoctorId(event.target.value.toUpperCase());
                setError("");
              }}
              maxLength={11}
              pattern="BHC-D-[0-9]{5}"
              placeholder="BHC-D-12345"
              required
              value={doctorId}
            />
            <span className="field-hint">
              Enter the public ID shared by your doctor. Firebase UIDs are not accepted.
            </span>
          </div>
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
                  ? recordingStartRef.current ? "Waiting for microphone…" : "Finishing your recording…"
                  : audioBlob
                    ? "Recording ready to review"
                    : "Record your health concern"}
            </strong>
            <span>
              {isRecording
                ? "Speak clearly and take your time."
                : audioBlob
                  ? "Listen to your recording below before submitting."
                  : "Use a quiet place. You can record again if needed."}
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
              {audioBlob ? "Record again" : "Start recording"}
            </button>
          )}
        </div>

        {audioUrl && (
          <div className="audio-preview">
            <div className="audio-preview-heading">
              <span><CheckCircle size={18} /> Preview recording</span>
              <span>{(audioBlob.size / (1024 * 1024)).toFixed(2)} MB</span>
            </div>
            <audio controls src={audioUrl}>
              Your browser cannot play this audio recording.
            </audio>
            <p>Recording length: {formatDuration(duration)}. You can record again before sending.</p>
          </div>
        )}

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
              <strong>Preparing your material</strong>
              <p>Your audio is being uploaded, transcribed, translated, and summarized. This may take a little while.</p>
            </div>
          </div>
        )}

        <div className="recording-submit-row">
          <span>Your audio is limited to 15 MB. A clear, short recording is best.</span>
          <button
            className="button button-primary"
            disabled={isSubmitting || isRecording || isPreparing || materialAvailability.unavailable}
            type="submit"
          >
            {materialAvailability.unavailable ? "Generate Material — Unavailable" : isSubmitting ? "Processing…" : "Send to my doctor"}
            {!isSubmitting && <ArrowRight size={18} />}
          </button>
        </div>
      </form>
    </section>
  );
}
