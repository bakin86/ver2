import prisma from "../lib/prisma.js";

export const createWorkspace = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    const userId = req.user.id;

    if (!name) {
      return res.status(400).json({ ok: false, message: "Workspace name is required" });
    }

    const workspace = await prisma.workspace.create({
      data: {
        name,
        description,
        members: {
          create: { userId, role: "OWNER" },
        },
      },
    });

    await prisma.channel.create({
      data: { name: "general", workspaceId: workspace.id },
    });

    res.status(201).json({ ok: true, message: "Workspace created", data: workspace });
  } catch (err) {
    next(err);
  }
};

export const getMyWorkspaces = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const memberships = await prisma.workspaceMember.findMany({
      where: { userId },
      include: { workspace: true },
    });

    const workspaces = memberships.map((m) => m.workspace);

    res.json({ ok: true, message: "Workspaces fetched", data: workspaces });
  } catch (err) {
    next(err);
  }
};

export const joinWorkspace = async (req, res, next) => {
  try {
    const { inviteCode } = req.body;
    const userId = req.user.id;

    if (!inviteCode) {
      return res.status(400).json({ ok: false, message: "Invite code is required" });
    }

    const workspace = await prisma.workspace.findUnique({ where: { inviteCode } });

    if (!workspace) {
      return res.status(404).json({ ok: false, message: "Invalid invite code" });
    }

    const existing = await prisma.workspaceMember.findUnique({
      where: { userId_workspaceId: { userId, workspaceId: workspace.id } },
    });

    if (existing) {
      return res.status(409).json({ ok: false, message: "You are already a member" });
    }

    await prisma.workspaceMember.create({
      data: { userId, workspaceId: workspace.id, role: "MEMBER" },
    });

    res.json({ ok: true, message: "Joined workspace", data: workspace });
  } catch (err) {
    next(err);
  }
};
