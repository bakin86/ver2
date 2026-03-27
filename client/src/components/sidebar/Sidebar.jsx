import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useSocket } from "../../context/SocketContext.jsx";
import WorkspaceList from "./WorkspaceList.jsx";
import ChannelList from "./ChannelList.jsx";
import Avatar from "../ui/Avatar.jsx";
import OnlineIndicator from "../ui/OnlineIndicator.jsx";
import NotificationBell from "../ui/NotificationBell.jsx";
import api from "../../api/axios.js";

const UserAvatar = ({ user, size = "sm" }) => {
  const sizes = { sm: "w-6 h-6 text-xs", md: "w-8 h-8 text-sm" };
  const colors = ["bg-indigo-600", "bg-purple-600", "bg-pink-600", "bg-blue-600", "bg-teal-600"];
  const color = colors[user?.username?.charCodeAt(0) % colors.length] || "bg-indigo-600";
  if (user?.avatar) {
    return <img src={user.avatar} alt={user.username} className={`${sizes[size]} rounded-full object-cover flex-shrink-0`} />;
  }
  return (
    <div className={`${sizes[size]} ${color} rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0`}>
      {user?.username?.[0]?.toUpperCase() || "?"}
    </div>
  );
};

const Sidebar = ({ workspaces, channels, setChannels, currentWorkspace }) => {
  const { user, logout } = useAuth();
  const { onlineUsers } = useSocket();
  const navigate = useNavigate();
  const { workspaceId } = useParams();

  const [tab, setTab] = useState("channels");
  const [members, setMembers] = useState([]);
  const [friends, setFriends] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!workspaceId) return;
    api.get(`/dm/users/${workspaceId}`)
      .then((res) => setMembers(res.data.data || []))
      .catch(() => {});
  }, [workspaceId]);

  useEffect(() => {
    api.get("/friends")
      .then((res) => setFriends(res.data.data || []))
      .catch(() => {});

    api.get("/friends/requests")
      .then((res) => setPendingCount(res.data.data?.length || 0))
      .catch(() => {});

    api.get("/dm/conversations")
      .then((res) => setConversations(res.data.data || []))
      .catch(() => {});
  }, []);

  const onlineFriends = friends.filter((f) => onlineUsers.includes(f.id));
  const offlineFriends = friends.filter((f) => !onlineUsers.includes(f.id));

  // Merge workspace members + friends for DM tab, deduplicate
  const allDMUsers = [
    ...conversations,
    ...members.filter((m) => !conversations.find((c) => c.partner?.id === m.id)).map((m) => ({ partner: m, lastMessage: null })),
  ];

  return (
    <div className="flex h-full">
      {/* Workspace rail */}
      <div className="w-16 bg-[#0a0d14] flex flex-col items-center border-r border-[#2d3748]">
        <div
          onClick={() => navigate("/dashboard")}
          className="w-10 h-10 mt-3 mb-2 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold cursor-pointer hover:rounded-2xl transition-all text-sm"
          title="All workspaces"
        >
          TF
        </div>
        <div className="w-8 border-t border-[#2d3748] mb-2" />
        <WorkspaceList workspaces={workspaces} />
      </div>

      {/* Main panel */}
      <div className="w-52 bg-[#13161f] flex flex-col border-r border-[#2d3748]">
        {/* Workspace name */}
        <div className="px-4 py-3 border-b border-[#2d3748]">
          <h2 className="font-semibold text-white text-sm truncate">
            {currentWorkspace?.name || "Workspace"}
          </h2>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#2d3748] px-2 pt-2 gap-1">
          <button
            onClick={() => setTab("channels")}
            className={`flex-1 pb-2 text-xs font-medium transition border-b-2 ${
              tab === "channels"
                ? "border-indigo-500 text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-300"
            }`}
          >
            # Channels
          </button>
          <button
            onClick={() => setTab("dms")}
            className={`flex-1 pb-2 text-xs font-medium transition border-b-2 ${
              tab === "dms"
                ? "border-indigo-500 text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-300"
            }`}
          >
            💬 DMs
          </button>
          <button
            onClick={() => setTab("friends")}
            className={`flex-1 pb-2 text-xs font-medium transition border-b-2 relative ${
              tab === "friends"
                ? "border-indigo-500 text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-300"
            }`}
          >
            👥
            {pendingCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-red-500 text-white rounded-full flex items-center justify-center font-bold" style={{ fontSize: "8px" }}>
                {pendingCount}
              </span>
            )}
          </button>
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto p-2">

          {/* Channels tab */}
          {tab === "channels" && (
            <ChannelList channels={channels} setChannels={setChannels} />
          )}

          {/* DMs tab */}
          {tab === "dms" && (
            <div className="space-y-0.5">
              {allDMUsers.length === 0 ? (
                <div className="text-center py-8 text-slate-600 text-xs">
                  <p className="text-2xl mb-2">💬</p>
                  <p>No conversations yet</p>
                </div>
              ) : (
                allDMUsers.map(({ partner, lastMessage }) => (
                  partner && (
                    <button
                      key={partner.id}
                      onClick={() => navigate(`/dm/${partner.id}`)}
                      className="w-full text-left px-2 py-2 rounded-lg transition flex items-center gap-2 hover:bg-[#2d3748]/50 group"
                    >
                      <div className="relative flex-shrink-0">
                        <UserAvatar user={partner} size="md" />
                        <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#13161f] ${onlineUsers.includes(partner.id) ? "bg-green-400" : "bg-slate-600"}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-slate-300 group-hover:text-white truncate">
                          {partner.username}
                        </p>
                        {lastMessage && (
                          <p className="text-xs text-slate-600 truncate">
                            {lastMessage.content || "Sent an attachment"}
                          </p>
                        )}
                      </div>
                    </button>
                  )
                ))
              )}
            </div>
          )}

          {/* Friends tab */}
          {tab === "friends" && (
            <div>
              <button
                onClick={() => navigate("/friends")}
                className="w-full mb-3 px-3 py-2 bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/20 rounded-lg text-xs text-indigo-400 font-medium transition flex items-center justify-between"
              >
                <span>Manage Friends</span>
                {pendingCount > 0 && (
                  <span className="px-1.5 py-0.5 bg-red-500 text-white rounded-full text-xs font-bold">
                    {pendingCount}
                  </span>
                )}
              </button>

              {friends.length === 0 ? (
                <div className="text-center py-8 text-slate-600 text-xs">
                  <p className="text-2xl mb-2">👥</p>
                  <p>No friends yet</p>
                  <button
                    onClick={() => navigate("/friends")}
                    className="mt-2 text-indigo-400 hover:text-indigo-300 transition"
                  >
                    Add friends →
                  </button>
                </div>
              ) : (
                <>
                  {onlineFriends.length > 0 && (
                    <div className="mb-3">
                      <p className="text-xs text-slate-600 uppercase tracking-wider px-2 mb-1">
                        Online — {onlineFriends.length}
                      </p>
                      {onlineFriends.map((friend) => (
                        <button
                          key={friend.id}
                          onClick={() => navigate(`/dm/${friend.id}`)}
                          className="w-full text-left px-2 py-2 rounded-lg transition flex items-center gap-2 hover:bg-[#2d3748]/50 group"
                        >
                          <div className="relative flex-shrink-0">
                            <UserAvatar user={friend} size="md" />
                            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#13161f] bg-green-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-slate-300 group-hover:text-white truncate">{friend.username}</p>
                            <p className="text-xs text-green-500">Online</p>
                          </div>
                          <span className="text-xs text-slate-600 group-hover:text-indigo-400 transition">DM</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {offlineFriends.length > 0 && (
                    <div>
                      <p className="text-xs text-slate-600 uppercase tracking-wider px-2 mb-1">
                        Offline — {offlineFriends.length}
                      </p>
                      {offlineFriends.map((friend) => (
                        <button
                          key={friend.id}
                          onClick={() => navigate(`/dm/${friend.id}`)}
                          className="w-full text-left px-2 py-2 rounded-lg transition flex items-center gap-2 hover:bg-[#2d3748]/50 group opacity-60 hover:opacity-100"
                        >
                          <div className="relative flex-shrink-0">
                            <UserAvatar user={friend} size="md" />
                            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#13161f] bg-slate-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-slate-400 group-hover:text-white truncate">{friend.username}</p>
                            <p className="text-xs text-slate-600">Offline</p>
                          </div>
                          <span className="text-xs text-slate-600 group-hover:text-indigo-400 transition">DM</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* User footer */}
        <div className="px-3 py-3 border-t border-[#2d3748] flex items-center gap-2">
          <div
            className="relative cursor-pointer flex-shrink-0"
            onClick={() => navigate("/profile")}
            title="Edit profile"
          >
            {user?.avatar ? (
              <img src={user.avatar} alt="avatar" className="w-7 h-7 rounded-full object-cover" />
            ) : (
              <Avatar username={user?.username} size="sm" />
            )}
            <span className="absolute -bottom-0.5 -right-0.5">
              <OnlineIndicator isOnline={true} />
            </span>
          </div>
          <span
            className="text-xs text-slate-300 flex-1 truncate cursor-pointer hover:text-white transition"
            onClick={() => navigate("/profile")}
          >
            @{user?.username}
          </span>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <NotificationBell />
            <button
              onClick={logout}
              className="text-slate-500 hover:text-white text-xs transition"
              title="Logout"
            >
              ✕
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;