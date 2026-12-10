import React, { useState } from 'react';
import { X, Lock, Send } from 'lucide-react';
import { Recommendation } from '../../types';
import { useProjects } from '../../context/ProjectContext';

interface RecommendationModalProps {
  projectId: string;
  projectTitle: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const RecommendationModal: React.FC<RecommendationModalProps> = ({
  projectId,
  projectTitle,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { submitRecommendation } = useProjects();
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<Recommendation['category']>('Improvement');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !content.trim()) {
      alert("Please enter a subject and your recommendation content.");
      return;
    }

    setSubmitting(true);
    try {
      await submitRecommendation({
        projectId,
        subject: subject.trim(),
        content: content.trim(),
        category,
      });
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setSubject('');
        setContent('');
        if (onSuccess) onSuccess();
        onClose();
      }, 1500);
    } catch (err: any) {
      alert(err.message || "Failed to submit recommendation");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-soil-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-elevated border border-soil-200 relative">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-soil-400 hover:text-soil-700 hover:bg-soil-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="mb-5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-soil-100 text-soil-800 text-xs font-semibold mb-2">
            <Lock className="w-3.5 h-3.5 text-soil-600" />
            <span>Strictly Confidential</span>
          </div>
          <h3 className="text-xl font-bold text-soil-900 font-display">
            Submit Private Recommendation
          </h3>
          <p className="text-xs text-soil-600 mt-1 line-clamp-1">
            For: <span className="font-semibold text-soil-800">"{projectTitle}"</span>
          </p>
        </div>

        {/* Privacy Assurance Notice */}
        <div className="bg-sky-50 border border-sky-200 rounded-lg p-3 text-xs text-sky-900 mb-4 leading-relaxed flex items-start gap-2">
          <Lock className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          <p>
            This recommendation is <strong>100% private</strong>. Only the project owner and platform moderators can read it. It will never appear publicly on the project listing.
          </p>
        </div>

        {submitted ? (
          <div className="py-8 text-center animate-in zoom-in-95">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3">
              ✓
            </div>
            <h4 className="text-base font-bold text-soil-900 font-display">Recommendation Sent!</h4>
            <p className="text-xs text-soil-600 mt-1">The creator has been notified in their private dashboard.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Category Select */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Type of Recommendation
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 focus:outline-none focus:ring-2 focus:ring-sky-400 font-medium"
              >
                <option value="Improvement">Technical Improvement / Suggestion</option>
                <option value="Collaboration">Collaboration / Co-development Request</option>
                <option value="Appreciation">Detailed Technical Appreciation</option>
                <option value="Bug / Issue">Potential Bug or Vulnerability</option>
                <option value="Other">Other Inquiry</option>
              </select>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Subject
              </label>
              <input
                type="text"
                placeholder="e.g. Suggestion on optimizing ADC sampling rate"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                className="w-full text-sm bg-white border border-soil-200 rounded-lg p-2.5 text-soil-900 placeholder-soil-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            {/* Message Content */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
                Your Note / Recommendation
              </label>
              <textarea
                rows={4}
                placeholder="Share constructive feedback, component suggestions, circuit ideas, or potential research collaboration..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
                className="w-full text-sm bg-white border border-soil-200 rounded-lg p-2.5 text-soil-900 placeholder-soil-400 focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none leading-relaxed"
              ></textarea>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-soil-700 hover:bg-soil-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 text-cream-100 hover:bg-sky-700 disabled:opacity-50 transition-colors shadow-sm"
              >
                <Send className="w-3.5 h-3.5 text-sky-300" />
                <span>{submitting ? 'Sending...' : 'Send Privately'}</span>
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
};
