import React, { useState, useEffect } from "react";
import { Col, Row } from "react-bootstrap";
import { Modal } from "react-bootstrap";
import Navbar from "../../Components/Navbar/Navbar";
import Table from "../../Components/TableTemplate/Table";
import toast from "react-hot-toast";
import { toastStyle } from "../../Helpers/Utils/Common";
import { getAllBanks, createBank, updateBank, deleteBank } from "../../Helpers/apiCalls/Finance/bankApi";
import "../Manage/Manage.css";

const fmt = (val) =>
  `₱ ${parseFloat(val || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

const empty_form = {
  bank_name: "",
  account_name: "",
  account_number: "",
  beginning_bal: "",
};

export default function Banks() {
  const [inactive, set_inactive] = useState(false);
  const [is_loading, set_is_loading] = useState(false);
  const [is_clicked, set_is_clicked] = useState(false);
  const [bank_data, set_bank_data] = useState([]);

  // modals
  const [show_add, set_show_add] = useState(false);
  const [show_edit, set_show_edit] = useState(false);
  const [show_delete, set_show_delete] = useState(false);
  const [selected_bank, set_selected_bank] = useState(null);

  // form
  const [form, set_form] = useState({ ...empty_form });
  const [is_error, set_is_error] = useState({});

  function handle_change(e) {
    const { name, value } = e.target;
    set_form((prev) => ({ ...prev, [name]: value }));
  }

  function validate() {
    const errors = {};
    if (!form.bank_name) errors.bank_name = true;
    if (!form.account_name) errors.account_name = true;
    if (form.account_number && !/^\d+$/.test(form.account_number)) {
      errors.account_number = "Account number must contain numbers only";
    }
    if (form.account_number && form.account_number.length > 20) {
      errors.account_number = "Account number must be at most 20 digits";
    }
    if (!form.beginning_bal && form.beginning_bal !== 0) {
      errors.beginning_bal = "Beginning balance is required";
    } else if (form.beginning_bal && !/^\d+(\.\d{1,2})?$/.test(form.beginning_bal)) {
      errors.beginning_bal = "Must be a valid number (up to 2 decimal places)";
    }
    set_is_error(errors);
    return Object.keys(errors).length === 0;
  }

  async function fetch_banks() {
    set_is_loading(true);
    const res = await getAllBanks();
    if (res.data && res.data.data) {
      set_bank_data(res.data.data);
    } else {
      set_bank_data([]);
    }
    set_is_loading(false);
  }

  async function handle_create() {
    if (!validate()) {
      toast.error("Please fill in all required fields.", { style: toastStyle() });
      return;
    }
    set_is_clicked(true);
    const res = await createBank(form);
    if (res.data && res.data.status === "success") {
      toast.success("Bank added successfully!", { style: toastStyle() });
      set_show_add(false);
      set_form({ ...empty_form });
      fetch_banks();
    } else {
      toast.error("Failed to add bank.", { style: toastStyle() });
    }
    set_is_clicked(false);
  }

  async function handle_update() {
    if (!validate()) {
      toast.error("Please fill in all required fields.", { style: toastStyle() });
      return;
    }
    set_is_clicked(true);
    const res = await updateBank({ ...form, bank_id: selected_bank.id });
    if (res.data && res.data.status === "success") {
      toast.success("Bank updated successfully!", { style: toastStyle() });
      set_show_edit(false);
      set_form({ ...empty_form });
      fetch_banks();
    } else {
      toast.error("Failed to update bank.", { style: toastStyle() });
    }
    set_is_clicked(false);
  }

  async function handle_delete() {
    set_is_clicked(true);
    const res = await deleteBank(selected_bank.id);
    if (res.data && res.data.status === "success") {
      toast.success("Bank deleted successfully!", { style: toastStyle() });
      set_show_delete(false);
      fetch_banks();
    } else {
      toast.error("Failed to delete bank.", { style: toastStyle() });
    }
    set_is_clicked(false);
  }

  function render_actions(row) {
    return (
      <div className="d-flex gap-2">
        <button
          type="button"
          className="edit-btn"
          onClick={(e) => {
            e.stopPropagation();
            set_selected_bank(row);
            set_form({
              bank_name:     row.bank_name,
              account_name:  row.account_name,
              account_number: row.account_number,
              beginning_bal: row.beginning_bal,
            });
            set_is_error({});
            set_show_edit(true);
          }}
        >
          Edit
        </button>
        <button
          type="button"
          className="cancel-btn"
          onClick={(e) => {
            e.stopPropagation();
            set_selected_bank(row);
            set_show_delete(true);
          }}
        >
          Delete
        </button>
      </div>
    );
  }

  useEffect(() => {
    fetch_banks();
  }, []);

  const table_data = bank_data.map((b) => ({
    ...b,
    beginning_bal_display: fmt(b.beginning_bal),
    current_bal_display:   fmt(b.current_bal),
    action_btn:            render_actions(b),
  }));

  return (
    <div>
      <div className="page">
        <Navbar onCollapse={(v) => set_inactive(v)} active={"FINANCE"} />
      </div>
      <div className={`manager-container ${inactive ? "inactive" : "active"}`}>

        <Row className="mb-4">
          <Col xs={6}>
            <h1 className="page-title">Banks</h1>
            <p className="page-subtitle">Manage bank accounts for payment deposits</p>
          </Col>
          <Col className="d-flex justify-content-end align-items-center">
            <button
              type="button"
              className="add-btn"
              onClick={() => {
                set_form({ ...empty_form });
                set_is_error({});
                set_show_add(true);
              }}
            >
              Add Bank
            </button>
          </Col>
        </Row>

        <Table
          tableHeaders={["BANK NAME", "ACCOUNT NAME", "ACCOUNT NO.", "BEGINNING BAL", "CURRENT BAL", ""]}
          headerSelector={["bank_name", "account_name", "account_number", "beginning_bal_display", "current_bal_display", "action_btn"]}
          tableData={table_data}
          showLoader={is_loading}
          withActionData={true}
        />

      </div>

      {/* Add Modal */}
      <Modal show={show_add} onHide={() => set_show_add(false)} size="md" centered>
        <Modal.Header closeButton>
          <span className="page-title">Add Bank</span>
        </Modal.Header>
        <Modal.Body className="px-4 py-3">
          <BankForm form={form} handle_change={handle_change} is_error={is_error} />
        </Modal.Body>
        <Modal.Footer>
          <button type="button" className="button-secondary" onClick={() => set_show_add(false)}>Cancel</button>
          <button type="button" className="button-primary" onClick={handle_create} disabled={is_clicked}>
            {is_clicked ? "Saving..." : "Save"}
          </button>
        </Modal.Footer>
      </Modal>

      {/* Edit Modal */}
      <Modal show={show_edit} onHide={() => set_show_edit(false)} size="md" centered>
        <Modal.Header closeButton>
          <span className="page-title">Edit Bank</span>
        </Modal.Header>
        <Modal.Body className="px-4 py-3">
          <BankForm form={form} handle_change={handle_change} is_error={is_error} />
        </Modal.Body>
        <Modal.Footer>
          <button type="button" className="button-secondary" onClick={() => set_show_edit(false)}>Cancel</button>
          <button type="button" className="button-primary" onClick={handle_update} disabled={is_clicked}>
            {is_clicked ? "Saving..." : "Save"}
          </button>
        </Modal.Footer>
      </Modal>

      {/* Delete Modal */}
      <Modal show={show_delete} onHide={() => set_show_delete(false)} size="sm" centered>
        <Modal.Header closeButton>
          <span className="page-title">Delete Bank</span>
        </Modal.Header>
        <Modal.Body className="px-4 py-3">
          <p className="page-subtitle">Are you sure you want to delete <strong>{selected_bank?.bank_name}</strong>? This cannot be undone.</p>
        </Modal.Body>
        <Modal.Footer>
          <button type="button" className="button-secondary" onClick={() => set_show_delete(false)}>Cancel</button>
          <button type="button" className="button-primary" onClick={handle_delete} disabled={is_clicked}>
            {is_clicked ? "Deleting..." : "Delete"}
          </button>
        </Modal.Footer>
      </Modal>

    </div>
  );
}

function BankForm({ form, handle_change, is_error }) {
  return (
    <>
      <div className="field-label">BANK NAME <span className="required-icon">*</span></div>
      <input
        type="text"
        name="bank_name"
        value={form.bank_name}
        onChange={handle_change}
        className="nc-modal-custom-input form-control mb-2"
        style={{ borderColor: is_error.bank_name ? "red" : "" }}
        placeholder="e.g. BDO"
      />
      {is_error.bank_name && <small style={{ color: "red" }}>Bank name is required</small>}

      <div className="field-label mt-2">ACCOUNT NAME <span className="required-icon">*</span></div>
      <input
        type="text"
        name="account_name"
        value={form.account_name}
        onChange={handle_change}
        className="nc-modal-custom-input form-control mb-2"
        style={{ borderColor: is_error.account_name ? "red" : "" }}
        placeholder="e.g. Logistics Corp"
      />
      {is_error.account_name && <small style={{ color: "red" }}>Account name is required</small>}

      <div className="field-label mt-2">ACCOUNT NUMBER</div>
      <input
        type="text"
        name="account_number"
        value={form.account_number}
        onChange={handle_change}
        className="nc-modal-custom-input form-control mb-2"
        style={{ borderColor: is_error.account_number ? "red" : "" }}
        placeholder="e.g. 1234567890"
      />
      {is_error.account_number && <small style={{ color: "red" }}>{is_error.account_number}</small>}

      <div className="field-label mt-2">BEGINNING BALANCE <span className="required-icon">*</span></div>
      <input
        type="number"
        name="beginning_bal"
        value={form.beginning_bal}
        onChange={handle_change}
        className="nc-modal-custom-input form-control mb-2"
        style={{ borderColor: is_error.beginning_bal ? "red" : "" }}
        placeholder="0.00"
      />
      {is_error.beginning_bal && <small style={{ color: "red" }}>{typeof is_error.beginning_bal === "string" ? is_error.beginning_bal : "Beginning balance is required"}</small>}
    </>
  );
}