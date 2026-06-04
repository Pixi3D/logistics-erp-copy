import React, { useState, useEffect } from "react";
import { Col, Row } from "react-bootstrap";
import FinanceTable from "../../Components/TableTemplate/FinanceTable";
import { useNavigate, useLocation } from "react-router-dom";
import Navbar from "../../Components/Navbar/Navbar";
import PaymentModal from "../../Components/Modals/PaymentModal";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  getBillingDetails,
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
  const passed    = location.state?.billing || null;

  const [inactive, set_inactive]               = useState(false);
  const [billing, set_billing]                 = useState(null);
  const [is_loading, set_is_loading]           = useState(true);
  const [show_payment_modal, set_show_payment_modal] = useState(false);
  const [is_deleting, set_is_deleting]         = useState(false);
  const [edit_due_date, set_edit_due_date]     = useState(false);
  const [due_date_val, set_due_date_val]       = useState(null);
  const [is_saving_due_date, set_is_saving_due_date] = useState(false);

  const fmt = (val) =>
    `₱ ${parseFloat(val || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

  async function fetch_billing() {
    if (!passed) {
      navigate("/billings");
      return;
    }
    set_is_loading(true);
    const response = await getBillingDetails(passed.id);
    if (response.data && response.data.data) {
      set_billing(response.data.data);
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

  if (!billing) return null;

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
            <p className="page-subtitle">{billing.customer_name} — {billing.contract_number}</p>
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
                Record Payment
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
                    onClick={handle_save_due_date}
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
        billing={billing}
        on_success={() => fetch_billing()}
      />
    </div>
  );
}