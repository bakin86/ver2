const ChatHeader = ({ channel, onlineCount }) => (
  <div className="h-14 border-b border-[#2d3748] flex items-center justify-between px-6 bg-[#13161f]">
    <div className="flex items-center gap-2">
      <span className="text-slate-500 text-lg">#</span>
      <h2 className="font-semibold text-white">{channel?.name || "channel"}</h2>
      {channel?.description && (
        <>
          <span className="text-slate-600 mx-1">|</span>
          <span className="text-slate-400 text-sm">{channel.description}</span>
        </>
      )}
    </div>
    <div className="flex items-center gap-2">
      <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />
      <span className="text-slate-400 text-sm">{onlineCount} online</span>
    </div>
  </div>
);

export default ChatHeader;