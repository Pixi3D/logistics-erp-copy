import axios from "axios";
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

async function compress_image(file, max_width = 1200, quality = 0.7) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale  = Math.min(1, max_width / img.width);
        canvas.width  = img.width  * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => resolve(new File([blob], file.name, { type: "image/jpeg" })),
          "image/jpeg",
          quality
        );
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export const createDeposit = async (data, attachment = null) => {
  try {
    const form_data = new FormData();
    form_data.append("token", get_token());
    form_data.append("bank_id",      data.bank_id);
    form_data.append("deposit_date", data.deposit_date);
    form_data.append("remarks",      data.remarks || "");
    data.payment_ids.forEach((id) => form_data.append("payment_ids[]", id));

    if (attachment) {
      const is_image = attachment.type.startsWith("image/");
      const file_to_upload = is_image
        ? await compress_image(attachment)
        : attachment;
      form_data.append("attachment", file_to_upload, file_to_upload.name);
    }

    const response = await axios.post(`${BASE_URL}/cash_deposits/create`, form_data, {
      headers: {
        "api-key":  "logistics-erp-api-key",
        "user-key": localStorage.getItem("user_id") || null,
      },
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

export const getDepositAttachments = async (deposit_id) => {
  try {
    const response = await getAPICall(`${BASE_URL}/cash_deposits/get_attachments`, {
      token: get_token(),
      deposit_id,
    });
    return { data: response.data };
  } catch (error) {
    return { error: error.response };
  }
};

export const downloadDepositAttachment = (file_path, file_name) => {
  const url = `${BASE_URL}/cash_deposits/download_attachment?token=${get_token()}&file_path=${encodeURIComponent(file_path)}&file_name=${encodeURIComponent(file_name)}`;
  window.open(url, "_blank");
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