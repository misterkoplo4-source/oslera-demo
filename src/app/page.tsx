'use client';

import React, { useState, useEffect } from 'react';
import { fsrs, generatorParameters, Rating, Grade, createEmptyCard, Card } from 'ts-fsrs';
import {
  Flame,
  Bookmark,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Upload,
  Crown,
  Sparkles,
  ChevronRight,
  BarChart3,
  Clock,
  Stethoscope,
  X,
} from 'lucide-react';

interface MedicalFlashcard {
  id: string;
  category: string;
  question: string;
  clinicalNote: string;
  answer: string;
  explanation: string;
  bookmarked: boolean;
  fsrs: Card;
}

const INITIAL_CARDS: MedicalFlashcard[] = [
  {
    id: 'med-001',
    category: 'Kardiologi',
    question:
      'Pria 58 tahun datang dengan nyeri dada substernal menjalar ke lengan kiri sejak 45 menit lalu, disertai keringat dingin. EKG menunjukkan ST elevasi di sadapan V1–V4. Apa diagnosis dan arteri koroner yang paling mungkin mengalami oklusi?',
    clinicalNote: 'UKMPPD High-Yield • Kegawatdaruratan Kardiovaskular',
    answer: 'STEMI Anterior Ekstensif — Oklusi Left Anterior Descending (LAD)',
    explanation:
      'Sadapan V1–V4 merepresentasikan dinding anterior ventrikel kiri yang diperdarahi oleh cabang LAD dari arteri koroner kiri (LCA). Tata laksana awal meliputi terapi suportif awal serta reperfusi segera sesuai indikasi.',
    bookmarked: false,
    fsrs: createEmptyCard(new Date()),
  },
  {
    id: 'med-002',
    category: 'Respirologi',
    question:
      'Wanita 24 tahun datang dengan sesak napas berbunyi mengi (wheezing) yang memburuk pada malam hari. Spirometri menunjukkan peningkatan FEV1 ≥12% dan ≥200 mL setelah pemberian bronkodilator. Apa terapi pengontrol (controller) lini pertama?',
    clinicalNote: 'Pulmonologi • Farmakologi Klinis',
    answer: 'Inhaled Corticosteroid (ICS) dosis rendah (contoh: Budesonide)',
    explanation:
      'Reversibilitas obstruksi saluran napas (≥12% dan ≥200 mL pasca-bronkodilator) mengonfirmasi Asma Bronkial. Sesuai pedoman GINA, ICS merupakan fondasi utama terapi pengontrol.',
    bookmarked: true,
    fsrs: createEmptyCard(new Date()),
  },
  {
    id: 'med-003',
    category: 'Infeksi & Tropis',
    question:
      'Anak laki-laki 8 tahun demam tinggi mendadak 4 hari, nyeri retro-orbital, petekie positif pada uji tourniquet. Lab: Hb 15,8 g/dL, Ht 48% (baseline 38%), Trombosit 42.000/µL. Apa fase klinis pasien saat ini?',
    clinicalNote: 'Ilmu Kesehatan Anak • Infeksi Dengue',
    answer: 'Fase Kritis Demam Berdarah Dengue (DBD / DHF)',
    explanation:
      'Kenaikan hematokrit ≥20% dari baseline menandakan kebocoran plasma yang khas pada fase kritis DBD. Fokus tata laksana adalah pemantauan ketat dan resusitasi cairan kristaloid terukur.',
    bookmarked: false,
    fsrs: createEmptyCard(new Date()),
  },
];

const f = fsrs(generatorParameters({ enable_fuzz: true }));

type TabMode = 'study' | 'practice' | 'bookmarks' | 'admin';

