import { getAPICall, postAPICall, BASE_URL } from "../axiosMethodCalls";

const get_token = () => localStorage.getItem("token") || null;

export const getUndepositedPayments = async () => {
  try {
    const response = await getAPICall(`${BASE_URL}/cash_deposits/get_undeposited`, {
      token: get_token(),
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const getAllDeposits = async () => {
  try {
    const response = await getAPICall(`${BASE_URL}/cash_deposits/get_all`, {
      token: get_token(),
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const createDeposit = async (data) => {
  try {
    const response = await postAPICall(`${BASE_URL}/cash_deposits/create`, {
      token: get_token(),
      ...data,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const getDepositDetails = async (deposit_id) => {
  try {
    const response = await getAPICall(`${BASE_URL}/cash_deposits/get_details`, {
      token: get_token(),
      deposit_id,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const searchDeposits = async (filters) => {
  try {
    const response = await getAPICall(`${BASE_URL}/cash_deposits/search`, {
      token: get_token(),
      ...filters,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const deleteDeposit = async (deposit_id) => {
  try {
    const response = await postAPICall(`${BASE_URL}/cash_deposits/delete`, {
      token: get_token(),
      deposit_id,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};