import { useNavigate, useParams } from "react-router-dom";
import { useState } from "react";
import api from "../../api/axios.js";

const ChannelList = ({ channels, setChannels }) => {
  const { workspaceId, channelId } = useParams();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/channels", { name, workspaceId });
      setChannels([...channels, res.data.data]);
      setShowCreate(false);
      setName("");
    } catch (err) { console.error(err); }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-2 mb-1">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Channels</span>
        <button onClick={() => setShowCreate(true)} className="text-slate-500 hover:text-white text-lg leading-none transition">+</button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-0.5">
        {channels.map((ch) => (
          <button key={ch.id} onClick={() => navigate(`/chat/${workspaceId}/${ch.id}`)}
            className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition flex items-center gap-2 ${
              ch.id === channelId ? "bg-indigo-600/20 text-indigo-300" : "text-slate-400 hover:bg-[#2d3748]/50 hover:text-white"
            }`}>
            <span className="text-slate-500">#</span>{ch.name}
          </button>
        ))}
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="w-full max-w-sm bg-[#1a1d27] rounded-2xl p-6 border border-[#2d3748]">
            <h3 className="text-base font-semibold mb-4">New Channel</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
                className="w-full px-4 py-2.5 bg-[#0f1117] border border-[#2d3748] rounded-lg text-white focus:outline-none focus:border-indigo-500 transition"
                placeholder="channel-name" />
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowCreate(false)}
                  className="flex-1 py-2 border border-[#2d3748] rounded-lg text-slate-400 hover:text-white transition text-sm">Cancel</button>
                <button type="submit"
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChannelList;
