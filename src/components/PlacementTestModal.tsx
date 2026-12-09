import React, { useState } from 'react';
import { X, CheckCircle2, XCircle, Compass, ArrowRight } from 'lucide-react';
import {
  evaluatePlacementTest,
  type CefrLevel,
} from '../lib/atlasEngine';
import { PLACEMENT_QUESTIONS } from '../lib/seedData';

interface PlacementTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyLevel: (level: CefrLevel) => void;
}

export function PlacementTestModal({
  isOpen,
  onClose,
  onApplyLevel,
}: PlacementTestModalProps) {
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState<boolean>(false);

  if (!isOpen) return null;

  const evaluation = submitted
    ? evaluatePlacementTest(PLACEMENT_QUESTIONS, answers)
    : null;

  const handleResetAndClose = () => {
    setSubmitted(false);
    setAnswers({});
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="placement-test-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-3xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111317] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2
                id="placement-test-title"
                className="text-lg font-bold text-zinc-900 dark:text-zinc-100"
              >
                ATLAS Adaptive CEFR &amp; IELTS Placement Diagnostic
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                8 calibrated questions across B1, B2, C1, and C2 to determine your optimal curriculum level
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close placement test"
            className="p-2 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {evaluation && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="text-xs font-mono-tabular font-semibold uppercase text-emerald-700 dark:text-emerald-300">
                    Diagnostic Result · {evaluation.totalCorrect}/{evaluation.totalQuestions} Correct ({evaluation.weightedScorePercent}% Weighted)
                  </p>
                  <h3 className="text-2xl font-bold text-zinc-900 dark:text-white mt-0.5">
                    Assigned Level: CEFR {evaluation.recommendedLevel} ({evaluation.estimatedIeltsBand})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onApplyLevel(evaluation.recommendedLevel);
                    handleResetAndClose();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto cursor-pointer"
                >
                  Apply CEFR {evaluation.recommendedLevel} to My Curriculum
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {evaluation.diagnosis}
              </p>
            </div>
          )}

          {PLACEMENT_QUESTIONS.map((q, idx) => {
            const picked = answers[idx];
            return (
              <div
                key={q.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3"
              >
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span className="font-mono-tabular font-semibold">
                    Question {idx + 1} of {PLACEMENT_QUESTIONS.length}
                  </span>
                  <span className="font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-400">
                    Target Band: {q.cefrTag}
                  </span>
                </div>

                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {q.question}
                </p>

                <div className="grid sm:grid-cols-2 gap-2">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = picked === optIdx;
                    const isRight = submitted && optIdx === q.correctIndex;
                    const isWrong = submitted && isSelected && optIdx !== q.correctIndex;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={submitted}
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [idx]: optIdx,
                          }))
                        }
                        className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition flex items-center justify-between gap-2 cursor-pointer ${
                          isRight
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-semibold'
                            : isWrong
                            ? 'border-red-500 bg-red-500/15 text-red-800 dark:text-red-300'
                            : isSelected
                            ? 'border-zinc-900 dark:border-white bg-zinc-100 dark:bg-zinc-800 font-semibold'
                            : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                        }`}
                      >
                        <span>{opt}</span>
                        {isRight && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                        {isWrong && <XCircle className="w-4 h-4 text-red-500 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {submitted && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 pt-1">
                    <strong>Note:</strong> {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-900/50">
          <span className="text-xs text-zinc-500 font-mono-tabular">
            Answered: {Object.keys(answers).length} / {PLACEMENT_QUESTIONS.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetAndClose}
              className="px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
            {!submitted && (
              <button
                type="button"
                onClick={() => setSubmitted(true)}
                className="px-5 py-2 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 text-xs font-semibold hover:opacity-90 transition cursor-pointer"
              >
                Calculate My CEFR Level
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
