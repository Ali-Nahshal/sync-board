const { api, withIp, register } = require("./helpers");

const idOf = (doc) => doc?.id ?? doc?._id?.toString();

const createBoard = (agent, title = "Test board") =>
  withIp(agent.post("/api/boards")).send({ title });

describe("boards", () => {
  test("creates a board and lists it for the owner", async () => {
    const { agent, res: reg } = await register({ email: "owner-a@test.com" });
    const owner = reg.body;

    const created = await createBoard(agent, "My board");
    expect(created.status).toBe(201);
    expect(created.body.title).toBe("My board");
    expect(idOf(created.body)).toBeDefined();
    expect(created.body.owner).toBe(owner.id);
    expect(created.body.columns).toHaveLength(3);

    const list = await withIp(agent.get("/api/boards"));
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].title).toBe("My board");
  });

  test("user B cannot read, write, or delete user A's board", async () => {
    const { agent: a } = await register({ email: "a-owner@test.com" });
    const { agent: b } = await register({ email: "b-outsider@test.com" });

    const created = await createBoard(a, "Private");
    const boardId = idOf(created.body);
    const columnId = idOf(created.body.columns[0]);

    const read = await withIp(b.get(`/api/boards/${boardId}`));
    expect(read.status).toBe(403);

    const write = await withIp(
      b.post(`/api/boards/${boardId}/columns/${columnId}/tasks`),
    ).send({ content: "nope", priority: "high" });
    expect(write.status).toBe(403);

    const del = await withIp(b.delete(`/api/boards/${boardId}`));
    expect(del.status).toBe(403);
  });

  test("viewer can read but cannot write", async () => {
    const { agent: owner } = await register({ email: "owner-v@test.com" });
    const { agent: viewer, payload: viewerPayload } = await register({
      email: "viewer@test.com",
    });

    const created = await createBoard(owner, "Shared");
    const boardId = idOf(created.body);
    const columnId = idOf(created.body.columns[0]);

    const invite = await withIp(
      owner.post(`/api/boards/${boardId}/members`),
    ).send({ email: viewerPayload.email, role: "viewer" });
    expect(invite.status).toBe(201);

    const read = await withIp(viewer.get(`/api/boards/${boardId}`));
    expect(read.status).toBe(200);

    const write = await withIp(
      viewer.post(`/api/boards/${boardId}/columns/${columnId}/tasks`),
    ).send({ content: "should fail", priority: "low" });
    expect(write.status).toBe(403);
  });

  test("board create -> column -> task add/edit/delete", async () => {
    const { agent } = await register({ email: "crud@test.com" });

    const created = await createBoard(agent, "CRUD board");
    expect(created.status).toBe(201);
    const boardId = idOf(created.body);

    const colRes = await withIp(
      agent.post(`/api/boards/${boardId}/columns`),
    ).send({ title: "Backlog" });
    expect(colRes.status).toBe(201);
    const columnId = idOf(colRes.body);
    expect(columnId).toBeDefined();

    const taskRes = await withIp(
      agent.post(`/api/boards/${boardId}/columns/${columnId}/tasks`),
    ).send({ content: "Ship tests", priority: "high" });
    expect(taskRes.status).toBe(201);

    const boardAfterAdd = taskRes.body;
    const column = boardAfterAdd.columns.find((c) => idOf(c) === columnId);
    expect(column.tasks).toHaveLength(1);
    expect(column.tasks[0].content).toBe("Ship tests");
    expect(column.tasks[0].priority).toBe("high");
    const taskId = idOf(column.tasks[0]);

    const editRes = await withIp(
      agent.patch(`/api/boards/${boardId}/columns/${columnId}/tasks/${taskId}`),
    ).send({ content: "Ship more tests", priority: "low" });
    expect(editRes.status).toBe(200);

    const editedColumn = editRes.body.columns.find((c) => idOf(c) === columnId);
    expect(editedColumn.tasks[0].content).toBe("Ship more tests");
    expect(editedColumn.tasks[0].priority).toBe("low");

    const delRes = await withIp(
      agent.delete(
        `/api/boards/${boardId}/columns/${columnId}/tasks/${taskId}`,
      ),
    );
    expect(delRes.status).toBe(204);

    const afterDelete = await withIp(agent.get(`/api/boards/${boardId}`));
    const colAfter = afterDelete.body.columns.find((c) => idOf(c) === columnId);
    expect(colAfter.tasks).toHaveLength(0);
  });

  test("malformed id and empty title return 400", async () => {
    const { agent } = await register({ email: "validation@test.com" });

    const badId = await withIp(agent.get("/api/boards/not-an-id"));
    expect(badId.status).toBe(400);
    expect(badId.body.error).toBeDefined();

    const emptyTitle = await withIp(agent.post("/api/boards")).send({
      title: "",
    });
    expect(emptyTitle.status).toBe(400);
    expect(emptyTitle.body.error).toBeDefined();
  });
});
