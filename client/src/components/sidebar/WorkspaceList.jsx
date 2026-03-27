import { useNavigate, useParams } from "react-router-dom";
import api from "../../api/axios.js";

const WorkspaceList = ({ workspaces }) => {
  const { workspaceId } = useParams();
  const navigate = useNavigate();

  const handleSwitch = async (wsId) => {
    try {
      const res = await api.get(`/channels/workspace/${wsId}`);
      const channels = res.data.data || [];
      if (channels.length > 0) navigate(`/chat/${wsId}/${channels[0].id}`);
    } catch (err) { console.error(err); }
  };

  return (
    <div className="flex flex-col items-center gap-2 py-3">
      {workspaces.map((ws) => (
        <button key={ws.id} onClick={() => handleSwitch(ws.id)} title={ws.name}
          className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-base transition ${
            ws.id === workspaceId ? "bg-indigo-600 rounded-2xl" : "bg-[#2d3748] hover:bg-indigo-600 hover:rounded-2xl"
          }`}>
          {ws.name[0].toUpperCase()}
        </button>
      ))}
    </div>
  );
};

export default WorkspaceList;
