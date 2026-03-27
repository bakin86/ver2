import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import useWebRTC from "../hooks/useWebRTC.js";
import Sidebar from "../components/sidebar/Sidebar.jsx";
import ChatHeader from "../components/chat/ChatHeader.jsx";
import CallBar from "../components/chat/CallBar.jsx";
import MessageList from "../components/chat/MessageList.jsx";
import MessageInput from "../components/chat/MessageInput.jsx";

const ChatPage = () => {
  const { workspaceId, channelId } = useParams();
  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();

  const [workspaces, setWorkspaces] = useState([]);
  const [channels, setChannels] = useState([]);
  const [messages, setMessages] = useState([]);
  const [currentWorkspace, setCurrentWorkspace] = useState(null);
  const [currentChannel, setCurrentChannel] = useState(null);
  const [typingUsers, setTypingUsers] = useState([]);

  const currentChannelId = useRef(channelId);

  const { inCall, isMuted, callParticipants, joinCall, leaveCall, toggleMute } =
    useWebRTC(socket, channelId);

  useEffect(() => {
    api.get("/workspaces").then((res) => {
      const ws = res.data.data || [];
      setWorkspaces(ws);
      setCurrentWorkspace(ws.find((w) => w.id === workspaceId) || null);
    });
  }, [workspaceId]);

  useEffect(() => {
    if (!workspaceId) return;
    api.get(`/channels/workspace/${workspaceId}`).then((res) => {
      const chs = res.data.data || [];
      setChannels(chs);
      setCurrentChannel(chs.find((c) => c.id === channelId) || null);
    });
  }, [workspaceId, channelId]);

  useEffect(() => {
    if (!channelId || channelId === "none") return;
    currentChannelId.current = channelId;
    setMessages([]);
    api.get(`/messages/${channelId}`).then((res) => {
      setMessages(res.data.data || []);
    });
  }, [channelId]);

  useEffect(() => {
    if (!socket || !workspaceId || !channelId) return;

    socket.emit("join_workspace", workspaceId);
    socket.emit("join_channel", channelId);

    const handleNewMessage = (message) => {
      if (message.channelId === currentChannelId.current) {
        setMessages((prev) => [...prev, message]);
      }
    };

    const handleMessageDeleted = ({ messageId }) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, deleted: true } : m))
      );
    };

    const handleUserTyping = ({ username, typing }) => {
      if (username === user?.username) return;
      setTypingUsers((prev) =>
        typing
          ? [...new Set([...prev, username])]
          : prev.filter((u) => u !== username)
      );
    };

    const handleReactionUpdated = ({ messageId, reactions }) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
      );
    };

    socket.on("new_message", handleNewMessage);
    socket.on("message_deleted", handleMessageDeleted);
    socket.on("user_typing", handleUserTyping);
    socket.on("reaction_updated", handleReactionUpdated);

    return () => {
      socket.off("new_message", handleNewMessage);
      socket.off("message_deleted", handleMessageDeleted);
      socket.off("user_typing", handleUserTyping);
      socket.off("reaction_updated", handleReactionUpdated);
    };
  }, [socket, workspaceId, channelId]);

  const handleSend = async (content, fileUrl, fileType) => {
    try {
      const res = await api.post(`/messages/${channelId}`, {
        content,
        fileUrl,
        fileType,
      });
      const message = res.data.data;
      socket?.emit("send_message", message);
    } catch (err) {
      console.error(err);
    }
  };

  const handleTyping = (isTyping) => {
    if (!socket || !channelId) return;
    if (isTyping) socket.emit("typing_start", { channelId });
    else socket.emit("typing_stop", { channelId });
  };

  const handleReaction = async (messageId, emoji) => {
    try {
      await api.post(`/reactions/${messageId}`, { emoji });
      const reactionsRes = await api.get(`/reactions/${messageId}`);
      const reactions = reactionsRes.data.data;
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
      );
      socket?.emit("reaction_updated", { messageId, channelId, reactions });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex h-screen bg-[#0f1117] overflow-hidden">
      <Sidebar
        workspaces={workspaces}
        channels={channels}
        setChannels={setChannels}
        currentWorkspace={currentWorkspace}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <ChatHeader
          channel={currentChannel}
          onlineCount={onlineUsers.length}
        />
        <CallBar
          inCall={inCall}
          isMuted={isMuted}
          callParticipants={callParticipants}
          onJoin={joinCall}
          onLeave={leaveCall}
          onToggleMute={toggleMute}
        />
        <MessageList
          messages={messages}
          typingUsers={typingUsers}
          onReaction={handleReaction}
        />
        <MessageInput
          onSend={handleSend}
          onTyping={handleTyping}
          channelName={currentChannel?.name}
        />
      </div>
    </div>
  );
};

export default ChatPage;