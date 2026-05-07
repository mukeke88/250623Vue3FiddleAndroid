
const api = {
  get() {
    return Promise.resolve({ data: null });
  },
  post(_url, data) {
    return Promise.resolve({ data });
  }
};

export default api
