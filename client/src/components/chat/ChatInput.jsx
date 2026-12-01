import { useState } from "react";
import { Send } from "lucide-react";

const MAX_LENGTH = 2000;

const ChatInput = ({ disabled, sending, onSend }) => {
  const [text, setText] = useState("");
  const [validationError, setValidationError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();

    if (!trimmed) {
      setValidationError("Please enter a message before sending.");
      return;
    }

    if (trimmed.length > MAX_LENGTH) {
      setValidationError(`Message cannot exceed ${MAX_LENGTH} characters.`);
      return;
    }

    setValidationError("");
    const ok = await onSend(trimmed);
    if (ok) {
      setText("");
    }
  };

  return (
    <form className="chat-input-form" onSubmit={handleSubmit}>
      {validationError && (
        <p className="form-error" style={{ marginBottom: "6px" }}>
          {validationError}
        </p>
      )}
      <div className="chat-input-row">
        <textarea
          className="chat-textarea"
          rows={1}
          maxLength={MAX_LENGTH}
          placeholder={
            disabled
              ? "Reconnecting to team chat..."
              : "Write a message to your teammates (Enter to send)..."
          }
          value={text}
          disabled={disabled || sending}
          onChange={(e) => {
            setText(e.target.value);
            if (validationError) setValidationError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={disabled || sending || !text.trim()}
        >
          <Send size={16} />
          <span>{sending ? "Sending..." : "Send"}</span>
        </button>
      </div>
      <div className="chat-char-count">
        {text.length} / {MAX_LENGTH}
      </div>
    </form>
  );
};

export default ChatInput;
