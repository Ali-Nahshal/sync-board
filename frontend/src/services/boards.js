import api from "./api";

const baseUrl = "/boards";

const getAll = async () => {
  const response = await api.get(baseUrl);
  return response.data;
};

const getById = async (id) => {
  const response = await api.get(`${baseUrl}/${id}`);
  return response.data;
};

const addTask = async (boardId, columnId, taskData) => {
  const response = await api.post(
    `${baseUrl}/${boardId}/columns/${columnId}/tasks`,
    taskData,
  );
  return response.data;
};

const updateTask = async (boardId, columnId, taskId, taskData) => {
  const response = await api.patch(
    `${baseUrl}/${boardId}/columns/${columnId}/tasks/${taskId}`,
    taskData,
  );
  return response.data;
};

const deleteTask = async (boardId, columnId, taskId) => {
  await api.delete(`${baseUrl}/${boardId}/columns/${columnId}/tasks/${taskId}`);
};

const addColumn = async (boardId, title) => {
  const response = await api.post(`${baseUrl}/${boardId}/columns`, { title });
  return response.data;
};

const renameColumn = async (boardId, columnId, title) => {
  const response = await api.patch(
    `${baseUrl}/${boardId}/columns/${columnId}`,
    { title },
  );
  return response.data;
};

const deleteColumn = async (boardId, columnId) => {
  await api.delete(`${baseUrl}/${boardId}/columns/${columnId}`);
};

const getMembers = async (boardId) => {
  const response = await api.get(`${baseUrl}/${boardId}/members`);
  return response.data;
};

const addMember = async (boardId, email, role) => {
  const response = await api.post(`${baseUrl}/${boardId}/members`, {
    email,
    role,
  });
  return response.data;
};

const removeMember = async (boardId, userId) => {
  await api.delete(`${baseUrl}/${boardId}/members/${userId}`);
};

const create = async (title) => {
  const response = await api.post(baseUrl, { title });
  return response.data;
};

const rename = async (boardId, title) => {
  const response = await api.patch(`${baseUrl}/${boardId}`, { title });
  return response.data;
};

const remove = async (id) => {
  const response = await api.delete(`${baseUrl}/${id}`);
  return response.data;
};

export default {
  getAll,
  getById,
  addTask,
  updateTask,
  deleteTask,
  addColumn,
  renameColumn,
  deleteColumn,
  getMembers,
  addMember,
  removeMember,
  create,
  rename,
  delete: remove,
};
