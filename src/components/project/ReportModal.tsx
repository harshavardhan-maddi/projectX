import React, { useState } from 'react';
import { X, AlertTriangle, Send } from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';

interface ReportModalProps {
  projectId: string;
  projectTitle: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  projectId,
  projectTitle,
  isOpen,
  onClose,
}) => {
  const { submitReport } = useProjects();
  const [reason, setReason] = useState('Plagiarism / Code Theft');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!details.trim()) {
      alert("Please provide details explaining your report.");
      return;
    }

    try {
      await submitReport({
        projectId,
        reason,
        details: details.trim(),
      });
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setDetails('');
        onClose();
      }, 1600);
    } catch (err: any) {
      alert(err.message || "Failed to submit report");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-soil-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-elevated border border-soil-200 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-soil-400 hover:text-soil-700 hover:bg-soil-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-4">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 text-xs font-semibold mb-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Project Moderation</span>
          </div>
          <h3 className="text-lg font-bold text-soil-900 font-display">
            Report Project
          </h3>
          <p className="text-xs text-soil-600 mt-0.5 line-clamp-1">
            "{projectTitle}"
          </p>
        </div>

        {submitted ? (
          <div className="py-6 text-center animate-in zoom-in-95">
            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-2 text-sm font-bold">
              ✓
            </div>
            <h4 className="text-sm font-bold text-soil-900 font-display">Report Submitted</h4>
            <p className="text-xs text-soil-600 mt-1">Platform administrators have been alerted for audit.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold uppercase tracking-wider text-soil-700 mb-1">
                Reason
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 focus:outline-none"
              >
                <option value="Plagiarism / Code Theft">Plagiarism / Uncredited Code</option>
                <option value="Misleading Information">Misleading or Fabricated Claims</option>
                <option value="Inappropriate Content">Inappropriate Content or Language</option>
                <option value="Broken / Spam Link">Spam or Harmful External Links</option>
                <option value="Other Policy Violation">Other Policy Violation</option>
              </select>
            </div>

            <div>
              <label className="block font-bold uppercase tracking-wider text-soil-700 mb-1">
                Explanation & Proof
              </label>
              <textarea
                rows={3}
                placeholder="Please describe why this innovation project should be moderated..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                required
                className="w-full bg-white border border-soil-200 rounded-lg p-2.5 text-soil-900 placeholder-soil-400 focus:outline-none focus:ring-1 focus:ring-sky-400 resize-none leading-relaxed"
              ></textarea>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg font-semibold text-soil-700 hover:bg-soil-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-semibold bg-red-600 text-white hover:bg-red-700"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Report</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
