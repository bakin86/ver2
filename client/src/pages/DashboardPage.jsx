import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";

const DashboardPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => { fetchWorkspaces(); }, []);

  const fetchWorkspaces = async () => {
    try {
      const res = await api.get("/workspaces");
      setWorkspaces(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/workspaces", form);
      setWorkspaces([...workspaces, res.data.data]);
      setShowCreate(false);
      setForm({ name: "", description: "" });
    } catch (err) { console.error(err); }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await api.post("/workspaces/join", { inviteCode });
      setWorkspaces([...workspaces, res.data.data]);
      setShowJoin(false);
      setInviteCode("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to join");
    }
  };

  const handleEnter = async (workspaceId) => {
    try {
      const res = await api.get(`/channels/workspace/${workspaceId}`);
      const channels = res.data.data || [];
      if (channels.length > 0) navigate(`/chat/${workspaceId}/${channels[0].id}`);
    } catch (err) { console.error(err); }
  };

  const copyInvite = (ws) => {
    navigator.clipboard.writeText(ws.inviteCode);
    setCopiedId(ws.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#0f1117] text-white">
      <div className="border-b border-[#2d3748] px-8 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">TeamFlow</h1>
        <div className="flex items-center gap-4">
          <span className="text-slate-400 text-sm cursor-pointer hover:text-white" onClick={() => navigate("/profile")}>@{user?.username}</span>
          <button onClick={logout} className="text-sm text-slate-400 hover:text-white transition">Logout</button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-8 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold">Your Workspaces</h2>
            <p className="text-slate-400 text-sm mt-1">Select a workspace to start chatting</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowJoin(true)} className="px-4 py-2 border border-[#2d3748] hover:border-indigo-500 rounded-lg text-sm font-medium text-slate-400 hover:text-white transition">Join</button>
            <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition">+ New</button>
          </div>
        </div>

        {loading ? <p className="text-slate-400">Loading...</p> : workspaces.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-slate-400 mb-4">No workspaces yet</p>
            <button onClick={() => setShowCreate(true)} className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition">Create your first workspace</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {workspaces.map((ws) => (
              <div key={ws.id} className="p-5 bg-[#1a1d27] border border-[#2d3748] rounded-xl hover:border-indigo-500 hover:bg-[#1e2235] transition group">
                <div className="flex items-center gap-3 mb-3 cursor-pointer" onClick={() => handleEnter(ws.id)}>
                  <div className="w-10 h-10 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-lg">{ws.name[0].toUpperCase()}</div>
                  <h3 className="font-semibold group-hover:text-indigo-400 transition">{ws.name}</h3>
                </div>
                {ws.description && <p className="text-slate-400 text-sm mb-3">{ws.description}</p>}
                <div className="flex items-center gap-2 mt-2 pt-3 border-t border-[#2d3748]">
                  <code className="text-xs text-slate-500 flex-1 truncate">{ws.inviteCode}</code>
                  <button onClick={() => copyInvite(ws)} className="text-xs px-2 py-1 rounded bg-[#2d3748] hover:bg-indigo-600 text-slate-400 hover:text-white transition">
                    {copiedId === ws.id ? "Copied!" : "Copy invite"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="w-full max-w-md bg-[#1a1d27] rounded-2xl p-6 border border-[#2d3748]">
            <h3 className="text-lg font-semibold mb-4">Create Workspace</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required
                className="w-full px-4 py-2.5 bg-[#0f1117] border border-[#2d3748] rounded-lg text-white focus:outline-none focus:border-indigo-500 transition" placeholder="Workspace name" />
              <input type="text" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#0f1117] border border-[#2d3748] rounded-lg text-white focus:outline-none focus:border-indigo-500 transition" placeholder="Description (optional)" />
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowCreate(false)} className="flex-1 py-2.5 border border-[#2d3748] rounded-lg text-slate-400 hover:text-white transition">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium transition">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showJoin && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="w-full max-w-md bg-[#1a1d27] rounded-2xl p-6 border border-[#2d3748]">
            <h3 className="text-lg font-semibold mb-4">Join Workspace</h3>
            {error && <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">{error}</div>}
            <form onSubmit={handleJoin} className="space-y-4">
              <input type="text" value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} required
                className="w-full px-4 py-2.5 bg-[#0f1117] border border-[#2d3748] rounded-lg text-white focus:outline-none focus:border-indigo-500 transition font-mono text-sm" placeholder="Paste invite code" />
              <div className="flex gap-3">
                <button type="button" onClick={() => { setShowJoin(false); setError(""); }} className="flex-1 py-2.5 border border-[#2d3748] rounded-lg text-slate-400 hover:text-white transition">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium transition">Join</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
