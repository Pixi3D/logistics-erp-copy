import React, { useState, useEffect } from "react";
import { Col, Row } from "react-bootstrap";
import FinanceTable from "../../Components/TableTemplate/FinanceTable";
import { useNavigate, useLocation } from "react-router-dom";
import Navbar from "../../Components/Navbar/Navbar";
import PaymentModal from "../../Components/Modals/PaymentModal";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  getBillingByNumber,
  updateBilling,
} from "../../Helpers/apiCalls/Finance/billingApi";
import { deletePayment } from "../../Helpers/apiCalls/Finance/paymentApi";
import { DatePicker as AntDatePicker } from "antd";
import dayjs from "dayjs";
import { toastStyle } from "../../Helpers/Utils/Common";
import toast from "react-hot-toast";
import moment from "moment";
import "../Manage/Manage.css";
import "../../Components/Navbar/Navbar.css";
import "../../Components/Modals/Modal.css";
import "./BillingView.css";

const STATUS_MAP = {
  unpaid:  "inactive",
  partial: "pending",
  paid:    "active",
};

export default function BillingView() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const billing_number = location.state?.billing_number || null;

  const [inactive, set_inactive]                     = useState(false);
  const [contracts, set_contracts]                   = useState([]);
  const [selected_contract, set_selected_contract]   = useState(null);
  const [is_loading, set_is_loading]                 = useState(true);
  const [show_payment_modal, set_show_payment_modal] = useState(false);
  const [edit_due_date, set_edit_due_date]           = useState(false);
  const [due_date_val, set_due_date_val]             = useState(null);
  const [is_saving_due_date, set_is_saving_due_date] = useState(false);

  const fmt = (val) =>
    `₱ ${parseFloat(val || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

  async function fetch_billing() {
    if (!billing_number) {
      navigate("/billings");
      return;
    }
    set_is_loading(true);
    const response = await getBillingByNumber(billing_number);
    if (response.data && response.data.data && response.data.data.length > 0) {
      set_contracts(response.data.data);
    } else {
      toast.error("Failed to load billing details.", { style: toastStyle() });
      navigate("/billings");
    }
    set_is_loading(false);
  }

  useEffect(() => {
    fetch_billing();
  }, []);

  async function handle_save_due_date() {
    if (!due_date_val) {
      toast.error("Please select a due date.", { style: toastStyle() });
      return;
    }
    set_is_saving_due_date(true);
    const res = await updateBilling({
      billing_id: billing.id,
      due_date: due_date_val,
      remarks: billing.remarks,
      status: billing.status,
    });
    if (res.data && res.data.status === "success") {
      toast.success("Due date updated.", { style: toastStyle() });
      set_edit_due_date(false);
      fetch_billing();
    } else {
      toast.error("Failed to update due date.", { style: toastStyle() });
    }
    set_is_saving_due_date(false);
  }

  async function handle_delete_payment(payment_id) {
    if (!window.confirm("Remove this payment record?")) return;
    const response = await deletePayment(payment_id);
    if (response.data && response.data.status === "success") {
      toast.success("Payment removed.", { style: toastStyle() });
      fetch_billing();
    } else {
      toast.error("Failed to remove payment.", { style: toastStyle() });
    }
  }

  function get_payment_ref(payment) {
    if (payment.payment_method === "check")        return payment.check_number  || "—";
    if (payment.payment_method === "bank_transfer") return payment.reference_number || "—";
    return "—";
  }

  const is_multi   = contracts.length > 1;
  const first      = contracts[0] || {};
  const active     = selected_contract || (is_multi ? null : first);

  if (is_loading) {
    return (
      <div>
        <div className="page">
          <Navbar onCollapse={(v) => set_inactive(v)} active={"FINANCE"} />
        </div>
        <div className={`manager-container ${inactive ? "inactive" : "active"}`}>
          <div className="details-loading">Loading billing details…</div>
        </div>
      </div>
    );
  }

  if (!contracts.length) return null;

  // ── MULTI CONTRACT DRILL-DOWN VIEW ──
  if (is_multi && selected_contract) {
    const trips    = selected_contract.trips    || [];
    const payments = selected_contract.payments || [];
    return (
      <div>
        <div className="page">
          <Navbar onCollapse={(v) => set_inactive(v)} active={"FINANCE"} />
        </div>
        <div className={`manager-container ${inactive ? "inactive" : "active"}`}>
          <div className="add-customer-breadcrumb">
            <span className="breadcrumb-link" onClick={() => navigate("/billings")}>Billings</span>
            <span className="breadcrumb-sep">›</span>
            <span className="breadcrumb-link" onClick={() => set_selected_contract(null)}>{billing_number}</span>
            <span className="breadcrumb-sep">›</span>
            <span className="breadcrumb-current">{selected_contract.contract_number}</span>
          </div>
          <div className="add-customer-header">
            <div>
              <h1 className="page-title">{selected_contract.contract_number}</h1>
              <p className="page-subtitle">{selected_contract.customer_name} — {billing_number}</p>
            </div>
            <div className="add-customer-actions">
              <button type="button" className="cancel-btn" onClick={() => set_selected_contract(null)}>Back</button>
              <button type="button" className="cancel-btn" onClick={() => window.open(`/billings/print/${selected_contract.id}`, "_blank")}>Print</button>
            </div>
          </div>

          <div className="biodata-card mb-3">
            <div className="biodata-section-label">Billing Information</div>
            <Row className="nc-modal-custom-row">
              <Col xs={3}><div className="field-label">BILLING NO.</div><div className="detail-value">{billing_number}</div></Col>
              <Col xs={3}><div className="field-label">CONTRACT NO.</div><div className="detail-value">{selected_contract.contract_number}</div></Col>
              <Col xs={3}><div className="field-label">BILLING PERIOD</div><div className="detail-value">{moment(selected_contract.billing_period_start).format("MMM D")} – {moment(selected_contract.billing_period_end).format("MMM D, YYYY")}</div></Col>
              <Col xs={3}>
                <div className="field-label">STATUS</div>
                <span className={`status-badge ${STATUS_MAP[selected_contract.status] || selected_contract.status}`}>{selected_contract.status}</span>
              </Col>
            </Row>
            <Row className="nc-modal-custom-row">
              <Col xs={3}><div className="field-label">BILLING DATE</div><div className="detail-value">{selected_contract.billing_date ? moment(selected_contract.billing_date).format("MMMM DD, YYYY") : "—"}</div></Col>
              <Col xs={3}>
                <div className="field-label">DUE DATE&nbsp;
                  {!edit_due_date && (
                    <button type="button" className="cancel-btn" style={{ padding: "2px 8px", fontSize: 11, marginLeft: 6 }}
                      onClick={() => { set_due_date_val(selected_contract.due_date || null); set_edit_due_date(true); }}>
                      Edit
                    </button>
                  )}
                </div>
                {edit_due_date ? (
                  <div className="d-flex align-items-center gap-2 mt-1">
                    <AntDatePicker style={{ width: 160 }} value={due_date_val ? dayjs(due_date_val) : null}
                      onChange={(date) => set_due_date_val(date ? date.format("YYYY-MM-DD") : null)}
                      format="YYYY-MM-DD" getPopupContainer={(trigger) => trigger.parentElement} />
                    <button type="button" className="save-btn" style={{ padding: "4px 10px", fontSize: 12 }}
                      onClick={() => handle_save_due_date(selected_contract.id, selected_contract.remarks, selected_contract.status)}
                      disabled={is_saving_due_date}>{is_saving_due_date ? "Saving..." : "Save"}</button>
                    <button type="button" className="cancel-btn" style={{ padding: "4px 10px", fontSize: 12 }} onClick={() => set_edit_due_date(false)}>Cancel</button>
                  </div>
                ) : (
                  <div className="detail-value">{selected_contract.due_date ? moment(selected_contract.due_date).format("MMMM DD, YYYY") : "—"}</div>
                )}
              </Col>
            </Row>
          </div>

          <div className="biodata-card mb-3">
            <div className="biodata-section-label">Customer Details</div>
            <Row className="nc-modal-custom-row mt-2">
              <Col xs={12} md={4}><div className="field-label">TRADE NAME</div><div className="detail-value">{selected_contract.customer_name || "—"}</div></Col>
              <Col xs={12} md={4}><div className="field-label">ADDRESS</div><div className="detail-value">{selected_contract.trade_address || "—"}</div></Col>
              <Col xs={12} md={4}><div className="field-label">TIN</div><div className="detail-value">{selected_contract.tin || "—"}</div></Col>
            </Row>
          </div>

          <div className="biodata-card mb-3">
            <div className="biodata-section-label">Trip Breakdown ({trips.length} trips)</div>
            <FinanceTable type="trips" tableData={trips} showLoader={is_loading} />
          </div>

          <div className="biodata-card mb-3">
            <div className="biodata-section-label">Billing Summary</div>
            <div className="table-responsive mt-3">
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ backgroundColor: "#1a2e40" }}>
                    <th style={{ padding: "10px 12px", color: "#ffffff", fontFamily: "var(--primary-font-bold)", fontSize: 13, textTransform: "uppercase", letterSpacing: "0.04em", width: "60%" }}>Description</th>
                    <th style={{ padding: "10px 12px", color: "#ffffff", fontFamily: "var(--primary-font-bold)", fontSize: 13, textTransform: "uppercase", letterSpacing: "0.04em", textAlign: "right" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: "Monthly Rate",         value: fmt(selected_contract.monthly_rate) },
                    { label: "Excess Trip Total",    value: fmt(selected_contract.excess_trip_total) },
                    { label: "Fuel Surcharge Total", value: fmt(selected_contract.fuel_surcharge_total) },
                  ].map((row) => (
                    <tr key={row.label}>
                      <td style={{ padding: "8px 12px", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>{row.label}</td>
                      <td style={{ padding: "8px 12px", textAlign: "right", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>{row.value}</td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: "2px solid #edf0f4" }}>
                    <td style={{ padding: "10px 12px", fontFamily: "var(--primary-font-bold)", fontSize: 14, color: "#1a2e40" }}>GRAND TOTAL</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--primary-font-bold)", fontSize: 16, color: "#5ac8e1" }}>{fmt(selected_contract.grand_total)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          </div>
      </div>
    );
  }

  // ── MULTI CONTRACT LIST VIEW ──
  if (is_multi && !selected_contract) {
    const batch_grand_total = first.batch_grand_total || contracts.reduce((sum, c) => sum + parseFloat(c.grand_total || 0), 0);
    const total_paid        = contracts.reduce((sum, c) => sum + parseFloat(c.amount_paid || 0), 0);
    const batch_balance     = batch_grand_total - total_paid;
    return (
      <div>
        <div className="page">
          <Navbar onCollapse={(v) => set_inactive(v)} active={"FINANCE"} />
        </div>
        <div className={`manager-container ${inactive ? "inactive" : "active"}`}>
          <div className="add-customer-breadcrumb">
            <span className="breadcrumb-link" onClick={() => navigate("/billings")}>Billings</span>
            <span className="breadcrumb-sep">›</span>
            <span className="breadcrumb-current">{billing_number}</span>
          </div>
          <div className="add-customer-header">
            <div>
              <h1 className="page-title">{billing_number}</h1>
              <p className="page-subtitle">{first.customer_name} — {contracts.length} contracts</p>
            </div>
            <div className="add-customer-actions">
              <button type="button" className="cancel-btn" onClick={() => navigate("/billings")}>Back</button>
            </div>
          </div>

          {/* Billing Information */}
          <div className="biodata-card mb-3">
            <div className="biodata-section-label">Billing Information</div>
            <Row className="nc-modal-custom-row">
              <Col xs={3}><div className="field-label">BILLING NO.</div><div className="detail-value">{billing_number}</div></Col>
              <Col xs={3}><div className="field-label">BILLING DATE</div><div className="detail-value">{first.billing_date ? moment(first.billing_date).format("MMMM DD, YYYY") : "—"}</div></Col>
              <Col xs={3}><div className="field-label">DUE DATE</div><div className="detail-value">{first.due_date ? moment(first.due_date).format("MMMM DD, YYYY") : "—"}</div></Col>
              <Col xs={3}>
                <div className="field-label">STATUS</div>
                <span className={`status-badge ${STATUS_MAP[first.status] || first.status}`}>{first.status === "open_bill" ? "Open Invoice" : first.status === "closed_bill" ? "Closed Invoice" : first.status === "partial" ? "Partial" : first.status}</span>
              </Col>
            </Row>
          </div>

          {/* Customer Details */}
          <div className="biodata-card mb-3">
            <div className="biodata-section-label">Customer Details</div>
            <Row className="nc-modal-custom-row mt-2">
              <Col xs={12} md={4}><div className="field-label">TRADE NAME</div><div className="detail-value">{first.customer_name || "—"}</div></Col>
              <Col xs={12} md={4}><div className="field-label">ADDRESS</div><div className="detail-value">{first.trade_address || "—"}</div></Col>
              <Col xs={12} md={4}><div className="field-label">TIN</div><div className="detail-value">{first.tin || "—"}</div></Col>
            </Row>
          </div>

          {/* Contracts Table */}
          <div className="biodata-card mb-3">
            <div className="biodata-section-label">Contracts under {billing_number} ({contracts.length})</div>
            <div className="table-responsive mt-3" style={{ maxHeight: 320, overflowY: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead style={{ position: "sticky", top: 0, zIndex: 1 }}>
                  <tr style={{ backgroundColor: "#1a2e40" }}>
                    {["CONTRACT NO.", "BILLING PERIOD", "GRAND TOTAL", "AMOUNT PAID", "BALANCE"].map((h) => (
                      <th key={h} style={{ padding: "10px 12px", color: "#fff", fontFamily: "var(--primary-font-bold)", fontSize: 13, textTransform: "uppercase", textAlign: h === "CONTRACT NO." || h === "BILLING PERIOD" ? "left" : "right" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {contracts.map((c) => (
                    <tr key={c.id} style={{ cursor: "pointer" }}
                      onClick={() => set_selected_contract(c)}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#f5fbfd"}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = ""}>
                      <td style={{ padding: "10px 12px", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#5ac8e1", borderBottom: "1px solid #f0f0f0" }}>{c.contract_number}</td>
                      <td style={{ padding: "10px 12px", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444", borderBottom: "1px solid #f0f0f0" }}>{moment(c.billing_period_start).format("MMM D")} – {moment(c.billing_period_end).format("MMM D, YYYY")}</td>
                      <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444", borderBottom: "1px solid #f0f0f0" }}>{fmt(c.grand_total)}</td>
                      <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#27ae60", borderBottom: "1px solid #f0f0f0" }}>{fmt(c.amount_paid)}</td>
                      <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: parseFloat(c.balance) > 0 ? "#dc3545" : "#27ae60", borderBottom: "1px solid #f0f0f0" }}>{fmt(c.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Batch Summary */}
          <div className="biodata-card mb-3">
            <div className="biodata-section-label">Billing Summary</div>
            <div className="table-responsive mt-3">
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ backgroundColor: "#1a2e40" }}>
                    <th style={{ padding: "10px 12px", color: "#fff", fontFamily: "var(--primary-font-bold)", fontSize: 13, textTransform: "uppercase", width: "60%" }}>Description</th>
                    <th style={{ padding: "10px 12px", color: "#fff", fontFamily: "var(--primary-font-bold)", fontSize: 13, textTransform: "uppercase", textAlign: "right" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ padding: "8px 12px", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>Fixed Rate Total</td>
                    <td style={{ padding: "8px 12px", textAlign: "right", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>{fmt(contracts.reduce((sum, c) => sum + parseFloat(c.monthly_rate || 0), 0))}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: "8px 12px", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>Excess Trip Total</td>
                    <td style={{ padding: "8px 12px", textAlign: "right", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>{fmt(contracts.reduce((sum, c) => sum + parseFloat(c.excess_trip_total || 0), 0))}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: "8px 12px", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>Fuel Surcharge Total</td>
                    <td style={{ padding: "8px 12px", textAlign: "right", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>{fmt(contracts.reduce((sum, c) => sum + parseFloat(c.fuel_surcharge_total || 0), 0))}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: "8px 12px", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>Discount</td>
                    <td style={{ padding: "8px 12px", textAlign: "right", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#dc3545" }}>- {fmt(first.batch_discount)}</td>
                  </tr>
                  <tr style={{ borderTop: "2px solid #edf0f4" }}>
                    <td style={{ padding: "10px 12px", fontFamily: "var(--primary-font-bold)", fontSize: 14, color: "#1a2e40" }}>GRAND TOTAL</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--primary-font-bold)", fontSize: 16, color: "#5ac8e1" }}>{fmt(batch_grand_total)}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: "8px 12px", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>Amount Paid</td>
                    <td style={{ padding: "8px 12px", textAlign: "right", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#27ae60" }}>{fmt(total_paid)}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: "8px 12px", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>Balance</td>
                    <td style={{ padding: "8px 12px", textAlign: "right", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: batch_balance > 0 ? "#dc3545" : "#27ae60" }}>{fmt(batch_balance)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment History */}
          <div className="biodata-card mb-3">
            <div className="biodata-section-label">Payment History</div>
            <FinanceTable type="payments" tableData={contracts.flatMap(c => c.payments || [])} showLoader={is_loading} />
          </div>
        </div>
      </div>
    );
  }

  // ── SINGLE CONTRACT VIEW ──
  const billing  = active;
  const trips    = billing.trips    || [];
  const payments = billing.payments || [];

  return (
    <div>
      <div className="page">
        <Navbar onCollapse={(v) => set_inactive(v)} active={"FINANCE"} />
      </div>

      <div className={`manager-container ${inactive ? "inactive" : "active"}`}>

        {/* Breadcrumb */}
        <div className="add-customer-breadcrumb">
          <span className="breadcrumb-link" onClick={() => navigate("/billings")}>
            Billings
          </span>
          <span className="breadcrumb-sep">›</span>
          <span className="breadcrumb-current">{billing.billing_number}</span>
        </div>

        {/* Header */}
        <div className="add-customer-header">
          <div>
            <h1 className="page-title">{billing.billing_number}</h1>
            <p className="page-subtitle">{billing.customer_name} — {billing_number}</p>
          </div>
          <div className="add-customer-actions">
            <button
              type="button"
              className="cancel-btn"
              onClick={() => navigate("/billings")}
            >
              Back
            </button>
            <button
              type="button"
              className="cancel-btn"
              onClick={() => window.open(`/billings/print/${billing.id}`, "_blank")}
            >
              Print
            </button>
            {billing.status !== "closed_bill" && (
              <button
                type="button"
                className="save-btn"
                onClick={() => set_show_payment_modal(true)}
              >
                Add Payment
              </button>
            )}
          </div>
        </div>

        {/* Section 1 — Billing Info */}
        <div className="biodata-card mb-3">
          <div className="biodata-section-label">Billing Information</div>
          <Row className="nc-modal-custom-row">
            <Col xs={3}>
              <div className="field-label">BILLING NO.</div>
              <div className="detail-value">{billing.billing_number}</div>
            </Col>
            <Col xs={3}>
              <div className="field-label">BILLING DATE</div>
              <div className="detail-value">
                {billing.billing_date ? moment(billing.billing_date).format("MMMM DD, YYYY") : "—"}
              </div>
            </Col>
            <Col xs={3}>
              <div className="field-label">
                DUE DATE&nbsp;
                {!edit_due_date && (
                  <button
                    type="button"
                    className="cancel-btn"
                    style={{ padding: "2px 8px", fontSize: 11, marginLeft: 6 }}
                    onClick={() => {
                      set_due_date_val(billing.due_date || null);
                      set_edit_due_date(true);
                    }}
                  >
                    Edit
                  </button>
                )}
              </div>
              {edit_due_date ? (
                <div className="d-flex align-items-center gap-2 mt-1">
                  <AntDatePicker
                    style={{ width: 160 }}
                    value={due_date_val ? dayjs(due_date_val) : null}
                    onChange={(date) => set_due_date_val(date ? date.format("YYYY-MM-DD") : null)}
                    format="YYYY-MM-DD"
                    getPopupContainer={(trigger) => trigger.parentElement}
                  />
                  <button
                    type="button"
                    className="save-btn"
                    style={{ padding: "4px 10px", fontSize: 12 }}
                    onClick={() => handle_save_due_date(billing.id, billing.remarks, billing.status)}
                    disabled={is_saving_due_date}
                  >
                    {is_saving_due_date ? "Saving..." : "Save"}
                  </button>
                  <button
                    type="button"
                    className="cancel-btn"
                    style={{ padding: "4px 10px", fontSize: 12 }}
                    onClick={() => set_edit_due_date(false)}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="detail-value">
                  {billing.due_date ? moment(billing.due_date).format("MMMM DD, YYYY") : "—"}
                </div>
              )}
            </Col>
            <Col xs={3}>
              <div className="field-label">STATUS</div>
              <span className={`status-badge ${STATUS_MAP[billing.status] || billing.status}`}>
                {billing.status}
              </span>
            </Col>
          </Row>
          <Row className="nc-modal-custom-row">
            <Col xs={3}>
              <div className="field-label">CUSTOMER</div>
              <div className="detail-value">{billing.customer_name || "—"}</div>
            </Col>
            <Col xs={3}>
              <div className="field-label">CONTRACT NO.</div>
              <div className="detail-value">{billing.contract_number || "—"}</div>
            </Col>
            <Col xs={3}>
              <div className="field-label">BILLING PERIOD</div>
              <div className="detail-value">
                {moment(billing.billing_period_start).format("MMM D")} – {moment(billing.billing_period_end).format("MMM D, YYYY")}
              </div>
            </Col>
          </Row>
          {billing.remarks && (
            <Row className="nc-modal-custom-row">
              <Col xs={12}>
                <div className="field-label">REMARKS</div>
                <div className="detail-value">{billing.remarks}</div>
              </Col>
            </Row>
          )}
        </div>

        {/* Customer Details */}
        <div className="biodata-card mb-3">
          <div className="biodata-section-label">Customer Details</div>
          <Row className="nc-modal-custom-row mt-2">
            <Col xs={12} md={4}>
              <div className="field-label">TRADE NAME</div>
              <div className="detail-value">{billing.trade_name || billing.customer_name || "—"}</div>
            </Col>
            <Col xs={12} md={4}>
              <div className="field-label">ADDRESS</div>
              <div className="detail-value">{billing.trade_address || "—"}</div>
            </Col>
            <Col xs={12} md={4}>
              <div className="field-label">TIN</div>
              <div className="detail-value">{billing.tin || "—"}</div>
            </Col>
          </Row>
        </div>

        {/* Section 2 — Trip Breakdown */}
        <div className="biodata-card mb-3">
          <div className="biodata-section-label">
            Trip Breakdown ({trips.length} trips)
          </div>
          <FinanceTable
            type="trips"
            tableData={trips}
            showLoader={is_loading}
          />
        </div>

        {/* Section 3 — Computation Summary */}
        <div className="biodata-card mb-3">
          <div className="biodata-section-label">Billing Summary</div>
          <div className="table-responsive mt-3">
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ backgroundColor: "#1a2e40" }}>
                  <th style={{ padding: "10px 12px", color: "#ffffff", fontFamily: "var(--primary-font-bold)", fontSize: 13, textTransform: "uppercase", letterSpacing: "0.04em", width: "60%" }}>
                    Description
                  </th>
                  <th style={{ padding: "10px 12px", color: "#ffffff", fontFamily: "var(--primary-font-bold)", fontSize: 13, textTransform: "uppercase", letterSpacing: "0.04em", textAlign: "right" }}>
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  { label: "Monthly Rate",         value: fmt(billing.monthly_rate) },
                  { label: "Excess Trip Total",    value: fmt(billing.excess_trip_total) },
                  { label: "Fuel Surcharge Total", value: fmt(billing.fuel_surcharge_total) },
                ].map((row) => (
                  <tr key={row.label}>
                    <td style={{ padding: "8px 12px", width: "60%", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>
                      {row.label}
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>
                      {row.value}
                    </td>
                  </tr>
                ))}
                <tr style={{ borderTop: "2px solid #edf0f4" }}>
                  <td style={{ padding: "10px 12px", fontFamily: "var(--primary-font-bold)", fontSize: 14, color: "#1a2e40" }}>
                    GRAND TOTAL
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--primary-font-bold)", fontSize: 16, color: "#5ac8e1" }}>
                    {fmt(billing.grand_total)}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: "8px 12px", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>
                    Amount Paid
                  </td>
                  <td style={{ padding: "8px 12px", textAlign: "right", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#27ae60" }}>
                    {fmt(billing.amount_paid)}
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: "8px 12px", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>
                    Balance
                  </td>
                  <td style={{ padding: "8px 12px", textAlign: "right", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: parseFloat(billing.balance) > 0 ? "#dc3545" : "#27ae60" }}>
                    {fmt(billing.balance)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 4 — Payment History */}
        <div className="biodata-card mb-3">
          <div className="biodata-section-label">Payment History</div>
          <FinanceTable
            type="payments"
            tableData={payments}
            showLoader={is_loading}
          />
        </div>

      </div>

      {/* Payment Modal */}
      <PaymentModal
        show={show_payment_modal}
        onHide={() => set_show_payment_modal(false)}
        billing={active}
        on_success={() => fetch_billing()}
      />
    </div>
  );
}