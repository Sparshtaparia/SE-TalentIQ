import { ThumbsUp, ThumbsDown, Lightbulb, Brain, Loader2Icon } from "lucide-react";
import { useState } from "react";

function AIFeedbackPanel({ feedback, isLoading, onReevaluate }) {
  if (!feedback) return null;

  return (
    <div className="bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-purple-500/30 rounded-2xl p-6 space-y-4">
      <div className="flex items-center gap-3">
        <Brain className="w-8 h-8 text-purple-400" />
        <h3 className="text-xl font-bold text-base-content">AI Code Review</h3>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="radial-progress bg-primary/20 text-primary" style={{ "--value": feedback.score * 10 }}>
            {Math.round(feedback.score * 10)}
          </div>
          <span className="font-bold text-lg">Score: {feedback.score}/10</span>
        </div>

        <p className="text-base-content/90 whitespace-pre-wrap">{feedback.feedback}</p>

        {feedback.suggestions && feedback.suggestions.length > 0 && (
          <div>
            <p className="font-semibold text-base-content/80 mb-3 flex items-center gap-2">
              <Lightbulb className="w-4 h-4" />
              Suggestions
            </p>
            <ul className="space-y-2">
              {feedback.suggestions.map((suggestion, idx) => (
                <li key={idx} className="flex gap-2 p-3 bg-base-100/50 rounded-xl">
                  <span className="text-yellow-400 font-bold">•</span>
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="flex gap-2 pt-4 border-t border-purple-500/20">
        <button 
          className="btn btn-sm btn-primary flex-1 gap-2"
          disabled={isLoading}
          onClick={() => onReevaluate()}
        >
          {isLoading ? (
            <>
              <Loader2Icon className="w-4 h-4 animate-spin" />
              Reevaluate
            </>
          ) : (
            <>
              <Lightbulb className="w-4 h-4" />
              Reevaluate Code
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default AIFeedbackPanel;

