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

const addColumn = async (boardId, title) => {
  const response = await api.post(`${baseUrl}/${boardId}/columns`, { title });
  return response.data;
};

const create = async (title) => {
  const response = await api.post(baseUrl, { title });
  return response.data;
};

const deleteTask = async (boardId, columnId, taskId) => {
  await api.delete(`${baseUrl}/${boardId}/columns/${columnId}/tasks/${taskId}`);
};

const remove = async (id) => {
  const response = await api.delete(`${baseUrl}/${id}`);
  return response.data;
};

export default {
  getAll,
  getById,
  addTask,
  addColumn,
  create,
  deleteTask,
  delete: remove,
};
