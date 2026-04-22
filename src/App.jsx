import React, { useEffect, useMemo, useRef, useState } from "react";

const languageLabels = {
  en: "English",
  es: "Spanish",
  fr: "French",
  zh: "Chinese",
};

const starterText = "Paste your text here...";

function detectLanguage(text) {
  const sample = text.trim();
  if (!sample) return null;

  if (/[\u4e00-\u9fff]/.test(sample)) {
    return "zh";
  }

  const lower = sample.toLowerCase();

  const scores = {
    en: 0,
    es: 0,
    fr: 0,
  };

  const spanishPatterns = [
    /\b(el|la|los|las|un|una|unos|unas|de|del|que|y|en|por|para|con|como|pero|hola|gracias)\b/g,
    /[áéíóúñ¿¡]/g,
  ];

  const frenchPatterns = [
    /\b(le|la|les|un|une|des|de|du|et|en|pour|avec|comme|mais|bonjour|merci|est|dans)\b/g,
    /[àâçéèêëîïôùûüÿœæ]/g,
  ];

  const englishPatterns = [
    /\b(the|and|is|are|you|hello|thanks|with|for|this|that|have|has|in|on)\b/g,
  ];

  spanishPatterns.forEach((pattern) => {
    const matches = lower.match(pattern);
    if (matches) scores.es += matches.length;
  });

  frenchPatterns.forEach((pattern) => {
    const matches = lower.match(pattern);
    if (matches) scores.fr += matches.length;
  });

  englishPatterns.forEach((pattern) => {
    const matches = lower.match(pattern);
    if (matches) scores.en += matches.length;
  });

  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return best && best[1] > 0 ? best[0] : "en";
}

function getBestVoices(voices, language) {
  return voices
    .filter((v) => v.lang.toLowerCase().startsWith(language))
    .sort((a, b) => {
      const score = (v) => {
        const name = v.name.toLowerCase();
        let s = 0;
        if (/natural|neural|premium/.test(name)) s += 50;
        if (/google|microsoft/.test(name)) s += 30;
        if (v.default) s += 20;
        return s;
      };
      return score(b) - score(a);
    })
    .slice(0, 4);
}

export default function App() {
  const [text, setText] = useState(starterText);
  const [isCleared, setIsCleared] = useState(false);
  const [rate, setRate] = useState(1);
  const [language, setLanguage] = useState("en");
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [status, setStatus] = useState("idle");

  const utteranceRef = useRef(null);

  useEffect(() => {
    const loadVoices = () => {
      const v = window.speechSynthesis.getVoices();
      setVoices(v);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  useEffect(() => {
    if (!text.trim() || text === starterText) return;

    const detected = detectLanguage(text);
    if (detected && detected !== language) {
      setLanguage(detected);
    }
  }, [text, language]);

  const filteredVoices = useMemo(() => {
    return getBestVoices(voices, language);
  }, [voices, language]);

  useEffect(() => {
    if (filteredVoices.length > 0) {
      setSelectedVoice(filteredVoices[0]);
    }
  }, [filteredVoices]);

  const speak = () => {
    if (!text.trim() || text === starterText) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.lang = language;

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.onstart = () => setStatus("playing");
    utterance.onend = () => setStatus("idle");

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const stop = () => {
    window.speechSynthesis.cancel();
    setStatus("idle");
  };

  return (
    <div
      style={{
        padding: 24,
        fontFamily: "Arial, sans-serif",
        maxWidth: 820,
        margin: "40px auto",
        background: "#ffffff",
        borderRadius: 16,
        boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
      }}
    >
      <div>
        <div style={{ fontSize: 14, color: "#888", fontWeight: "bold" }}>
          Forest Ridge Innovation Lab
        </div>
        <h1>Natural Reader</h1>
      </div>

      <textarea
        value={text}
        onFocus={() => {
          if (!isCleared && text === starterText) {
            setText("");
            setIsCleared(true);
          }
        }}
        onChange={(e) => setText(e.target.value)}
        rows={10}
        style={{
          width: "100%",
          marginBottom: 20,
          padding: 12,
          fontSize: 16,
        }}
      />

      <div style={{ marginBottom: 15 }}>
        <label>Language: </label>
        <select value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="en">English</option>
          <option value="es">Spanish</option>
          <option value="fr">French</option>
          <option value="zh">Chinese</option>
        </select>
        <span style={{ marginLeft: 10, color: "#666", fontSize: 14 }}>
          Detected: {languageLabels[language]}
        </span>
      </div>

      <div style={{ marginBottom: 15 }}>
        <label>Voice: </label>
        <select
          value={selectedVoice?.name || ""}
          onChange={(e) => {
            const v = filteredVoices.find((voice) => voice.name === e.target.value);
            setSelectedVoice(v || null);
          }}
        >
          {filteredVoices.map((v, i) => (
            <option key={i} value={v.name}>
              {i === 0 ? `Recommended - ${v.name}` : v.name}
            </option>
          ))}
        </select>
      </div>

      <div style={{ marginBottom: 15 }}>
        <label>Speed: {rate.toFixed(1)}x</label>
        <input
          type="range"
          min="0.5"
          max="1.5"
          step="0.1"
          value={rate}
          onChange={(e) => setRate(parseFloat(e.target.value))}
        />
      </div>

      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={speak}>▶ Play</button>
        <button onClick={stop}>■ Stop</button>
      </div>

      <p style={{ marginTop: 10 }}>
        {status === "playing" ? `Playing in ${languageLabels[language]}...` : "Ready"}
      </p>
    </div>
  );
}
