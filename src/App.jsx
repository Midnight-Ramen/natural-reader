import React, { useEffect, useMemo, useState } from "react";

const languageLabels = {
  en: "English",
  es: "Spanish",
  fr: "French",
  zh: "Chinese",
};

const preferredPatterns = {
  en: [
    /aria/i,
    /jenny/i,
    /guy/i,
    /samantha/i,
    /daniel/i,
    /ava/i,
    /serena/i,
    /google.*english/i,
    /natural/i,
  ],
  es: [
    /elvira/i,
    /dalia/i,
    /helena/i,
    /laura/i,
    /monica/i,
    /paulina/i,
    /google.*espanol/i,
    /google.*español/i,
    /natural/i,
  ],
  fr: [
    /denise/i,
    /hortense/i,
    /amelie/i,
    /amelie/i,
    /thomas/i,
    /audrey/i,
    /google.*francais/i,
    /google.*français/i,
    /natural/i,
  ],
  zh: [
    /xiaoxiao/i,
    /xiaoyi/i,
    /yunxi/i,
    /tingting/i,
    /mei[- ]?jia/i,
    /sin-?ji/i,
    /google.*mandarin/i,
    /google.*中文/i,
    /natural/i,
  ],
};

function getVoiceScore(voice, language) {
  const name = `${voice.name} ${voice.voiceURI || ""}`.toLowerCase();
  let score = 0;

  const patterns = preferredPatterns[language] || [];
  patterns.forEach((pattern, index) => {
    if (pattern.test(name)) score += 100 - index * 5;
  });

  if (/natural|neural|premium|enhanced/.test(name)) score += 40;
  if (/google/.test(name)) score += 25;
  if (/microsoft/.test(name)) score += 25;
  if (/apple|samantha/.test(name)) score += 20;
  if (voice.default) score += 10;

  return score;
}

export default function App() {
  const [text, setText] = useState("Paste your text here...");
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState("");
  const [rate, setRate] = useState(1);
  const [language, setLanguage] = useState("en");

  useEffect(() => {
    const loadVoices = () => {
      const v = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
      setVoices(v);
    };

    loadVoices();
    if (window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const filteredVoices = useMemo(() => {
    return voices
      .filter((v) => v.lang && v.lang.toLowerCase().startsWith(language))
      .sort((a, b) => getVoiceScore(b, language) - getVoiceScore(a, language));
  }, [voices, language]);

  useEffect(() => {
    if (filteredVoices.length > 0) {
      setSelectedVoice(filteredVoices[0].name);
    } else {
      setSelectedVoice("");
    }
  }, [language, filteredVoices]);

  const speak = () => {
    if (!text.trim()) return;

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = voices.find((v) => v.name === selectedVoice);

    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = language;
    }

    utterance.rate = rate;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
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
      <h1 style={{ marginTop: 0 }}>Natural Reader</h1>
      <p style={{ color: "#555", marginTop: -6 }}>
        Simple text-to-speech with the most natural available voice picked first.
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={10}
        style={{
          width: "100%",
          marginBottom: 20,
          padding: 12,
          fontSize: 16,
          borderRadius: 10,
          border: "1px solid #ccc",
          boxSizing: "border-box",
        }}
      />

      <div style={{ display: "grid", gap: 14, marginBottom: 20 }}>
        <div>
          <label style={{ display: "block", marginBottom: 6, fontWeight: "bold" }}>Language</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            style={{ width: "100%", padding: 10, borderRadius: 10 }}
          >
            <option value="en">English</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="zh">Chinese</option>
          </select>
        </div>

        <div>
          <label style={{ display: "block", marginBottom: 6, fontWeight: "bold" }}>
            Voice
          </label>
          <select
            value={selectedVoice}
            onChange={(e) => setSelectedVoice(e.target.value)}
            style={{ width: "100%", padding: 10, borderRadius: 10 }}
          >
            {filteredVoices.length === 0 ? (
              <option value="">No voices found for {languageLabels[language]}</option>
            ) : (
              filteredVoices.map((v, i) => (
                <option key={i} value={v.name}>
                  {i === 0 ? `Recommended - ${v.name}` : v.name}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label style={{ display: "block", marginBottom: 6, fontWeight: "bold" }}>
            Speed: {rate.toFixed(1)}x
          </label>
          <input
            type="range"
            min="0.5"
            max="2"
            step="0.1"
            value={rate}
            onChange={(e) => setRate(parseFloat(e.target.value))}
            style={{ width: "100%" }}
          />
        </div>
      </div>

      <button
        onClick={speak}
        style={{
          padding: "12px 22px",
          borderRadius: 10,
          border: "none",
          background: "#111",
          color: "white",
          fontSize: 16,
          cursor: "pointer",
        }}
      >
        ▶ Play
      </button>
    </div>
  );
}
