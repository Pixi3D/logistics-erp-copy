import { getAPICall, postAPICall, BASE_URL } from "../axiosMethodCalls";

const get_token = () => localStorage.getItem("token") || null;

export const getAllContracts = async () => {
  try {
    const response = await getAPICall(`${BASE_URL}/contracts/get`);
    return { data: response.data };
  } catch (error) { return { error: error.response }; }
};

export const searchContracts = async (filters = {}) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contracts/get`, { ...filters });
    return { data: response.data };
  } catch (error) { return { error: error.response }; }
};

export const getContractDetails = async (contract_id) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contracts/get`, { contract_id });
    return { data: response.data };
  } catch (error) { return { error: error.response }; }
};

export const createContract = async (form, routes = []) => {
  try {
    const response = await postAPICall(`${BASE_URL}/contracts/create`, {
      customer_id: form.customer_id,
      contract_type: form.contract_type,
      date_signed: form.date_signed,
      authorized_representative: form.authorized_representative,
      payment_terms: form.payment_terms,
      monthly_rate: form.monthly_rate,
      included_trips: form.included_trips,
      excess_trip_charge: form.excess_trip_charge,
      rate_per_trip: form.rate_per_trip,
      fuel_price_per_liter: form.fuel_price_per_liter,
      km_per_liter: form.km_per_liter || null,
      date_start: form.start_date,
      date_end: form.end_date,
      remarks: form.remarks,
      routes: routes,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const updateContract = async (form, routes = []) => {
  try {
    const response = await postAPICall(`${BASE_URL}/contracts/update`, {
      contract_id: form.id,
      customer_id: form.customer_id,
      contract_type: form.contract_type,        
      date_signed: form.date_signed,
      authorized_representative: form.authorized_representative,
      payment_terms: form.payment_terms,
      monthly_rate: form.monthly_rate,
      included_trips: form.included_trips,
      excess_trip_charge: form.excess_trip_charge,
      rate_per_trip: form.rate_per_trip,        
      fuel_price_per_liter: form.fuel_price_per_liter,
      km_per_liter: form.km_per_liter || null,
      date_start: form.start_date,
      date_end: form.end_date,
      status: form.status,
      remarks: form.remarks,
      routes: routes,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const deleteContract = async (contract_id) => {
  try {
    const response = await postAPICall(`${BASE_URL}/contracts/delete`, {
      contract_id,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

// Contract Routes
export const getAllContractRoutes = async (contract_id) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contract_routes/index`, {
      contract_id,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const createContractRoute = async (form) => {
  try {
    const response = await postAPICall(`${BASE_URL}/contract_routes/create`, {
      ...form,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const updateContractRoute = async (form) => {
  try {
    const response = await postAPICall(`${BASE_URL}/contract_routes/update`, {
      contract_route_id: form.id,
      ...form,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const deleteContractRoute = async (contract_route_id) => {
  try {
    const response = await postAPICall(`${BASE_URL}/contract_routes/delete`, {

      contract_route_id,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const getContractTripSummary = async (contract_id) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contracts/trip_summary`, {
      contract_id,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const getAuthorizedSignatory = async (customer_id) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contracts/get_authorized_signatory`, {
      customer_id,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const getContractSuggestions = async (keyword) => {
  try {
    const response = await getAPICall(`${BASE_URL}/contracts/get_suggestions`, {
      keyword,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

