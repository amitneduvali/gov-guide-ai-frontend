"use client";

import { useState } from 'react';
import { apiService } from '@/services/api';
import { Button } from '@/components/ui/button';

export function FeedbackModal({ 
  onClose,
  query,
  response,
  provider = "Unknown",
  language = "en",
  voice = false
}: { 
  onClose: () => void,
  query: string,
  response: string,
  provider?: string,
  language?: string,
  voice?: boolean
}) {
  const [reason, setReason] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const categories = [
    "Incorrect information",
    "Wrong eligibility recommendation",
    "Wrong scheme recommendation",
    "Missing scheme",
    "Translation issue",
    "Voice response issue",
    "Slow response",
    "Hallucination",
    "UI/UX issue",
    "Other"
  ];

  const handleSubmit = async () => {
    if (!reason) return;
    setSubmitting(true);
    try {
      await apiService.submitFeedback({
        query,
        response,
        rating: -1,
        reason,
        comment,
        provider,
        language,
        voice
      });
      setSubmitted(true);
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl max-w-sm w-full text-center">
          <div className="text-4xl mb-4">✅</div>
          <h2 className="text-xl font-bold mb-2">Thank you!</h2>
          <p className="text-gray-300">Your feedback helps us improve GovGuide AI.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl max-w-sm w-full">
        <h2 className="text-xl font-bold mb-4">Help us improve GovGuide AI</h2>
        
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-300 mb-2">What went wrong?</label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white outline-none focus:border-blue-500"
          >
            <option value="" disabled>Select an issue...</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">Tell us more... (Optional)</label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Details..."
            className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white h-24 outline-none focus:border-blue-500 resize-none"
          ></textarea>
        </div>

        <div className="flex gap-3 justify-end">
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || !reason}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {submitting ? 'Submitting...' : 'Submit'}
          </Button>
        </div>
      </div>
    </div>
  );
}
