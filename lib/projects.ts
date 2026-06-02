import { prisma } from "@/lib/prisma";
import { DEMO_USER_ID } from "@/lib/credits";

export async function saveTaskAsProject({
  userId = DEMO_USER_ID,
  taskId,
  title,
}: {
  userId?: string;
  taskId: string;
  title?: string;
}) {
  const task = await prisma.generationTask.findFirst({
    where: {
      id: taskId,
      userId,
      status: "COMPLETED",
    },
    include: {
      model: true,
    },
  });

  if (!task) {
    throw new Error("COMPLETED_TASK_NOT_FOUND");
  }

  const output = task.output as { outputText?: string; body?: string; outputUrl?: string; title?: string } | null;
  const projectTitle = title?.trim() || output?.title || `${task.model.name} 项目`;
  const description = output?.outputText || output?.body || task.model.description || "";

  return prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        userId,
        title: projectTitle,
        description: description.slice(0, 500),
        type: task.model.type,
        coverImage: output?.outputUrl,
      },
    });

    const updatedTask = await tx.generationTask.update({
      where: { id: task.id },
      data: { projectId: project.id },
    });

    await tx.asset.updateMany({
      where: {
        userId,
        taskId: task.id,
        projectId: null,
      },
      data: {
        projectId: project.id,
      },
    });

    return {
      project,
      task: updatedTask,
    };
  });
}

export async function listProjects(userId = DEMO_USER_ID) {
  return prisma.project.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      tasks: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          model: true,
        },
      },
      assets: {
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function getProjectById(projectId: string, userId = DEMO_USER_ID) {
  return prisma.project.findFirst({
    where: {
      id: projectId,
      userId,
    },
    include: {
      tasks: {
        orderBy: { createdAt: "desc" },
        include: {
          model: true,
          assets: {
            orderBy: { createdAt: "desc" },
          },
          transactions: {
            orderBy: { createdAt: "desc" },
          },
        },
      },
      assets: {
        orderBy: { createdAt: "desc" },
        include: {
          task: {
            include: {
              model: true,
            },
          },
        },
      },
    },
  });
}
