
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Mic,
  MicOff,
  Plus,
  MessageSquare,
  Settings,
  Volume2,
  AudioLines,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

type VoiceStatus =
  | "idle"
  | "listening"
  | "thinking"
  | "error";

type SpeechRecognitionAlternative = {
  transcript: string;
};

type SpeechRecognitionResult = {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternative;
};

type SpeechRecognitionEvent = {
  resultIndex: number;
  results: SpeechRecognitionResult[];
};

type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    | ((event: SpeechRecognitionEvent) => void)
    | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

const initialMessages = [
  "Bugün neler yapabilirim?",
  "Yapay zekâ nasıl çalışır?",
  "Yeni fikirler üret",
];

export default function Home() {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [transcript, setTranscript] = useState("");
  const [isSupported, setIsSupported] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [messages, setMessages] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState("");

  const recognitionRef =
    useRef<SpeechRecognitionInstance | null>(null);

  const finalTranscriptRef = useRef("");

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "tr-TR";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let interim = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const result = event.results[i];
        const text = result[0].transcript;

        if (result.isFinal) {
          finalTranscriptRef.current += text + " ";
        } else {
          interim += text;
        }
      }

      setTranscript(
        finalTranscriptRef.current + interim
      );
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed") {
        setErrorMessage(
          "Mikrofon erişimine izin vermen gerekiyor."
        );
      } else if (event.error !== "no-speech") {
        setErrorMessage(
          "Ses algılanırken bir sorun oluştu."
        );
      }

      setStatus("error");
    };

    recognition.onend = () => {
      setStatus((current) =>
        current === "listening" ? "idle" : current
      );
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.abort();
      recognitionRef.current = null;
    };
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setStatus("idle");
  }, []);

  const startListening = useCallback(() => {
    if (!recognitionRef.current || !isSupported) {
      setErrorMessage(
        "Tarayıcın ses tanımayı desteklemiyor."
      );
      return;
    }

    try {
      finalTranscriptRef.current = "";
      setTranscript("");
      setErrorMessage("");
      setStatus("listening");

      recognitionRef.current.start();
    } catch {
      setStatus("error");
      setErrorMessage(
        "Mikrofon başlatılamadı. Tekrar deneyebilirsin."
      );
    }
  }, [isSupported]);

  const toggleListening = () => {
    if (status === "listening") {
      stopListening();
    } else {
      startListening();
    }
  };

  const newConversation = () => {
    stopListening();
    setTranscript("");
    setMessages([]);
    finalTranscriptRef.current = "";
    setErrorMessage("");
    setStatus("idle");
  };

  const submitTranscript = () => {
    const message = transcript.trim();

    if (!message) return;

    setMessages((previous) => [...previous, message]);
    setStatus("thinking");
    stopListening();

    // Sonraki aşamada gerçek AI API bağlantısı eklenecek.
    setStatus("idle");
    setTranscript("");
    finalTranscriptRef.current = "";
  };

  const statusText = {
    idle: "Seni dinlemeye hazırım",
    listening: "Seni dinliyorum...",
    thinking: "Düşünüyorum...",
    error: "Bir sorun oluştu",
  }[status];

  return (
    <main className="jasper-shell">

      {/* SIDEBAR */}

      <aside
        className={`sidebar ${
          sidebarOpen ? "sidebar-open" : "sidebar-closed"
        }`}
      >
        <div className="sidebar-top">

          <div className="brand">
            <div className="brand-symbol">
              <AudioLines size={20} />
            </div>

            <span>jasper</span>
          </div>

          <button
            className="icon-button sidebar-toggle"
            onClick={() => setSidebarOpen(false)}
            aria-label="Menüyü kapat"
          >
            <PanelLeftClose size={18} />
          </button>
        </div>

        <button
          className="new-chat-button"
          onClick={newConversation}
        >
          <Plus size={18} />
          <span>Yeni sohbet</span>
        </button>

        <nav className="sidebar-navigation">
          <div className="navigation-label">
            ÇALIŞMA ALANI
          </div>

          <button className="navigation-item active">
            <MessageSquare size={17} />
            <span>Sohbet</span>
          </button>

          <button className="navigation-item">
            <Settings size={17} />
            <span>Ayarlar</span>
          </button>
        </nav>

        <div className="recent-section">
          <div className="navigation-label">
            ÖRNEK SORULAR
          </div>

          {initialMessages.map((item) => (
            <button
              key={item}
              className="recent-item"
              onClick={() => setTranscript(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="profile-avatar">J</div>

          <div className="profile-info">
            <span className="profile-name">Jasper</span>
            <span className="profile-plan">
              Kişisel asistan
            </span>
          </div>

          <button
            className="icon-button"
            aria-label="Profil ayarları"
          >
            <Settings size={17} />
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <section className="conversation">

        {!sidebarOpen && (
          <button
            className="floating-sidebar-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Menüyü aç"
          >
            <PanelLeftOpen size={19} />
          </button>
        )}

        <header className="conversation-header">
          <div className="header-title">
            <span>Jasper AI</span>
            <span className="online-indicator" />
          </div>

          <div className="header-status">
            Sesli asistan
          </div>
        </header>

        <div className="voice-stage">

          {/* AVATAR */}

          <div
            className={`avatar-container avatar-${status}`}
            aria-label={`Jasper durumu: ${statusText}`}
          >
            <div className="avatar-glow" />

            <div className="avatar-face">
              <div className="avatar-eyes">
                <span />
                <span />
              </div>
            </div>
          </div>

          {/* STATUS */}

          <div className="voice-status">
            <h1>{statusText}</h1>

            <p>
              {status === "idle" &&
                "Konuşmaya başlamak için mikrofonu kullan."}

              {status === "listening" &&
                "Sesini algılıyorum."}

              {status === "thinking" &&
                "Söylediklerini değerlendiriyorum."}

              {status === "error" &&
                errorMessage}
            </p>
          </div>

          {/* TRANSCRIPT */}

          <div className="transcript-area">
            {transcript ? (
              <p className="transcript-text">
                {transcript}
              </p>
            ) : (
              <span className="transcript-placeholder">
                Konuşman burada görünecek...
              </span>
            )}
          </div>

          {/* CONTROLS */}

          <div className="voice-controls">

            <button
              className={`microphone-button ${
                status === "listening"
                  ? "microphone-active"
                  : ""
              }`}
              onClick={toggleListening}
              disabled={!isSupported || status === "thinking"}
              aria-label={
                status === "listening"
                  ? "Dinlemeyi durdur"
                  : "Konuşmaya başla"
              }
            >
              {status === "listening" ? (
                <MicOff size={25} />
              ) : (
                <Mic size={25} />
              )}
            </button>

            <span className="microphone-label">
              {status === "listening"
                ? "Dinlemeyi durdur"
                : "Konuşmak için dokun"}
            </span>

            {transcript.trim() && (
              <button
                className="send-transcript-button"
                onClick={submitTranscript}
                disabled={status === "thinking"}
              >
                Gönder
              </button>
            )}

          </div>

          {!isSupported && (
            <div className="browser-warning">
              <MicOff size={16} />
              Tarayıcın ses tanıma özelliğini desteklemiyor.
            </div>
          )}

          {errorMessage && isSupported && (
            <div className="browser-warning">
              {errorMessage}
            </div>
          )}

          {messages.length > 0 && (
            <div className="conversation-messages">
              {messages.map((message, index) => (
                <div
                  key={`${index}-${message}`}
                  className="user-message"
                >
                  {message}
                </div>
              ))}
            </div>
          )}

        </div>

        <footer className="conversation-footer">
          <Volume2 size={15} />
          <span>
            Jasper ile doğal bir şekilde konuş.
          </span>
        </footer>

      </section>
    </main>
  );
}
