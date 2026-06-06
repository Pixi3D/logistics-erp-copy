import React, { useState, useEffect } from "react";
import { Col, Row, Modal } from "react-bootstrap";
import Navbar from "../../Components/Navbar/Navbar";
import Table from "../../Components/TableTemplate/Table";
import toast from "react-hot-toast";
import { toastStyle } from "../../Helpers/Utils/Common";
import {
  getUndepositedPayments,
  getAllDeposits,
  createDeposit,
  deleteDeposit,
  getDepositDetails,
  searchDeposits,
  getDepositAttachments,
  downloadDepositAttachment,
} from "../../Helpers/apiCalls/Finance/cashDepositApi";
import { getAllBanks } from "../../Helpers/apiCalls/Finance/bankApi";
import { getAllCustomers } from "../../Helpers/apiCalls/Manage/customerApi";
import { Select as AntSelect, DatePicker as AntDatePicker } from "antd";
import moment from "moment";
import "../Manage/Manage.css";

const fmt = (val) =>
  `₱ ${parseFloat(val || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

const empty_form = {
  bank_id: null,
  deposit_date: null,
  remarks: "",
};

export default function CashDeposits() {
  const [inactive, set_inactive] = useState(false);
  const [is_loading, set_is_loading] = useState(false);
  const [is_clicked, set_is_clicked] = useState(false);
  const [active_tab, set_active_tab] = useState("undeposited");

  // data
  const [undeposited_data, set_undeposited_data] = useState([]);
  const [deposit_history, set_deposit_history] = useState([]);
  const [bank_options, set_bank_options] = useState([]);

  // selection
  const [selected_payment_ids, set_selected_payment_ids] = useState([]);

  // modals
  const [show_deposit_modal, set_show_deposit_modal] = useState(false);
  const [show_delete_modal, set_show_delete_modal] = useState(false);
  const [selected_deposit, set_selected_deposit] = useState(null);

  // form
  const [form, set_form] = useState({ ...empty_form });
  const [is_error, set_is_error] = useState({});
  const [deposit_slip, set_deposit_slip] = useState(null);

  // deposit history filters
  const [filter_bank_id, set_filter_bank_id] = useState(null);
  const [filter_customer_id, set_filter_customer_id] = useState(null);
  const [filter_date_range, set_filter_date_range] = useState([null, null]);
  const [customer_options, set_customer_options] = useState([]);

  // breakdown modal
  const [show_breakdown_modal, set_show_breakdown_modal] = useState(false);
  const [breakdown_deposit, set_breakdown_deposit] = useState(null);
  const [breakdown_rows, set_breakdown_rows] = useState([]);
  const [breakdown_loading, set_breakdown_loading] = useState(false);

  // view deposit modal
  const [show_view_modal, set_show_view_modal] = useState(false);
  const [view_deposit, set_view_deposit] = useState(null);
  const [view_attachments, set_view_attachments] = useState([]);
  const [view_attachments_loading, set_view_attachments_loading] = useState(false);

  function handle_change(e) {
    const { name, value } = e.target;
    set_form((prev) => ({ ...prev, [name]: value }));
  }

  function validate() {
    const errors = {};
    if (!form.bank_id) errors.bank_id = true;
    if (!form.deposit_date) errors.deposit_date = true;
    if (selected_payment_ids.length === 0) errors.payment_ids = true;
    set_is_error(errors);
    return Object.keys(errors).length === 0;
  }

  async function fetch_undeposited() {
    set_is_loading(true);
    const res = await getUndepositedPayments();
    if (res.data && res.data.data) {
      console.log("UNDEPOSITED SAMPLE:", res.data.data[0]);
      set_undeposited_data(res.data.data);
    } else {
      set_undeposited_data([]);
    }
    set_is_loading(false);
  }

  async function fetch_deposit_history(filters = {}) {
    set_is_loading(true);
    const has_filter = Object.values(filters).some(
      (v) => v !== "" && v !== null,
    );
    const res = has_filter
      ? await searchDeposits(filters)
      : await getAllDeposits();
    if (res.data && res.data.data) {
      set_deposit_history(res.data.data);
    } else {
      set_deposit_history([]);
    }
    set_is_loading(false);
  }

  async function fetch_customers() {
    const res = await getAllCustomers();
    if (res.data && res.data.data) {
      set_customer_options(
        res.data.data.map((c) => ({ value: c.id, label: c.trade_name })),
      );
    }
  }

  async function handle_history_filter_change({
    bank_id,
    customer_id,
    date_range,
  }) {
    const filters = {
      bank_id: bank_id ?? filter_bank_id,
      customer_id: customer_id ?? filter_customer_id,
      date_from: (date_range ?? filter_date_range)?.[0]
        ? (date_range ?? filter_date_range)[0].format("YYYY-MM-DD")
        : "",
      date_to: (date_range ?? filter_date_range)?.[1]
        ? (date_range ?? filter_date_range)[1].format("YYYY-MM-DD")
        : "",
    };
    fetch_deposit_history(filters);
  }

  function handle_reset_history_filter() {
    set_filter_bank_id(null);
    set_filter_customer_id(null);
    set_filter_date_range([null, null]);
    fetch_deposit_history();
  }

  async function handle_row_click(deposit) {
    set_view_deposit(deposit);
    set_view_attachments([]);
    set_show_view_modal(true);
    set_view_attachments_loading(true);
    const res = await getDepositAttachments(deposit.id);
    if (res.data && res.data.data) {
      set_view_attachments(res.data.data);
    }
    set_view_attachments_loading(false);
  }

  async function fetch_banks() {
    const res = await getAllBanks();
    if (res.data && res.data.data) {
      set_bank_options(
        res.data.data.map((b) => ({
          value: b.id,
          label: `${b.bank_name} — ${b.account_name} (${b.account_number})`,
        })),
      );
    }
  }

  async function handle_create() {
    if (!validate()) {
      toast.error(
        "Please fill in all required fields and select at least one payment.",
        { style: toastStyle() },
      );
      return;
    }
    set_is_clicked(true);
    const res = await createDeposit({
      bank_id: form.bank_id,
      deposit_date: form.deposit_date,
      payment_ids: selected_payment_ids,
      remarks: form.remarks,
    }, deposit_slip);
    if (res.data && res.data.status === "success") {
      toast.success("Cash deposit recorded successfully!", {
        style: toastStyle(),
      });
      set_show_deposit_modal(false);
      set_form({ ...empty_form });
      set_deposit_slip(null);
      set_selected_payment_ids([]);
      fetch_undeposited();
      fetch_deposit_history();
    } else {
      toast.error("Failed to record deposit.", { style: toastStyle() });
    }
    set_is_clicked(false);
  }

  async function handle_delete() {
    set_is_clicked(true);
    const res = await deleteDeposit(selected_deposit.id);
    if (res.data && res.data.status === "success") {
      toast.success("Deposit deleted successfully!", { style: toastStyle() });
      set_show_delete_modal(false);
      fetch_undeposited();
      fetch_deposit_history();
    } else {
      toast.error("Failed to delete deposit.", { style: toastStyle() });
    }
    set_is_clicked(false);
  }

  function toggle_payment_selection(id) {
    set_selected_payment_ids((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function toggle_select_all() {
    if (selected_payment_ids.length === undeposited_data.length) {
      set_selected_payment_ids([]);
    } else {
      set_selected_payment_ids(undeposited_data.map((p) => p.id));
    }
  }

  useEffect(() => {
    fetch_undeposited();
    fetch_deposit_history();
    fetch_banks();
    fetch_customers();
  }, []);

  const filtered_undeposited = undeposited_data.filter((p) => {
    const matches_customer = !filter_customer_id || Number(p.customer_id) === Number(filter_customer_id);
    const matches_date_from = !filter_date_range?.[0] || moment(p.payment_date).isSameOrAfter(filter_date_range[0], 'day');
    const matches_date_to = !filter_date_range?.[1] || moment(p.payment_date).isSameOrBefore(filter_date_range[1], 'day');
    return matches_customer && matches_date_from && matches_date_to;
  });

  const undeposited_table_data = filtered_undeposited.map((p) => ({
    ...p,
    payment_date_display: moment(p.payment_date).format("MMM D, YYYY"),
    amount_display: fmt(p.amount),
    checkbox: (
      <input
        type="checkbox"
        checked={selected_payment_ids.includes(p.id)}
        onChange={() => toggle_payment_selection(p.id)}
        onClick={(e) => e.stopPropagation()}
      />
    ),
  }));

  const history_table_data = deposit_history.map((d) => ({
    ...d,
    deposit_date_display: moment(d.deposit_date).format("MMM D, YYYY"),
    total_amount_display: fmt(d.total_amount),
    bank_display: `${d.bank_name} — ${d.account_name}`,
    deposited_by_display: d.deposited_by || "—",
    action_btn: null,
  }));

  const selected_total = undeposited_data
    .filter((p) => selected_payment_ids.includes(p.id))
    .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);

  return (
    <div>
      <div className="page">
        <Navbar onCollapse={(v) => set_inactive(v)} active={"FINANCE"} />
      </div>
      <div className={`manager-container ${inactive ? "inactive" : "active"}`}>
        <Row className="mb-4">
          <Col xs={6}>
            <h1 className="page-title">Cash Deposits</h1>
            <p className="page-subtitle">
              Batch and deposit collected cash payments to a bank account
            </p>
          </Col>
          <Col className="d-flex justify-content-end align-items-center gap-2">
            {active_tab === "undeposited" &&
              selected_payment_ids.length > 0 && (
                <span style={{ fontSize: "1.2rem", fontFamily: "var(--primary-font-bold)" }} className="me-2">
                  Total: {fmt(selected_total)}
                </span>
              )}
            {active_tab === "undeposited" && (
              <button
                type="button"
                className="add-btn"
                disabled={selected_payment_ids.length === 0}
                onClick={() => {
                  set_form({ ...empty_form });
                  set_is_error({});
                  set_deposit_slip(null);
                  set_show_deposit_modal(true);
                }}
              >
                Add Deposit ({selected_payment_ids.length})
              </button>
            )}
          </Col>
        </Row>

        {/* Tabs */}
        <div className="filter-tabs mb-3">
          {["undeposited", "history"].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`filter-tab-btn ${active_tab === tab ? "active" : ""}`}
              onClick={() => set_active_tab(tab)}
            >
              {tab === "undeposited" ? "Undeposited Cash" : "Deposit History"}
            </button>
          ))}
        </div>

        {active_tab === "undeposited" && (
          <>
            <div className="trip-filter-bar mb-3">
              <Row className="g-2 align-items-center">
                <Col xs={12} md={7}>
                  <AntDatePicker.RangePicker
                    value={filter_date_range}
                    onChange={(dates) =>
                      set_filter_date_range(dates || [null, null])
                    }
                    format="YYYY-MM-DD"
                    style={{ width: "100%" }}
                    placeholder={["Payment from", "Payment to"]}
                    allowClear
                    getPopupContainer={(trigger) => trigger.parentElement}
                  />
                </Col>
                <Col xs="auto">
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={() => {
                      set_filter_customer_id(null);
                      set_filter_date_range([null, null]);
                    }}
                  >
                    Clear
                  </button>
                </Col>
              </Row>
            </div>
            <div className="mb-2">
              <button
                type="button"
                className="cancel-btn"
                onClick={toggle_select_all}
              >
                {selected_payment_ids.length === undeposited_data.length &&
                undeposited_data.length > 0
                  ? "Deselect All"
                  : "Select All"}
              </button>
            </div>
            <Table
              tableHeaders={[
                "",
                "PAYMENT DATE",
                "CUSTOMER",
                "BILLING NO.",
                "AMOUNT",
                "REMARKS",
              ]}
              headerSelector={[
                "checkbox",
                "payment_date_display",
                "customer_name",
                "billing_number",
                "amount_display",
                "remarks",
              ]}
              tableData={undeposited_table_data}
              showLoader={is_loading}
              withActionData={false}
            />
          </>
        )}

        {active_tab === "history" && (
          <>
            <div className="trip-filter-bar mb-3">
              <Row className="g-2 align-items-center">
                <Col xs={12} md={5}>
                  <AntSelect
                    showSearch
                    allowClear
                    style={{ width: "100%" }}
                    placeholder="Filter by bank"
                    options={bank_options}
                    value={filter_bank_id}
                    onChange={(val) => {
                      set_filter_bank_id(val ?? null);
                      handle_history_filter_change({ bank_id: val ?? null });
                    }}
                    filterOption={(input, option) =>
                      (option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                    }
                    getPopupContainer={(trigger) => trigger.parentElement}
                  />
                </Col>
                <Col xs="auto">
                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={handle_reset_history_filter}
                  >
                    Clear
                  </button>
                </Col>
              </Row>
            </div>

            <Table
              tableHeaders={[
                "DEPOSIT DATE",
                "BANK ACCOUNT",
                "AMOUNT DEPOSITED",
                "DEPOSITED BY",
                "REMARKS",
              ]}
              headerSelector={[
                "deposit_date_display",
                "bank_display",
                "total_amount_display",
                "deposited_by_display",
                "remarks",
              ]}
              tableData={history_table_data}
              showLoader={is_loading}
              withActionData={false}
              onRowClick={(row) => handle_row_click(row)}
            />
          </>
        )}
      </div>

      {/* Deposit Modal */}
      <Modal
        show={show_deposit_modal}
        onHide={() => set_show_deposit_modal(false)}
        size="md"
        centered
      >
        <Modal.Header closeButton>
          <span className="page-title">Record Cash Deposit</span>
        </Modal.Header>
        <Modal.Body className="px-4 py-3">
          <p className="page-subtitle mb-3">
            Depositing <strong>{selected_payment_ids.length}</strong> payment(s)
            totaling <strong>{fmt(selected_total)}</strong>
          </p>

          <div className="field-label">
            DEPOSIT TO (BANK ACCOUNT) <span className="required-icon">*</span>
          </div>
          <AntSelect
            showSearch
            allowClear
            style={{
              width: "100%",
              borderColor: is_error.bank_id ? "red" : "",
            }}
            placeholder="Select bank account"
            options={bank_options}
            value={form.bank_id}
            onChange={(val) =>
              set_form((prev) => ({ ...prev, bank_id: val ?? null }))
            }
            filterOption={(input, option) =>
              (option?.label ?? "").toLowerCase().includes(input.toLowerCase())
            }
            getPopupContainer={(trigger) => trigger.parentElement}
          />
          {is_error.bank_id && (
            <small style={{ color: "red" }}>Bank account is required</small>
          )}

          <div className="field-label mt-3">
            DEPOSIT DATE <span className="required-icon">*</span>
          </div>
          <AntDatePicker
            style={{
              width: "100%",
              borderColor: is_error.deposit_date ? "red" : "",
            }}
            value={form.deposit_date ? moment(form.deposit_date) : null}
            onChange={(date) =>
              set_form((prev) => ({
                ...prev,
                deposit_date: date ? date.format("YYYY-MM-DD") : null,
              }))
            }
            format="YYYY-MM-DD"
            placeholder="Select deposit date"
            getPopupContainer={(trigger) => trigger.parentElement}
          />
          {is_error.deposit_date && (
            <small style={{ color: "red" }}>Deposit date is required</small>
          )}

          <div className="field-label mt-3">DEPOSIT SLIP <span style={{ color: "#888", fontWeight: "normal" }}>(optional)</span></div>
          <input
            type="file"
            accept="image/*,application/pdf"
            className="form-control"
            onChange={(e) => set_deposit_slip(e.target.files[0] || null)}
          />
          {deposit_slip && (
            <small style={{ color: "#555" }}>Selected: {deposit_slip.name}</small>
          )}

          <div className="field-label mt-3">REMARKS</div>
          <textarea
            name="remarks"
            value={form.remarks}
            onChange={handle_change}
            className="nc-modal-custom-input form-control"
            rows={3}
            placeholder="Optional notes"
          />
        </Modal.Body>
        <Modal.Footer>
          <button
            type="button"
            className="button-secondary"
            onClick={() => set_show_deposit_modal(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="button-primary"
            onClick={handle_create}
            disabled={is_clicked}
          >
            {is_clicked ? "Saving..." : "Confirm Deposit"}
          </button>
        </Modal.Footer>
      </Modal>

      {/* Delete Modal */}
      <Modal
        show={show_delete_modal}
        onHide={() => set_show_delete_modal(false)}
        size="sm"
        centered
      >
        <Modal.Header closeButton>
          <span className="page-title">Delete Deposit</span>
        </Modal.Header>
        <Modal.Body className="px-4 py-3">
          <p className="page-subtitle">
            Are you sure you want to delete this deposit of{" "}
            <strong>{fmt(selected_deposit?.total_amount)}</strong>? This will
            reverse the bank balance and unmark the payments as undeposited.
          </p>
        </Modal.Body>
        <Modal.Footer>
          <button
            type="button"
            className="button-secondary"
            onClick={() => set_show_delete_modal(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="button-primary"
            onClick={handle_delete}
            disabled={is_clicked}
          >
            {is_clicked ? "Deleting..." : "Delete"}
          </button>
        </Modal.Footer>
      </Modal>

      {/* View Deposit Modal */}
      <Modal
        show={show_view_modal}
        onHide={() => set_show_view_modal(false)}
        size="md"
        centered
      >
        <Modal.Header closeButton>
          <span className="page-title">Deposit Details</span>
        </Modal.Header>
        <Modal.Body className="px-4 py-3">
          {view_deposit && (
            <>
              <div className="view-detail-row">
                <span className="view-detail-label">DEPOSIT DATE</span>
                <span className="view-detail-value">
                  {moment(view_deposit.deposit_date).format("MMM D, YYYY")}
                </span>
              </div>
              <div className="view-detail-row">
                <span className="view-detail-label">BANK ACCOUNT</span>
                <span className="view-detail-value">
                  {view_deposit.bank_name} — {view_deposit.account_name}
                </span>
              </div>
              <div className="view-detail-row">
                <span className="view-detail-label">AMOUNT DEPOSITED</span>
                <span className="view-detail-value">
                  {fmt(view_deposit.total_amount)}
                </span>
              </div>
              <div className="view-detail-row">
                <span className="view-detail-label">DEPOSITED BY</span>
                <span className="view-detail-value">
                  {view_deposit.deposited_by || "—"}
                </span>
              </div>
              <div className="view-detail-row">
                <span className="view-detail-label">REMARKS</span>
                <span className={view_deposit.remarks ? "view-detail-value" : "view-empty-value"}>
                  {view_deposit.remarks || "—"}
                </span>
              </div>

              <div className="field-label mt-4">DEPOSIT SLIP</div>
              {view_attachments_loading ? (
                <p className="page-subtitle">Loading...</p>
              ) : view_attachments.length === 0 ? (
                <p className="page-subtitle" style={{ color: "#888" }}>No attachment uploaded.</p>
              ) : (
                <div className="mt-2">
                  {view_attachments.map((att, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "6px 0",
                        borderBottom: "1px solid #e2e8f0",
                      }}
                    >
                      <span style={{ flex: 1, fontSize: 13 }}>{att.file_name}</span>
                      <button
                        type="button"
                        className="cancel-btn"
                        onClick={() => downloadDepositAttachment(att.file_path, att.file_name)}
                      >
                        View
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <button
            type="button"
            className="button-secondary"
            onClick={() => set_show_view_modal(false)}
          >
            Close
          </button>
        </Modal.Footer>
      </Modal>

      {/* Breakdown Modal */}
      <Modal
        show={show_breakdown_modal}
        onHide={() => set_show_breakdown_modal(false)}
        size="lg"
        centered
      >
        <Modal.Header closeButton>
          <span
            className="page-subtitle"
            style={{ fontFamily: "var(--primary-font-bold)", fontSize: 13 }}
          >
            Payment Breakdown —{" "}
            {breakdown_deposit
              ? `${breakdown_deposit.bank_name} (${moment(breakdown_deposit.deposit_date).format("MMM D, YYYY")})`
              : ""}
          </span>
        </Modal.Header>
        <Modal.Body className="px-4 py-3">
          {breakdown_loading ? (
            <p className="page-subtitle">Loading...</p>
          ) : breakdown_rows.length === 0 ? (
            <p className="page-subtitle">No payment records found.</p>
          ) : (
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 13,
              }}
            >
              <thead>
                <tr style={{ background: "#e9f0f5" }}>
                  {[
                    "CUSTOMER",
                    "BILLING NO.",
                    "CONTRACT NO.",
                    "PAYMENT DATE",
                    "AMOUNT",
                  ].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: "8px 12px",
                        textAlign: "left",
                        fontFamily: "var(--primary-font-bold)",
                        color: "#2d3e4e",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {breakdown_rows.map((row, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "8px 12px" }}>
                      {row.customer_name || "—"}
                    </td>
                    <td style={{ padding: "8px 12px" }}>
                      {row.billing_number || "—"}
                    </td>
                    <td style={{ padding: "8px 12px" }}>
                      {row.contract_number || "—"}
                    </td>
                    <td style={{ padding: "8px 12px" }}>
                      {row.payment_date
                        ? moment(row.payment_date).format("MMM D, YYYY")
                        : "—"}
                    </td>
                    <td style={{ padding: "8px 12px" }}>{fmt(row.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Modal.Body>
        <Modal.Footer>
          <button
            type="button"
            className="button-secondary"
            onClick={() => set_show_breakdown_modal(false)}
          >
            Close
          </button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}