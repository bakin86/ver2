import prisma from "../lib/prisma.js";

export const sendMessage = async (req, res, next) => {
  try {
    const { channelId } = req.params;
    const { content, fileUrl, fileType } = req.body;
    const userId = req.user.id;

    if (!content && !fileUrl) {
      return res.status(400).json({ ok: false, message: "Message must have content or a file" });
    }

    if (content && content.length > 2000) {
      return res.status(400).json({ ok: false, message: "Message too long (max 2000 chars)" });
    }

    const channel = await prisma.channel.findUnique({ where: { id: channelId } });

    if (!channel) {
      return res.status(404).json({ ok: false, message: "Channel not found" });
    }

    const message = await prisma.message.create({
      data: {
        content: content?.trim() || "",
        fileUrl: fileUrl || null,
        fileType: fileType || null,
        user: { connect: { id: userId } },
        channel: { connect: { id: channelId } },
      },
      include: {
        user: { select: { id: true, username: true, avatar: true } },
        reactions: {
          include: { user: { select: { id: true, username: true } } },
        },
      },
    });

    res.status(201).json({ ok: true, message: "Message sent", data: message });
  } catch (err) {
    next(err);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const { channelId } = req.params;
    const { cursor, limit = 30 } = req.query;

    const messages = await prisma.message.findMany({
      where: { channelId, deleted: false },
      include: {
        user: { select: { id: true, username: true, avatar: true } },
        reactions: {
          include: { user: { select: { id: true, username: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
      take: parseInt(limit),
      ...(cursor && { skip: 1, cursor: { id: cursor } }),
    });

    res.json({ ok: true, message: "Messages fetched", data: messages.reverse() });
  } catch (err) {
    next(err);
  }
};

export const deleteMessage = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;

    const message = await prisma.message.findUnique({ where: { id: messageId } });

    if (!message) {
      return res.status(404).json({ ok: false, message: "Message not found" });
    }

    if (message.userId !== userId) {
      return res.status(403).json({ ok: false, message: "You can only delete your own messages" });
    }

    await prisma.message.update({
      where: { id: messageId },
      data: { deleted: true },
    });

    res.json({ ok: true, message: "Message deleted", data: null });
  } catch (err) {
    next(err);
  }
};
