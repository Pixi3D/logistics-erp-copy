import { getAPICall, postAPICall, BASE_URL } from "../axiosMethodCalls";

const get_token = () => localStorage.getItem("token") || null;

export const getAllBillings = async () => {
  try {
    const response = await getAPICall(`${BASE_URL}/contract_billings/get`);
    return { data: response.data };
  } catch (error) { return { error: error.response }; }
};

export const searchBillings = async (filters = {}) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contract_billings/get`, { ...filters });
    return { data: response.data };
  } catch (error) { return { error: error.response }; }
};

export const getBillingDetails = async (billing_id) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contract_billings/get`, { billing_id });
    return { data: response.data };
  } catch (error) { return { error: error.response }; }
};

export const createBilling = async (data) => {
  try {
    const response = await postAPICall(`${BASE_URL}/contract_billings/create`, {
      ...data,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const updateBilling = async (data) => {
  try {
    const response = await postAPICall(`${BASE_URL}/contract_billings/update`, {
      ...data,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const deleteBilling = async (billing_id) => {
  try {
    const response = await postAPICall(`${BASE_URL}/contract_billings/delete`, {
      billing_id,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const getUnbilledCycles = async (contract_id) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contract_billings/get_unbilled_cycles`, {
      contract_id,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const getContractsWithUnbilled = async (customer_id) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contract_billings/get_contracts_with_unbilled`, {
      customer_id,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const createBatchBilling = async (data) => {
  try {
    const response = await postAPICall(`${BASE_URL}/contract_billings/create_batch`, {
      ...data,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const getBillingSuggestions = async (keyword) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contract_billings/get_suggestions`, {
      keyword,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const getBillingByNumber = async (billing_number) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contract_billings/get_by_billing_number`, {
      billing_number,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const previewBillingTrips = async (contract_id, period_start, period_end) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contract_billings/preview`, {
      contract_id,
      period_start,
      period_end,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};
