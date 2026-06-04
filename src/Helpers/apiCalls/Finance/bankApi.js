import { getAPICall, postAPICall, BASE_URL } from "../axiosMethodCalls";

const get_token = () => localStorage.getItem("token") || null;

export const getAllBanks = async () => {
  try {
    const response = await getAPICall(`${BASE_URL}/banks/get_all`, {
      token: get_token(),
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const searchBanks = async (filters = {}) => {
  try {
    const response = await getAPICall(`${BASE_URL}/banks/search`, {
      token: get_token(),
      ...filters,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const createBank = async (data) => {
  try {
    const response = await postAPICall(`${BASE_URL}/banks/create`, {
      token: get_token(),
      ...data,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const updateBank = async (data) => {
  try {
    const response = await postAPICall(`${BASE_URL}/banks/update`, {
      token: get_token(),
      ...data,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const deleteBank = async (bank_id) => {
  try {
    const response = await postAPICall(`${BASE_URL}/banks/delete`, {
      token: get_token(),
      bank_id,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};