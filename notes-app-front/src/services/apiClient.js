const axios = require("axios");

const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:3000";

async function request(req, res, method, path, data) {
  const headers = {};
  if (req?.headers?.cookie) {
    headers.cookie = req.headers.cookie;
  }

  const response = await axios({
    method,
    url: `${API_BASE_URL}${path}`,
    data,
    headers,
    validateStatus: () => true
  });

  const setCookie = response.headers["set-cookie"];
  if (setCookie && res) {
    res.setHeader("set-cookie", setCookie);
  }

  return response;
}

module.exports = { request };
