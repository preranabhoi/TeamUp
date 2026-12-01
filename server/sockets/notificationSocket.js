/**
 * Join the authenticated user to their personal notification room (`user:<userId>`).
 */
export const registerNotificationSocket = (_io, socket) => {
  const userRoom = `user:${socket.userId}`;
  socket.join(userRoom);
};