export default function OsleraApp() {
  const [cards, setCards] = useState<MedicalFlashcard[]>(INITIAL_CARDS);
  const [activeTab, setActiveTab] = useState<TabMode>('study');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [streak, setStreak] = useState(7);
  const [reviewedToday, setReviewedToday] = useState(12);
  const [isProUser, setIsProUser] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [csvFeedback, setCsvFeedback] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('oslera_mvp_cards');
    const savedStreak = localStorage.getItem('oslera_mvp_streak');
    const savedReviewed = localStorage.getItem('oslera_mvp_reviewed');
    if (saved) {
      try {
        const parsed: MedicalFlashcard[] = JSON.parse(saved);
        const revived = parsed.map((c) => ({
          ...c,
          fsrs: {
            ...c.fsrs,
            due: new Date(c.fsrs.due),
            last_review: c.fsrs.last_review ? new Date(c.fsrs.last_review) : undefined,
          },
        }));
        setCards(revived);
      } catch {
        setCards(INITIAL_CARDS);
      }
    }
    if (savedStreak) setStreak(Number(savedStreak));
    if (savedReviewed) setReviewedToday(Number(savedReviewed));
  }, []);

  const persistState = (
    updatedCards: MedicalFlashcard[],
    newReviewed: number,
    newStreak: number
  ) => {
    setCards(updatedCards);
    setReviewedToday(newReviewed);
    setStreak(newStreak);
    localStorage.setItem('oslera_mvp_cards', JSON.stringify(updatedCards));
    localStorage.setItem('oslera_mvp_reviewed', String(newReviewed));
    localStorage.setItem('oslera_mvp_streak', String(newStreak));
  };

  const activeCards =
    activeTab === 'bookmarks' ? cards.filter((c) => c.bookmarked) : cards;
  const currentCard = activeCards[currentIndex] || activeCards[0];

  const getSchedulingPreview = (card: MedicalFlashcard) => {
    const now = new Date();
    const scheduling = f.repeat(card.fsrs, now);
    const formatInterval = (due: Date) => {
      const diffMins = Math.round((due.getTime() - now.getTime()) / 60000);
      if (diffMins < 60) return `${Math.max(1, diffMins)}m`;
      const diffHours = Math.round(diffMins / 60);
      if (diffHours < 24) return `${diffHours}j`;
      const diffDays = Math.round(diffHours / 24);
      return `${diffDays}h`;
    };

    return {
      again: formatInterval(scheduling[Rating.Again].card.due),
      hard: formatInterval(scheduling[Rating.Hard].card.due),
      good: formatInterval(scheduling[Rating.Good].card.due),
      easy: formatInterval(scheduling[Rating.Easy].card.due),
    };
  };

  const handleRateCard = (grade: Grade) => {
    if (!currentCard) return;
    const now = new Date();
    const scheduling = f.repeat(currentCard.fsrs, now);
    const updatedCards = cards.map((c) =>
      c.id === currentCard.id ? { ...c, fsrs: scheduling[grade].card } : c
    );
    persistState(updatedCards, reviewedToday + 1, streak);
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % activeCards.length);
  };

  const handleToggleBookmark = (id: string) => {
    const updatedCards = cards.map((c) =>
      c.id === id ? { ...c, bookmarked: !c.bookmarked } : c
    );
    persistState(updatedCards, reviewedToday, streak);
  };

  const handleResetDemo = () => {
    localStorage.removeItem('oslera_mvp_cards');
    localStorage.removeItem('oslera_mvp_reviewed');
    setCards(INITIAL_CARDS);
    setReviewedToday(0);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleSimulateCsvImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFeedback(
      `"${file.name}" siap diproses (Simulasi: +15 kartu kasus medis tervalidasi).`
    );
  };

  const previews = currentCard ? getSchedulingPreview(currentCard) : null;
  const dailyTarget = 20;
  const progressPercent = Math.min(100, Math.round((reviewedToday / dailyTarget) * 100));

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto bg-[#fafcfb] shadow-2xl shadow-slate-900/5 border-x border-slate-200/80">
      <header className="px-4 py-3.5 bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 text-white flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center shadow-inner">
            <Stethoscope className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-bold text-[17px] tracking-tight leading-none">Oslera</h1>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-black/20 text-teal-50 font-medium">
                FSRS
              </span>
            </div>
            <p className="text-[11px] text-teal-100/90 mt-0.5">Clinical Flashcards</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-black/15 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-semibold border border-white/10">
            <Flame className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
            <span className="font-mono">{streak}d</span>
          </div>

          <button
            onClick={() => setShowUpgradeModal(true)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold transition active:scale-95 ${
              isProUser
                ? 'bg-amber-300 text-slate-900 shadow-sm'
                : 'bg-white text-teal-800 hover:bg-teal-50 shadow-sm'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>{isProUser ? 'PRO' : 'Go Pro'}</span>
          </button>
        </div>
      </header>

      <div className="px-4 py-3 bg-white border-b border-slate-200/70">
        <div className="flex justify-between items-center text-xs mb-1.5">
          <span className="font-medium text-slate-600">Target harian kamu</span>
          <span className="font-mono font-semibold text-teal-700">
            {reviewedToday}/{dailyTarget} · {progressPercent}%
          </span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <main className="flex-1 p-4 flex flex-col justify-between overflow-y-auto">
        {activeTab === 'admin' ? (
          <div className="space-y-4 animate-fadeSlideUp">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-slate-900 text-base flex items-center gap-1.5">
                  <ShieldCheck className="w-5 h-5 text-teal-600" />
                  Admin & Content Hub
                </h2>
                <p className="text-xs text-slate-500">Kelola bank soal, impor CSV & metrik</p>
              </div>
              <button
                onClick={handleResetDemo}
                className="text-xs font-medium px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
                <p className="text-[11px] font-medium text-slate-500">Kartu Aktif</p>
                <p className="font-mono text-lg font-bold text-slate-900 mt-0.5">{cards.length}</p>
              </div>
              <div className="p-3 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
                <p className="text-[11px] font-medium text-slate-500">Pelajar</p>
                <p className="font-mono text-lg font-bold text-teal-700 mt-0.5">1.284</p>
              </div>
              <div className="p-3 rounded-2xl bg-white border border-slate-200/80 shadow-sm">
                <p className="text-[11px] font-medium text-slate-500">Retensi</p>
                <p className="font-mono text-lg font-bold text-emerald-600 mt-0.5">91.4%</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-dashed border-teal-500/50 bg-teal-50/50">
              <h3 className="font-semibold text-sm text-slate-900 mb-1 flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-teal-700" />
                Impor Bank Soal (CSV)
              </h3>
              <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                Kolom: <span className="font-mono text-[11px] bg-white px-1.5 py-0.5 rounded border border-slate-200">kategori, skenario, jawaban, pembahasan</span>
              </p>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-teal-600 text-white text-xs font-semibold rounded-xl cursor-pointer hover:bg-teal-700 transition shadow-sm">
                <span>Pilih File CSV</span>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleSimulateCsvImport}
                  className="hidden"
                />
              </label>
              {csvFeedback && (
                <p className="mt-3 text-xs font-medium text-emerald-800 bg-emerald-100/70 px-3 py-2 rounded-xl border border-emerald-200">
                  {csvFeedback}
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <h3 className="font-semibold text-[11px] uppercase tracking-wider text-slate-400">
                Daftar Kasus & State FSRS
              </h3>
              {cards.map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-2xl border border-slate-200/80 bg-white shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700">
                      {c.category}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      S:{c.fsrs.stability.toFixed(1)} · R:{c.fsrs.reps}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-800 mt-2 line-clamp-2 leading-relaxed">
                    {c.question}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : activeCards.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 animate-fadeSlideUp">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mb-3">
              <Bookmark className="w-6 h-6 text-slate-400" />
            </div>
            <p className="font-semibold text-slate-800 text-sm">Belum ada kartu tersimpan</p>
            <p className="text-xs text-slate-500 mt-1 max-w-[220px]">
              Tap ikon bookmark di pojok kanan kartu saat belajar biar gampang diulang.
            </p>
          </div>
        ) : (
          <div key={`${activeTab}-${currentCard.id}-${currentIndex}`} className="flex-1 flex flex-col animate-fadeSlideUp">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200/70">
                  {currentCard.category}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  {currentIndex + 1}/{activeCards.length}
                </span>
              </div>

              <button
                onClick={() => handleToggleBookmark(currentCard.id)}
                aria-label="Bookmark kartu"
                className="p-2 rounded-xl bg-white border border-slate-200/70 hover:bg-slate-50 transition active:scale-95"
              >
                <Bookmark
                  className={`w-4 h-4 transition ${
                    currentCard.bookmarked
                      ? 'text-amber-500 fill-amber-500'
                      : 'text-slate-400'
                  }`}
                />
              </button>
            </div>

            <div className="flex-1 rounded-3xl border border-slate-200/80 bg-white shadow-md shadow-slate-900/[0.03] p-5 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-teal-600 mb-2">
                  {currentCard.clinicalNote}
                </p>
                <h2 className="text-[15px] font-semibold text-slate-900 leading-relaxed">
                  {currentCard.question}
                </h2>
              </div>

              {isFlipped ? (
                <div className="mt-5 pt-4 border-t border-slate-100 animate-fadeSlideUp">
                  <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50/70 border border-emerald-200/80 mb-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                      Diagnosis & Jawaban
                    </p>
                    <p className="text-sm font-bold text-slate-900 leading-snug">
                      {currentCard.answer}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Pembahasan Klinis
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {currentCard.explanation}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="my-8 text-center">
                  <p className="text-xs text-slate-400">
                    Coba tebak diagnosisnya dulu sebelum buka kunci
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4">
              {!isFlipped ? (
                <button
                  onClick={() => setIsFlipped(true)}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-semibold text-sm shadow-md shadow-teal-600/20 transition active:scale-[0.99] flex items-center justify-center gap-1.5"
                >
                  <span>Lihat Jawaban</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : activeTab === 'practice' ? (
                <button
                  onClick={() => {
                    setIsFlipped(false);
                    setCurrentIndex((prev) => (prev + 1) % activeCards.length);
                  }}
                  className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition active:scale-[0.99]"
                >
                  Kartu Berikutnya · Practice Mode
                </button>
              ) : (
                <div>
                  <p className="text-[11px] text-center text-slate-500 mb-2 font-medium">
                    Jadwal ulasan ulang otomatis (FSRS):
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={() => handleRateCard(Rating.Again)}
                      className="py-2.5 px-1 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-rose-700 flex flex-col items-center transition active:scale-95"
                    >
                      <span className="text-xs font-bold">Again</span>
                      <span className="font-mono text-[10px] opacity-80 mt-0.5">{previews?.again}</span>
                    </button>
                    <button
                      onClick={() => handleRateCard(Rating.Hard)}
                      className="py-2.5 px-1 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200/80 text-amber-800 flex flex-col items-center transition active:scale-95"
                    >
                      <span className="text-xs font-bold">Hard</span>
                      <span className="font-mono text-[10px] opacity-80 mt-0.5">{previews?.hard}</span>
                    </button>
                    <button
                      onClick={() => handleRateCard(Rating.Good)}
                      className="py-2.5 px-1 rounded-2xl bg-teal-50 hover:bg-teal-100 border border-teal-200/80 text-teal-800 flex flex-col items-center transition active:scale-95"
                    >
                      <span className="text-xs font-bold">Good</span>
                      <span className="font-mono text-[10px] opacity-80 mt-0.5">{previews?.good}</span>
                    </button>
                    <button
                      onClick={() => handleRateCard(Rating.Easy)}
                      className="py-2.5 px-1 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 text-indigo-800 flex flex-col items-center transition active:scale-95"
                    >
                      <span className="text-xs font-bold">Easy</span>
                      <span className="font-mono text-[10px] opacity-80 mt-0.5">{previews?.easy}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <nav className="grid grid-cols-4 border-t border-slate-200/80 bg-white/95 backdrop-blur-md py-2 px-1.5 sticky bottom-0 z-20">
        <button
          onClick={() => {
            setActiveTab('study');
            setCurrentIndex(0);
            setIsFlipped(false);
          }}
          className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-semibold transition ${
            activeTab === 'study' ? 'text-teal-700 bg-teal-50/80' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <BookOpen className="w-5 h-5 mb-0.5" />
          <span>Study</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('practice');
            setCurrentIndex(0);
            setIsFlipped(false);
          }}
          className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-semibold transition ${
            activeTab === 'practice' ? 'text-teal-700 bg-teal-50/80' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Sparkles className="w-5 h-5 mb-0.5" />
          <span>Practice</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('bookmarks');
            setCurrentIndex(0);
            setIsFlipped(false);
          }}
          className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-semibold transition ${
            activeTab === 'bookmarks' ? 'text-teal-700 bg-teal-50/80' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Bookmark className="w-5 h-5 mb-0.5" />
          <span>Saved</span>
        </button>

        <button
          onClick={() => setActiveTab('admin')}
          className={`flex flex-col items-center py-1.5 rounded-xl text-[11px] font-semibold transition ${
            activeTab === 'admin' ? 'text-teal-700 bg-teal-50/80' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <BarChart3 className="w-5 h-5 mb-0.5" />
          <span>Admin</span>
        </button>
      </nav>

      {showUpgradeModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4 z-50 animate-fadeSlideUp">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-amber-100 text-amber-800">
                Oslera Pro Preview
              </span>
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <h3 className="font-bold text-lg text-slate-900">
              Buka Semua Dek & Fitur FSRS
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4 leading-relaxed">
              Simulasi alur langganan, trial, dan webhook payment gateway (Midtrans / Xendit).
            </p>

            <div className="p-3.5 rounded-2xl border-2 border-teal-600/80 bg-teal-50/40 mb-4">
              <div className="flex justify-between items-center">
                <span className="font-bold text-sm text-slate-900">Batch UKMPPD (3 Bulan)</span>
                <span className="font-mono font-bold text-teal-700 text-sm">Rp 149rb</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Termasuk 7-day free trial & statistik retensi lengkap
              </p>
            </div>

            <button
              onClick={() => {
                setIsProUser(true);
                setShowUpgradeModal(false);
              }}
              className="w-full py-3.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-[0.99]"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Aktifkan Simulasi Pro</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
