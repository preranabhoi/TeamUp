import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, MessageSquare } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { useToast } from "../../context/ToastContext";
import { chatService } from "../../services/chatService";
import { getApiErrorMessage } from "../../services/api";
import LoadingSpinner from "../LoadingSpinner";
import EmptyState from "../EmptyState";
import ChatHeader from "./ChatHeader";
import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";

const ChatWindow = ({ projectId, projectTitle, memberCount }) => {
  const { user } = useAuth();
  const { socket, connectionStatus } = useSocket();
  const { showToast } = useToast();

  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sending, setSending] = useState(false);
  const [roomJoined, setRoomJoined] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const shouldScrollToBottomRef = useRef(true);

  const loadMessages = useCallback(
    async (pageToLoad = 1, appendOlder = false) => {
      if (appendOlder) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError("");

      try {
        const data = await chatService.getProjectMessages(
          projectId,
          pageToLoad,
          30
        );
        const fetched = data.messages || [];

        if (appendOlder) {
          shouldScrollToBottomRef.current = false;
          setMessages((prev) => {
            const existingIds = new Set(prev.map((m) => m._id));
            const uniqueOlder = fetched.filter((m) => !existingIds.has(m._id));
            return [...uniqueOlder, ...prev];
          });
        } else {
          shouldScrollToBottomRef.current = true;
          setMessages(fetched);
        }

        setHasMore(Boolean(data.pagination?.hasMore));
        setPage(pageToLoad);
      } catch (err) {
        setError(getApiErrorMessage(err, "Failed to load chat history."));
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [projectId]
  );

  useEffect(() => {
    loadMessages(1, false);
  }, [loadMessages]);

  // Join Socket.IO project room & listen for real-time messages
  useEffect(() => {
    if (!socket) {
      setRoomJoined(false);
      return;
    }

    const joinRoom = () => {
      socket.emit("chat:join", { projectId }, (ack) => {
        if (ack?.ok) {
          setRoomJoined(true);
        }
      });
    };

    if (socket.connected) {
      joinRoom();
    }

    const handleConnect = () => joinRoom();
    const handleDisconnect = () => setRoomJoined(false);
    const handleConnectedEvent = (payload) => {
      if (payload?.projectId === projectId) {
        setRoomJoined(true);
      }
    };
    const handleIncomingMessage = (payload) => {
      if (payload?.projectId !== projectId || !payload?.message) return;
      shouldScrollToBottomRef.current = true;
      setMessages((prev) => {
        if (prev.some((m) => m._id === payload.message._id)) return prev;
        return [...prev, payload.message];
      });
    };
    const handleChatError = (payload) => {
      if (payload?.projectId && payload.projectId !== projectId) return;
      showToast(payload?.message || "Chat error occurred.", "error");
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("chat:connected", handleConnectedEvent);
    socket.on("chat:message", handleIncomingMessage);
    socket.on("chat:error", handleChatError);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("chat:connected", handleConnectedEvent);
      socket.off("chat:message", handleIncomingMessage);
      socket.off("chat:error", handleChatError);
    };
  }, [socket, projectId, showToast]);

  useEffect(() => {
    if (shouldScrollToBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleSendMessage = (messageText) => {
    return new Promise((resolve) => {
      if (!socket || connectionStatus !== "connected") {
        showToast("Not connected to real-time chat server.", "error");
        resolve(false);
        return;
      }

      setSending(true);
      socket.emit("chat:send", { projectId, message: messageText }, (ack) => {
        setSending(false);
        if (ack?.ok && ack.message) {
          shouldScrollToBottomRef.current = true;
          setMessages((prev) => {
            if (prev.some((m) => m._id === ack.message._id)) return prev;
            return [...prev, ack.message];
          });
          resolve(true);
        } else {
          if (ack?.message) {
            showToast(ack.message, "error");
          }
          resolve(false);
        }
      });
    });
  };

  const effectiveStatus =
    connectionStatus === "connected" && roomJoined
      ? "connected"
      : connectionStatus === "disconnected"
      ? "disconnected"
      : "connecting";

  return (
    <div className="card chat-container" style={{ padding: 0 }}>
      <ChatHeader
        projectTitle={projectTitle}
        memberCount={memberCount}
        connectionStatus={effectiveStatus}
      />

      {error && (
        <div className="alert alert-error" style={{ margin: "12px 16px 0" }}>
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      <div className="chat-messages-area">
        {hasMore && (
          <div style={{ textAlign: "center", marginBottom: "12px" }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={loadingMore}
              onClick={() => loadMessages(page + 1, true)}
            >
              {loadingMore ? "Loading older messages..." : "Load Older Messages"}
            </button>
          </div>
        )}

        {loading ? (
          <LoadingSpinner message="Loading conversation..." />
        ) : messages.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="Start the team conversation"
            description="Say hello to your teammates and coordinate your next milestone."
          />
        ) : (
          <div className="chat-messages-list">
            {messages.map((msg) => {
              const senderId = msg.sender?._id || msg.sender;
              const isOwn = Boolean(user?._id && senderId === user._id);
              return (
                <ChatMessage key={msg._id} message={msg} isOwn={isOwn} />
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <ChatInput
        disabled={effectiveStatus !== "connected"}
        sending={sending}
        onSend={handleSendMessage}
      />
    </div>
  );
};

export default ChatWindow;
