import axios from "axios";
import toast from "react-hot-toast";
import { refreshPage } from "../Utils/Common";

export const BASE_URL = process.env.REACT_APP_API_URL || "http://localhost/logistics-erp-api/public";

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.clear();
      toast.error("Unauthorized. Logging you out...");
      setTimeout(() => {
        window.location.href = "/";
        refreshPage();
      }, 1000);
    }
    return Promise.reject(error);
  }
);

const get_token   = () => localStorage.getItem("token") || null;
const get_user_id = () => localStorage.getItem("user_id") || null;

const get_config = () => ({
  "API-KEY": "logistics-erp-api-key",
  "Content-Type": "application/json",
});

const is_public = (url) => url.includes("/login") || url.includes("/logout");

export const getAPICall = (url, data) => {
  const params = is_public(url) ? data : { ...data, requester: get_user_id(), token: get_token() };
  return axios.get(url, { headers: get_config(), params });
};

export const postAPICall = (url, data) => {
  const payload = is_public(url) ? data : { ...data, requester: get_user_id(), token: get_token() };
  return axios.post(url, payload, { headers: get_config() });
};

export const putAPICall = (url, data) => {
  const payload = is_public(url) ? data : { ...data, requester: get_user_id(), token: get_token() };
  return axios.put(url, payload, { headers: get_config() });
};

export const deleteAPICall = (url) => {
  const payload = is_public(url) ? {} : { requester: get_user_id(), token: get_token() };
  return axios.delete(url, { headers: get_config(), data: payload });
};