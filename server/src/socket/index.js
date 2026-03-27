import { Server } from "socket.io";
import { verifyToken } from "../config/jwt.js";
import { setUserOnline, setUserOffline } from "./presence.js";

export const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: { origin: "*", methods: ["GET", "POST"] },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error("No token provided"));
    try {
      const decoded = verifyToken(token);
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.user;
    console.log(`User connected: ${user.username}`);

    setUserOnline(user.id, socket.id);
    io.emit("user_online", { userId: user.id });

    socket.on("join_workspace", (workspaceId) => {
      socket.join(`workspace:${workspaceId}`);
      console.log(`${user.username} joined workspace:${workspaceId}`);
    });

    socket.on("join_channel", (channelId) => {
      socket.join(`channel:${channelId}`);
      console.log(`${user.username} joined channel:${channelId}`);
    });

    socket.on("send_message", (message) => {
      io.to(`channel:${message.channelId}`).emit("new_message", message);
    });

    socket.on("delete_message", ({ messageId, channelId }) => {
      io.to(`channel:${channelId}`).emit("message_deleted", { messageId });
    });

    socket.on("reaction_updated", ({ messageId, channelId, reactions }) => {
      io.to(`channel:${channelId}`).emit("reaction_updated", { messageId, reactions });
    });

    socket.on("typing_start", ({ channelId }) => {
      socket.to(`channel:${channelId}`).emit("user_typing", {
        userId: user.id,
        username: user.username,
        typing: true,
      });
    });

    socket.on("typing_stop", ({ channelId }) => {
      socket.to(`channel:${channelId}`).emit("user_typing", {
        userId: user.id,
        username: user.username,
        typing: false,
      });
    });

    // Channel call signaling
    socket.on("call_join", ({ channelId }) => {
      socket.to(`channel:${channelId}`).emit("call_user_joined", {
        userId: user.id,
        username: user.username,
        socketId: socket.id,
      });
      console.log(`${user.username} joined call in channel:${channelId}`);
    });

    socket.on("call_leave", ({ channelId }) => {
      socket.to(`channel:${channelId}`).emit("call_user_left", {
        userId: user.id,
        username: user.username,
      });
    });

    socket.on("call_offer", ({ offer, toSocketId }) => {
      io.to(toSocketId).emit("call_offer", {
        offer,
        fromSocketId: socket.id,
        username: user.username,
        userId: user.id,
      });
    });

    socket.on("call_answer", ({ answer, toSocketId }) => {
      io.to(toSocketId).emit("call_answer", {
        answer,
        fromSocketId: socket.id,
      });
    });

    socket.on("call_ice_candidate", ({ candidate, toSocketId }) => {
      io.to(toSocketId).emit("call_ice_candidate", {
        candidate,
        fromSocketId: socket.id,
      });
    });

    // DM messaging
    socket.on("dm_send", ({ toUserId, message }) => {
      const targetSocket = [...io.sockets.sockets.values()].find(
        (s) => s.user?.id === toUserId
      );
      if (targetSocket) {
        targetSocket.emit("dm_new_message", message);
      }
    });

    // DM calling
    socket.on("dm_call_offer", ({ offer, toUserId }) => {
      const targetSocket = [...io.sockets.sockets.values()].find(
        (s) => s.user?.id === toUserId
      );
      if (targetSocket) {
        targetSocket.emit("dm_call_offer", {
          offer,
          fromSocketId: socket.id,
          fromUserId: user.id,
          fromUsername: user.username,
        });
      }
    });

    socket.on("dm_call_answer", ({ answer, toSocketId }) => {
      io.to(toSocketId).emit("dm_call_answer", {
        answer,
        fromSocketId: socket.id,
      });
    });

    socket.on("dm_call_ice_candidate", ({ candidate, toSocketId }) => {
      io.to(toSocketId).emit("dm_call_ice_candidate", {
        candidate,
        fromSocketId: socket.id,
      });
    });

    socket.on("dm_call_end", ({ toUserId }) => {
      const targetSocket = [...io.sockets.sockets.values()].find(
        (s) => s.user?.id === toUserId
      );
      if (targetSocket) {
        targetSocket.emit("dm_call_ended", { fromUserId: user.id });
      }
    });

    // Friend requests
    socket.on("friend_request_sent", ({ toUserId, request }) => {
      const targetSocket = [...io.sockets.sockets.values()].find(
        (s) => s.user?.id === toUserId
      );
      if (targetSocket) {
        targetSocket.emit("friend_request_received", request);
      }
    });

    socket.on("friend_request_accepted", ({ toUserId }) => {
      const targetSocket = [...io.sockets.sockets.values()].find(
        (s) => s.user?.id === toUserId
      );
      if (targetSocket) {
        targetSocket.emit("friend_accepted", {
          userId: user.id,
          username: user.username,
        });
      }
    });

    socket.on("disconnect", () => {
      console.log(`User disconnected: ${user.username}`);
      setUserOffline(user.id);
      io.emit("user_offline", { userId: user.id });
    });
  });

  return io;
};