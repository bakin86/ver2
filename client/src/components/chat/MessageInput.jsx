import { useState, useRef, useEffect } from "react";
import api from "../../api/axios.js";
import Picker from "@emoji-mart/react";
import data from "@emoji-mart/data";

const MessageInput = ({ onSend, onTyping, channelName }) => {
  const [content, setContent] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const fileInputRef = useRef(null);
  const typingTimeout = useRef(null);
  const isTyping = useRef(false);
  const pickerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleEmojiSelect = (emoji) => {
    setContent((prev) => prev + emoji.native);
    setShowEmojiPicker(false);
  };

  const handleChange = (e) => {
    setContent(e.target.value);
    if (!isTyping.current) { isTyping.current = true; onTyping(true); }
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => { isTyping.current = false; onTyping(false); }, 1500);
  };

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;
    setFile(selected);
    if (selected.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target.result);
      reader.readAsDataURL(selected);
    } else {
      setPreview(null);
    }
  };

  const removeFile = () => {
    setFile(null); setPreview(null);
    fileInputRef.current.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && !file) return;
    try {
      setUploading(true);
      let fileUrl = null, fileType = null;
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        const uploadRes = await api.post("/upload", formData, { headers: { "Content-Type": "multipart/form-data" } });
        fileUrl = uploadRes.data.data.fileUrl;
        fileType = uploadRes.data.data.fileType;
      }
      onSend(content.trim(), fileUrl, fileType);
      setContent(""); setFile(null); setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      clearTimeout(typingTimeout.current);
      isTyping.current = false; onTyping(false);
    } catch (err) {
      console.error("Upload failed", err);
    } finally {
      setUploading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(e); }
  };

  useEffect(() => { return () => clearTimeout(typingTimeout.current); }, []);

  return (
    <div className="px-6 py-4 bg-[#13161f] border-t border-[#2d3748]">
      {file && (
        <div className="mb-3 flex items-center gap-3 p-3 bg-[#0f1117] border border-[#2d3748] rounded-xl">
          {preview ? (
            <img src={preview} alt="preview" className="w-16 h-16 object-cover rounded-lg" />
          ) : (
            <div className="w-16 h-16 bg-[#2d3748] rounded-lg flex items-center justify-center text-slate-400 text-xs text-center px-1">
              {file.name.split(".").pop().toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm text-white truncate">{file.name}</p>
            <p className="text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB</p>
          </div>
          <button onClick={removeFile} className="text-slate-500 hover:text-red-400 transition text-lg">✕</button>
        </div>
      )}

      {showEmojiPicker && (
        <div ref={pickerRef} className="absolute bottom-24 left-6 z-50">
          <Picker data={data} onEmojiSelect={handleEmojiSelect} theme="dark" previewPosition="none" skinTonePosition="none" />
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-3">
        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*,.pdf,.txt" />
        <button type="button" onClick={() => fileInputRef.current.click()}
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#0f1117] border border-[#2d3748] hover:border-indigo-500 text-slate-400 hover:text-indigo-400 transition flex-shrink-0">
          📎
        </button>
        <button type="button" onClick={() => setShowEmojiPicker((prev) => !prev)}
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-[#0f1117] border border-[#2d3748] hover:border-indigo-500 text-slate-400 hover:text-indigo-400 transition flex-shrink-0">
          😊
        </button>
        <input type="text" value={content} onChange={handleChange} onKeyDown={handleKeyDown}
          placeholder={`Message #${channelName || "channel"}`}
          className="flex-1 px-4 py-2.5 bg-[#0f1117] border border-[#2d3748] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition text-sm" />
        <button type="submit" disabled={(!content.trim() && !file) || uploading}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white text-sm font-medium transition disabled:opacity-40 disabled:cursor-not-allowed">
          {uploading ? "..." : "Send"}
        </button>
      </form>
    </div>
  );
};

export default MessageInput;
