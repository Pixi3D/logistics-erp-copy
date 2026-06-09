import React, { useState, useEffect } from "react";
import { Col, Row } from "react-bootstrap";
import { Select as AntSelect, DatePicker as AntDatePicker } from "antd";
import FinanceTable from "../../Components/TableTemplate/FinanceTable";
import { useNavigate, useLocation } from "react-router-dom";
import Navbar from "../../Components/Navbar/Navbar";
import {
  getContractsWithUnbilled,
  createBatchBilling,
} from "../../Helpers/apiCalls/Finance/billingApi";
import { getAllCustomers } from "../../Helpers/apiCalls/Manage/customerApi";
import { toastStyle } from "../../Helpers/Utils/Common";
import toast from "react-hot-toast";
import moment from "moment";
import dayjs from "dayjs";
import "../Manage/Manage.css";

export default function BillingForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const saved_form = location.state?.saved_form || null;
  const [inactive, set_inactive] = useState(false);
  const [is_clicked, set_is_clicked] = useState(false);

  // Step 1 — customer + billing month
  const [customer_options, set_customer_options] = useState([]);
  const [selected_customer, set_selected_customer] = useState(saved_form?.selected_customer || null);

  // Step 2 — contract cards
  const [contract_cards, set_contract_cards] = useState(saved_form?.contract_cards || []);
  const [loading_contracts, set_loading_contracts] = useState(false);
  const [due_date, set_due_date] = useState("");
  const [selected_ids, set_selected_ids] = useState(saved_form?.selected_ids || []);
  const [customer_details, set_customer_details] = useState(saved_form?.customer_details || null);
  const [discount, set_discount] = useState(saved_form?.discount || "");
  const [preview_card, set_preview_card] = useState(null);
  const billing_date = moment().format("MMMM DD, YYYY");

  async function fetch_customers() {
    const res = await getAllCustomers();
    if (res.data && res.data.data) {
      const options = res.data.data.map((c) => ({
        value: c.id,
        label: c.trade_name || `${c.first_name} ${c.last_name}`,
        customer_id: c.id,
        customer_name: c.trade_name || `${c.first_nfame} ${c.last_name}`,
      }));
      set_customer_options(options);
    }
  }

  async function handle_customer_select(value, option) {
    set_selected_customer({
      customer_id: option.customer_id,
      customer_name: option.customer_name,
    });
    set_contract_cards([]);
    set_selected_ids([]);
    set_customer_details(null);
    set_loading_contracts(true);
    const res = await getContractsWithUnbilled(option.customer_id);
    if (res.data && res.data.data && res.data.data.length > 0) {
      const mapped_cards = res.data.data.map((c) => {
        const terms_match = c.payment_terms
          ? c.payment_terms.match(/\d+/)
          : null;
        const terms = terms_match ? parseInt(terms_match[0]) : 0;
        const auto_due =
          terms > 0 ? moment().add(terms, "days").format("YYYY-MM-DD") : "";
        return { ...c, expanded: false, due_date: auto_due };
      });
      set_contract_cards(mapped_cards);
      set_customer_details(res.data.customer || null);
    } else {
      set_contract_cards([]);
      set_customer_details(null);
      toast("No unbilled contracts found for this customer.", {
        style: toastStyle(),
      });
    }
    set_loading_contracts(false);
  }

  function handle_customer_clear() {
    set_selected_customer(null);
    set_contract_cards([]);
    set_selected_ids([]);
    set_customer_details(null);
  }

  async function handle_confirm() {
    if (!selected_customer || selected_ids.length === 0) return;
    const seen = new Set();
const selected_cards = contract_cards.filter((c) => {
  const key = `${c.contract_id}_${c.period_start}`;
  if (!selected_ids.includes(key)) return false;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
    const missing = selected_cards.some((c) => !c.due_date);
    if (missing) {
      toast.error("Please select a due date for all selected contracts.", {
        style: toastStyle(),
      });
      return;
    }
    set_is_clicked(true);
    const payload = {
      customer_id: selected_customer.customer_id,
      discount: parseFloat(discount || 0),
      contracts: selected_cards.map((c) => ({
        contract_id: c.contract_id,
        period_start: c.period_start,
        period_end: c.period_end,
        due_date: c.due_date,
      })),
    };
    const res = await createBatchBilling(payload);
    if (res.data && res.data.status === "success") {
      toast.success("Billing generated successfully!", { style: toastStyle() });
      setTimeout(() => navigate("/billings"), 1000);
    } else {
      toast.error("Failed to generate billing.", { style: toastStyle() });
    }
    set_is_clicked(false);
  }

  useEffect(() => {
    fetch_customers();
  }, []);

  const fmt = (val) =>
    `₱ ${parseFloat(val || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

  return (
    <div>
      <div className="page">
        <Navbar
          onCollapse={(is_inactive) => set_inactive(is_inactive)}
          active={"BILLINGS"}
        />
      </div>
      <div className={`manager-container ${inactive ? "inactive" : "active"}`}>
        {/* Header */}
        <div className="add-customer-header">
          <div>
            <div className="add-customer-breadcrumb">
              <span
                className="breadcrumb-link"
                onClick={() => navigate("/billings")}
              >
                Billings
              </span>
              <span className="breadcrumb-sep">›</span>
              <span className="breadcrumb-current">Generate Billing</span>
            </div>
            <h1 className="page-title">Generate Billing</h1>
            <p className="page-subtitle">
              Select a customer and billing month to generate
            </p>
          </div>
          <div className="add-customer-actions">
            <button
              className="cancel-btn"
              onClick={() => navigate("/billings")}
            >
              Cancel
            </button>
            <button
              className="save-btn"
              onClick={handle_confirm}
              disabled={selected_ids.length === 0 || is_clicked}
            >
              {is_clicked ? "Saving..." : "Confirm & Save"}
            </button>
          </div>
        </div>

        {/* Billing Information */}
        <div className="biodata-card mb-4">
          <div className="biodata-section-label">Billing Information</div>
          <Row
            className="nc-modal-custom-row"
            style={{ alignItems: "flex-end" }}
          >
            <Col xs={12} md={6}>
              <div className="field-label">
                CUSTOMER <span className="required-icon">*</span>
              </div>
              <AntSelect
                showSearch
                allowClear
                style={{ width: "100%" }}
                placeholder="Search customer..."
                filterOption={(input, option) =>
                  option.label.toLowerCase().includes(input.toLowerCase())
                }
                onSelect={handle_customer_select}
                onClear={handle_customer_clear}
                options={customer_options}
              />
            </Col>
            <Col xs={12} md={6}>
              <div className="field-label">BILLING DATE</div>
              <div className="detail-value" style={{ paddingTop: 6 }}>
                {billing_date}
              </div>
            </Col>
          </Row>
        </div>
        {/* Loading state */}
        {loading_contracts && (
          <div className="biodata-card mb-4 text-center py-4">
            <span className="page-subtitle">Loading contracts...</span>
          </div>
        )}

        {/* Customer Details */}
        {!loading_contracts && customer_details && (
          <div className="biodata-card mb-4">
            <div className="biodata-section-label">Customer Details</div>
            <Row className="nc-modal-custom-row mt-2">
              <Col xs={12} md={4}>
                <div className="field-label">TRADE NAME</div>
                <div className="detail-value">
                  {customer_details.trade_name || "—"}
                </div>
              </Col>
              <Col xs={12} md={4}>
                <div className="field-label">ADDRESS</div>
                <div className="detail-value">
                  {customer_details.trade_address || "—"}
                </div>
              </Col>
              <Col xs={12} md={4}>
                <div className="field-label">TIN</div>
                <div className="detail-value">
                  {customer_details.tin || "—"}
                </div>
              </Col>
            </Row>
          </div>
        )}

        {/* Unbilled Contracts Table */}
        {!loading_contracts && contract_cards.length > 0 && (
          <div className="biodata-card mb-4">
            <div className="biodata-section-label">
              Unbilled Contracts ({contract_cards.length})
            </div>
            <div
              className="table-responsive mt-3"
              style={{ maxHeight: 320, overflowY: "auto" }}
            >
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead style={{ position: "sticky", top: 0, zIndex: 1 }}>
                  <tr style={{ backgroundColor: "#1a2e40" }}>
                    <th style={{ padding: "10px 12px", width: 40 }}>
                      <input
                        type="checkbox"
                        checked={
                          contract_cards.length > 0 &&
                          selected_ids.length === contract_cards.length
                        }
                        onChange={(e) =>
                          set_selected_ids(
                            e.target.checked
                              ? contract_cards.map(
                                  (c) => `${c.contract_id}_${c.period_start}`,
                                )
                              : [],
                          )
                        }
                      />
                    </th>
                    {[
                      "CONTRACT NO.",
                      "BILLING MONTH",
                      "START DATE",
                      "END DATE",
                      "GRAND TOTAL",
                      "DUE DATE",
                    ].map((h) => (
                      <th
                        key={h}
                        style={{
                          padding: "10px 12px",
                          color: "#ffffff",
                          fontFamily: "var(--primary-font-bold)",
                          fontSize: 13,
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                          textAlign: h === "GRAND TOTAL" ? "right" : "left",
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {contract_cards.map((card) => {
                    const row_key = `${card.contract_id}_${card.period_start}`;
                    const is_checked = selected_ids.includes(row_key);
                    return (
                      <tr
                        key={row_key}
                        style={{
                          backgroundColor: is_checked ? "#f0fbfd" : "transparent",
                          cursor: "pointer",
                        }}
                        onClick={() => set_preview_card(card)}
                      >
                        <td
                          style={{
                            padding: "8px 12px",
                            borderBottom: "1px solid #f0f0f0",
                          }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={is_checked}
                            onChange={(e) =>
                              set_selected_ids((prev) =>
                                e.target.checked
                                  ? [...prev, row_key]
                                  : prev.filter((id) => id !== row_key),
                              )
                            }
                          />
                        </td>
                        <td
                          style={{
                            padding: "8px 12px",
                            borderBottom: "1px solid #f0f0f0",
                            fontFamily: "var(--primary-font-medium)",
                            fontSize: 13,
                            color: "#444",
                          }}
                        >
                          {card.contract_number}
                        </td>
                        <td
                          style={{
                            padding: "8px 12px",
                            borderBottom: "1px solid #f0f0f0",
                            fontFamily: "var(--primary-font-medium)",
                            fontSize: 13,
                            color: "#444",
                          }}
                        >
                          {card.billing_month}
                        </td>
                        <td
                          style={{
                            padding: "8px 12px",
                            borderBottom: "1px solid #f0f0f0",
                            fontFamily: "var(--primary-font-medium)",
                            fontSize: 13,
                            color: "#444",
                          }}
                        >
                          {dayjs(card.start_date).format("MMM D, YYYY")}
                        </td>
                        <td
                          style={{
                            padding: "8px 12px",
                            borderBottom: "1px solid #f0f0f0",
                            fontFamily: "var(--primary-font-medium)",
                            fontSize: 13,
                            color: "#444",
                          }}
                        >
                          {card.end_date
                            ? dayjs(card.end_date).format("MMM D, YYYY")
                            : "Open-ended"}
                        </td>
                        <td
                          style={{
                            padding: "8px 12px",
                            borderBottom: "1px solid #f0f0f0",
                            fontFamily: "var(--primary-font-medium)",
                            fontSize: 13,
                            color: "#444",
                            textAlign: "right",
                          }}
                        >
                          {fmt(card.summary?.grand_total || 0)}
                        </td>
                        <td
                          style={{
                            padding: "8px 12px",
                            borderBottom: "1px solid #f0f0f0",
                          }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <AntDatePicker
                            value={card.due_date ? dayjs(card.due_date) : null}
                            onChange={(date) =>
                              set_contract_cards((prev) =>
                                prev.map((c) =>
                                  c.contract_id === card.contract_id &&
                                  c.period_start === card.period_start
                                    ? {
                                        ...c,
                                        due_date: date
                                          ? date.format("YYYY-MM-DD")
                                          : "",
                                      }
                                    : c,
                                ),
                              )
                            }
                            format="MMM DD, YYYY"
                            placeholder="Due date"
                            style={{ width: 150 }}
                            className="nc-modal-custom-input"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Discount */}
        {!loading_contracts && contract_cards.length > 0 && (
          <div className="biodata-card mb-4">
            <div className="biodata-section-label">Discount</div>
            <Row className="nc-modal-custom-row mt-2">
              <Col xs={12} md={4}>
                <div className="field-label">DISCOUNT AMOUNT (optional)</div>
                <input
                  type="number"
                  className="nc-modal-custom-input"
                  placeholder="0.00"
                  value={discount}
                  min={0}
                  onChange={(e) => set_discount(e.target.value)}
                  style={{ width: "100%" }}
                />
              </Col>
            </Row>
          </div>
        )}

        {/* Billing Summary */}
        {!loading_contracts && contract_cards.length > 0 && (() => {
          const selected_cards = contract_cards.filter((c) =>
            selected_ids.includes(`${c.contract_id}_${c.period_start}`)
          );
          const fixed_rate_total      = selected_cards.reduce((sum, c) => sum + parseFloat(c.summary?.monthly_rate || 0), 0);
          const excess_trip_total     = selected_cards.reduce((sum, c) => sum + parseFloat(c.summary?.excess_trip_total || 0), 0);
          const fuel_surcharge_total  = selected_cards.reduce((sum, c) => sum + parseFloat(c.summary?.fuel_surcharge_total || 0), 0);
          const grand_total           = fixed_rate_total + excess_trip_total + fuel_surcharge_total;
          const discount_val          = parseFloat(discount || 0);
          const final_amount          = Math.max(0, grand_total - discount_val);
          return (
            <div className="biodata-card mb-4">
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
                      { label: "Fixed Rate Total",      value: fmt(fixed_rate_total) },
                      { label: "Excess Trip Total",     value: fmt(excess_trip_total) },
                      { label: "Fuel Surcharge Total",  value: fmt(fuel_surcharge_total) },
                    ].map((row) => (
                      <tr key={row.label}>
                        <td style={{ padding: "8px 12px", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>{row.label}</td>
                        <td style={{ padding: "8px 12px", textAlign: "right", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>{row.value}</td>
                      </tr>
                    ))}
                    <tr style={{ borderTop: "2px solid #edf0f4" }}>
                      <td style={{ padding: "10px 12px", fontFamily: "var(--primary-font-bold)", fontSize: 14, color: "#1a2e40" }}>TOTAL AMOUNT</td>
                      <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--primary-font-bold)", fontSize: 16, color: "#5ac8e1" }}>{fmt(grand_total)}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: "8px 12px", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>Discount</td>
                      <td style={{ padding: "8px 12px", textAlign: "right", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#dc3545" }}>- {fmt(discount_val)}</td>
                    </tr>
                    <tr style={{ borderTop: "2px solid #edf0f4" }}>
                      <td style={{ padding: "10px 12px", fontFamily: "var(--primary-font-bold)", fontSize: 14, color: "#1a2e40" }}>GRAND TOTAL</td>
                      <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--primary-font-bold)", fontSize: 16, color: "#5ac8e1" }}>{fmt(final_amount)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Billing Preview Modal */}
      {preview_card && (
        <div
          style={{
            position: "fixed", top: 0, left: 0, width: "100%", height: "100%",
            backgroundColor: "rgba(0,0,0,0.5)", zIndex: 9999,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
          onClick={() => set_preview_card(null)}
        >
          <div
            style={{
              background: "#fff", borderRadius: 12, width: "98%", maxWidth: 1200,
              maxHeight: "85vh", overflowY: "auto", padding: 24,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <div style={{ fontFamily: "var(--primary-font-bold)", fontSize: 16, color: "#1a2e40" }}>
                  {preview_card.contract_number} — {preview_card.billing_month}
                </div>
                <div style={{ fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#7a8fa6", marginTop: 2 }}>
                  {dayjs(preview_card.period_start).format("MMM D")} – {dayjs(preview_card.period_end).format("MMM D, YYYY")}
                </div>
              </div>
              <button
                type="button"
                className="cancel-btn"
                onClick={() => set_preview_card(null)}
              >
                Close
              </button>
            </div>

            {/* Trip Breakdown */}
            <div style={{ marginBottom: 16 }}>
              <div className="biodata-section-label">Trip Breakdown ({preview_card.trips?.length || 0} trips)</div>
              {preview_card.trips?.length === 0 ? (
                <p className="page-subtitle mt-2">No trips logged for this billing cycle.</p>
              ) : (
                <FinanceTable type="trips" tableData={preview_card.trips || []} showLoader={false} />
              )}
            </div>

            {/* Billing Summary */}
            <div>
              <div className="biodata-section-label">Billing Summary</div>
              <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12 }}>
                <thead>
                  <tr style={{ backgroundColor: "#1a2e40" }}>
                    <th style={{ padding: "10px 12px", color: "#ffffff", fontFamily: "var(--primary-font-bold)", fontSize: 13, textTransform: "uppercase", letterSpacing: "0.04em", width: "60%" }}>Description</th>
                    <th style={{ padding: "10px 12px", color: "#ffffff", fontFamily: "var(--primary-font-bold)", fontSize: 13, textTransform: "uppercase", letterSpacing: "0.04em", textAlign: "right" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: "Monthly Rate",         value: fmt(preview_card.summary?.monthly_rate) },
                    { label: "Excess Trip Total",    value: fmt(preview_card.summary?.excess_trip_total) },
                    { label: "Fuel Surcharge Total", value: fmt(preview_card.summary?.fuel_surcharge_total) },
                  ].map((row) => (
                    <tr key={row.label}>
                      <td style={{ padding: "8px 12px", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>{row.label}</td>
                      <td style={{ padding: "8px 12px", textAlign: "right", borderBottom: "1px solid #f0f0f0", fontFamily: "var(--primary-font-medium)", fontSize: 13, color: "#444" }}>{row.value}</td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: "2px solid #edf0f4" }}>
                    <td style={{ padding: "10px 12px", fontFamily: "var(--primary-font-bold)", fontSize: 14, color: "#1a2e40" }}>GRAND TOTAL</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "var(--primary-font-bold)", fontSize: 16, color: "#5ac8e1" }}>{fmt(preview_card.summary?.grand_total)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}