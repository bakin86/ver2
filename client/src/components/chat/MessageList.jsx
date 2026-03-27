import { useEffect, useRef, useState } from "react";
import Avatar from "../ui/Avatar.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import Picker from "@emoji-mart/react";
import data from "@emoji-mart/data";

const formatTime = (dateStr) => {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const FileAttachment = ({ fileUrl, fileType }) => {
  if (!fileUrl) return null;
  const isImage = fileType?.startsWith("image/");
  const filename = fileUrl.split("/").pop();
  const ext = filename.split(".").pop().toUpperCase();

  if (isImage) {
    return (
      <a href={fileUrl} target="_blank" rel="noreferrer" className="block mt-2">
        <img src={fileUrl} alt="attachment"
          className="max-w-xs max-h-64 rounded-xl border border-[#2d3748] object-cover hover:opacity-90 transition cursor-pointer" />
      </a>
    );
  }

  return (
    <a href={fileUrl} target="_blank" rel="noreferrer"
      className="mt-2 inline-flex items-center gap-2 px-3 py-2 bg-[#0f1117] border border-[#2d3748] rounded-lg hover:border-indigo-500 transition">
      <span className="text-xs font-bold text-indigo-400 bg-indigo-400/10 px-2 py-0.5 rounded">{ext}</span>
      <span className="text-sm text-slate-300 truncate max-w-xs">{filename}</span>
      <span className="text-slate-500 text-xs">↗</span>
    </a>
  );
};

const UserAvatar = ({ user }) => {
  if (user?.avatar) {
    return <img src={user.avatar} alt={user.username} className="w-9 h-9 rounded-full object-cover" />;
  }
  return <Avatar username={user?.username} size="md" />;
};

const ReactionBar = ({ reactions = [], onReaction, messageId, currentUserId }) => {
  const [showPicker, setShowPicker] = useState(false);
  const pickerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setShowPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Group reactions by emoji
  const grouped = reactions.reduce((acc, r) => {
    if (!acc[r.emoji]) acc[r.emoji] = [];
    acc[r.emoji].push(r);
    return acc;
  }, {});

  return (
    <div className="flex items-center gap-1 flex-wrap mt-1">
      {Object.entries(grouped).map(([emoji, users]) => {
        const hasReacted = users.some((u) => u.user?.id === currentUserId);
        return (
          <button
            key={emoji}
            onClick={() => onReaction(messageId, emoji)}
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition ${
              hasReacted
                ? "bg-indigo-600/20 border-indigo-500 text-indigo-300"
                : "bg-[#2d3748]/50 border-[#2d3748] text-slate-300 hover:border-indigo-500"
            }`}
          >
            <span>{emoji}</span>
            <span>{users.length}</span>
          </button>
        );
      })}

      {/* Add reaction button */}
      <div className="relative" ref={pickerRef}>
        <button
          onClick={() => setShowPicker((p) => !p)}
          className="px-2 py-0.5 rounded-full text-xs border border-[#2d3748] text-slate-500 hover:text-white hover:border-indigo-500 transition"
        >
          +😊
        </button>
        {showPicker && (
          <div className="absolute bottom-8 left-0 z-50">
            <Picker
              data={data}
              onEmojiSelect={(emoji) => { onReaction(messageId, emoji.native); setShowPicker(false); }}
              theme="dark"
              previewPosition="none"
              skinTonePosition="none"
            />
          </div>
        )}
      </div>
    </div>
  );
};

const MessageList = ({ messages, typingUsers, onReaction }) => {
  const { user } = useAuth();
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUsers]);

  return (
    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-1">
      {messages.length === 0 && (
        <div className="flex flex-col items-center justify-center h-full text-slate-500">
          <p className="text-4xl mb-3">💬</p>
          <p className="text-sm">No messages yet. Say hello!</p>
        </div>
      )}

      {messages.map((msg, i) => {
        const isOwn = msg.user?.id === user?.id;
        const showAvatar = i === 0 || messages[i - 1]?.user?.id !== msg.user?.id;

        return (
          <div key={msg.id} className={`flex items-start gap-3 group ${showAvatar ? "mt-4" : "mt-0.5"}`}>
            <div className="w-9 flex-shrink-0">
              {showAvatar && <UserAvatar user={msg.user} />}
            </div>
            <div className="flex-1 min-w-0">
              {showAvatar && (
                <div className="flex items-baseline gap-2 mb-0.5">
                  <span className={`text-sm font-semibold ${isOwn ? "text-indigo-400" : "text-white"}`}>
                    {msg.user?.username}
                  </span>
                  <span className="text-xs text-slate-500">{formatTime(msg.createdAt)}</span>
                </div>
              )}
              {msg.deleted ? (
                <p className="text-slate-500 italic text-sm">Message deleted</p>
              ) : (
                <>
                  {msg.content && msg.content !== "" && (
                    <p className="text-slate-300 text-sm leading-relaxed break-words">{msg.content}</p>
                  )}
                  <FileAttachment fileUrl={msg.fileUrl} fileType={msg.fileType} />
                  <ReactionBar
                    reactions={msg.reactions || []}
                    onReaction={onReaction}
                    messageId={msg.id}
                    currentUserId={user?.id}
                  />
                </>
              )}
            </div>
          </div>
        );
      })}

      {typingUsers.length > 0 && (
        <div className="flex items-center gap-3 mt-2">
          <div className="w-9" />
          <p className="text-xs text-slate-500 italic">
            {typingUsers.join(", ")} {typingUsers.length === 1 ? "is" : "are"} typing
            <span className="animate-pulse">...</span>
          </p>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};

export default MessageList;
