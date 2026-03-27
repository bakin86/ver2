const onlineUsers = new Map();

export const setUserOnline = (userId, socketId) => {
  onlineUsers.set(userId, socketId);
};

export const setUserOffline = (userId) => {
  onlineUsers.delete(userId);
};

export const isUserOnline = (userId) => {
  return onlineUsers.has(userId);
};

export const getOnlineUsers = () => {
  return Array.from(onlineUsers.keys());
};

export { onlineUsers };
