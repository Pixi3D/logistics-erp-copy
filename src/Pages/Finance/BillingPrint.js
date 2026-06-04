import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../../Components/Navbar/Navbar";
import { getBillingDetails } from "../../Helpers/apiCalls/Finance/billingApi";
import { toastStyle } from "../../Helpers/Utils/Common";
import toast from "react-hot-toast";
import moment from "moment";
import "../Manage/Manage.css";

const fmt = (val) =>
  `PHP ${parseFloat(val || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}`;

export default function BillingPrint() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [inactive, set_inactive] = useState(true);
  const [billing, set_billing] = useState(null);
  const [is_loading, set_is_loading] = useState(true);

  async function fetch_billing() {
    set_is_loading(true);
    const response = await getBillingDetails(id);
    if (response.data && response.data.data) {
      set_billing(response.data.data);
    } else {
      toast.error("Failed to load billing details.", { style: toastStyle() });
      navigate("/billings");
    }
    set_is_loading(false);
  }

  useEffect(() => { fetch_billing(); }, []);

  function handle_print() {
    toast.loading("Preparing invoice...", { style: toastStyle() });
    setTimeout(() => {
      toast.dismiss();
      const prev_title = document.title;
      document.title = billing?.billing_number || "Invoice";
      const print_contents = document.getElementById("printablediv").innerHTML;
      const original_contents = document.body.innerHTML;
      document.body.innerHTML = print_contents;
      window.print();
      document.body.innerHTML = original_contents;
      document.title = prev_title;
      window.location.reload();
    }, 800);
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

  const trips = billing.trips || [];

  return (
    <div>
      <div className="page">
        <Navbar onCollapse={(v) => set_inactive(v)} active={"FINANCE"} />
      </div>

      <div className={`manager-container ${inactive ? "inactive" : "active"}`}>

        {/* Action bar — hidden on print */}
        <div className="d-flex justify-content-end gap-2 mb-3" id="print-actions">
          <button type="button" className="cancel-btn" onClick={() => navigate("/billings")}>Back</button>
          <button type="button" className="save-btn" onClick={handle_print}>Print</button>
        </div>

        {/* Printable area */}
        <div
          id="printablediv"
          style={{
            background: "#fff",
            padding: "32px 40px",
            fontFamily: "Arial, sans-serif",
            color: "#2d3e4e",
            maxWidth: 780,
            margin: "0 auto",
            fontSize: 12,
          }}
        >
          <style>{`
            @media print {
              #print-actions { display: none !important; }
              body { margin: 0; padding: 0; }
              @page { size: A4; margin: 16mm 14mm; }
            }
            .p-divider { border: none; border-top: 1.5px solid #2d3e4e; margin: 10px 0; }
            .p-divider-light { border: none; border-top: 1px solid #e0e4e8; margin: 6px 0; }
            .section-title {
              font-size: 11px;
              font-weight: bold;
              color: #1a2e40;
              letter-spacing: 0.06em;
              text-transform: uppercase;
              margin-bottom: 5px;
              margin-top: 12px;
            }
            th.print-th {
              padding: 6px 8px;
              background: #1a2e40;
              color: #fff;
              font-size: 10px;
              text-transform: uppercase;
              letter-spacing: 0.04em;
              font-weight: bold;
            }
            td.print-td {
              padding: 5px 8px;
              font-size: 11px;
              color: #2d3e4e;
              border-bottom: 1px solid #eef0f2;
            }
          `}</style>

          {/* ── HEADER ── */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: "bold", color: "#1a2e40" }}>Logistics Corp.</div>
              <div style={{ fontSize: 11, color: "#555", marginTop: 2 }}>Cebu City, Philippines</div>
              <div style={{ fontSize: 11, color: "#555" }}>TIN: —</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 42, fontWeight: "bold", color: "#78DBF9", lineHeight: 1 }}>INVOICE</div>
              <div style={{ fontSize: 13, fontWeight: "bold", color: "#1a2e40", marginTop: 2 }}>{billing.billing_number}</div>
              <div style={{ fontSize: 11, color: "#555", marginTop: 4 }}>
                <span style={{ fontWeight: "bold" }}>BILLING DATE: </span>
                {billing.billing_date ? moment(billing.billing_date).format("MMMM DD, YYYY") : "—"}
              </div>
              <div style={{ fontSize: 11, color: "#555" }}>
                <span style={{ fontWeight: "bold" }}>DUE DATE: </span>
                {billing.due_date ? moment(billing.due_date).format("MMMM DD, YYYY") : "—"}
              </div>
            </div>
          </div>

          <hr className="p-divider" />

          {/* ── BILLING DETAILS ── */}
          <div className="section-title">Billing Details</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <tbody>
              {[
                ["COMPANY",         billing.trade_name || billing.customer_name || "—"],
                ["CONTRACT NO.",    billing.contract_number || "—"],
                ["ADDRESS",         billing.trade_address || "—"],
                ["TIN",             billing.tin || "—"],
                ["BILLING PERIOD",  billing.billing_period_start && billing.billing_period_end
                  ? `${moment(billing.billing_period_start).format("MMM D")} – ${moment(billing.billing_period_end).format("MMM D, YYYY")}`
                  : "—"],
              ].map(([label, value]) => (
                <tr key={label}>
                  <td style={{ width: "22%", padding: "3px 0", fontSize: 11, color: "#777", fontWeight: "bold" }}>{label}</td>
                  <td style={{ padding: "3px 0", fontSize: 11, color: "#2d3e4e" }}>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* ── TRIP BREAKDOWN ── */}
          <div className="section-title">Trip Breakdown ({trips.length} trips)</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {[
                  ["Trip No.",        false],
                  ["Date",            false],
                  ["Origin",          false],
                  ["Destination",     false],
                  ["Distance (km)",   false],
                  ["Fuel Surcharge",  true],
                  ["Excess Charge",   true],
                ].map(([h, right]) => (
                  <th key={h} className="print-th" style={{ textAlign: right ? "right" : "left" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {trips.length === 0 ? (
                <tr><td colSpan={7} style={{ padding: "8px", fontSize: 11, color: "#888", textAlign: "center" }}>No trips recorded.</td></tr>
              ) : (
                trips.map((t, i) => (
                  <tr key={i} style={{ background: i % 2 === 0 ? "#f9fbfc" : "#fff" }}>
                    <td className="print-td">{t.trip_number || "—"}</td>
                    <td className="print-td">{t.trip_date ? moment(t.trip_date).format("MMM D, YYYY") : "—"}</td>
                    <td className="print-td">{t.origin || "—"}</td>
                    <td className="print-td">{t.destination || "—"}</td>
                    <td className="print-td">{t.distance_km || "—"}</td>
                    <td className="print-td" style={{ textAlign: "right" }}>{fmt(t.fuel_surcharge)}</td>
                    <td className="print-td" style={{ textAlign: "right" }}>{fmt(t.excess_charge)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* ── BILLING SUMMARY ── */}
          <div className="section-title">Billing Summary</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th className="print-th" style={{ width: "70%", textAlign: "left" }}>Description</th>
                <th className="print-th" style={{ textAlign: "right" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Monthly Rate",         billing.monthly_rate],
                ["Excess Trip Total",    billing.excess_trip_total],
                ["Fuel Surcharge Total", billing.fuel_surcharge_total],
              ].map(([label, val], i) => (
                <tr key={label} style={{ background: i % 2 === 0 ? "#f9fbfc" : "#fff" }}>
                  <td className="print-td">{label}</td>
                  <td className="print-td" style={{ textAlign: "right" }}>{fmt(val)}</td>
                </tr>
              ))}
              <tr style={{ borderTop: "2px solid #2d3e4e" }}>
                <td style={{ padding: "6px 8px", fontWeight: "bold", fontSize: 12, color: "#1a2e40" }}>GRAND TOTAL</td>
                <td style={{ padding: "6px 8px", textAlign: "right", fontWeight: "bold", fontSize: 13, color: "#5ac8e1" }}>{fmt(billing.grand_total)}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", fontSize: 11, color: "#444" }}>Amount Paid</td>
                <td style={{ padding: "4px 8px", textAlign: "right", fontSize: 11, color: "#27ae60" }}>{fmt(billing.amount_paid)}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 8px", fontSize: 11, color: "#444" }}>Balance</td>
                <td style={{ padding: "4px 8px", textAlign: "right", fontSize: 11, color: parseFloat(billing.balance) > 0 ? "#dc3545" : "#27ae60" }}>{fmt(billing.balance)}</td>
              </tr>
            </tbody>
          </table>

          {/* ── REMARKS ── */}
          {billing.remarks && (
            <div style={{ marginTop: 10, fontSize: 11 }}>
              <span style={{ fontWeight: "bold", color: "#1a2e40", textTransform: "uppercase" }}>Remarks: </span>
              <span style={{ color: "#444" }}>{billing.remarks}</span>
            </div>
          )}

          <hr className="p-divider" style={{ marginTop: 14 }} />

          {/* ── BANK PAYMENT INFO ── */}
          <div style={{ fontSize: 11, color: "#2d3e4e", marginBottom: 10 }}>
            <div style={{ fontWeight: "bold", marginBottom: 4 }}>For check payment, deposit payment to:</div>
            <div>Bank Name: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;___________________________</div>
            <div style={{ marginTop: 3 }}>Account Number: &nbsp;___________________________</div>
            <div style={{ marginTop: 3 }}>Account Name: &nbsp;&nbsp;&nbsp;&nbsp;___________________________</div>
          </div>

          <hr className="p-divider-light" />

          {/* ── CONTACT FOOTER ── */}
          <div style={{ marginTop: 8, fontSize: 10, color: "#888", textAlign: "center" }}>
            If you have any questions about this invoice, please contact&nbsp;
            <span style={{ color: "#2d3e4e", fontWeight: "bold" }}>
              Anna Chung, 09xxxxxxxxx, logistics@address.com
            </span>
          </div>

        </div>
      </div>
    </div>
  );
}