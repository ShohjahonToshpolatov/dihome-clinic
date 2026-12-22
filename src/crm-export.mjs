import ExcelJS from "exceljs";
import { permit, fail } from "./errors.mjs";
import { translate } from "../public/i18n.mjs";
export async function exportCrmXlsx(c, type, data, actor, locale = "uz-Latn") {
  permit(actor, ["admin", "manager", "doctor", "reception", "cashier"]);
  const wb = new ExcelJS.Workbook();
  wb.creator = "DiHome Medical Hospital";
  wb.created = c.now();
  const t = (k) => translate(k, locale);
  function sheet(name, columns, rows) {
    const s = wb.addWorksheet(
      t(name)
        .replace(/[\[\]\*?:/\\]/g, " ")
        .slice(0, 31),
    );
    s.columns = columns.map(([key, label]) => ({
      key,
      header: t(label),
      width: key.includes("name") ? 30 : 20,
    }));
    for (const row of rows)
      s.addRow(
        Object.fromEntries(columns.map(([key]) => [key, row[key] ?? ""])),
      );
    s.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    s.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF087F72" },
    };
    s.views = [{ state: "frozen", ySplit: 1 }];
    s.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: Math.max(1, s.rowCount), column: columns.length },
    };
    for (const row of s.getRows(2, Math.max(0, s.rowCount - 1)) || [])
      row.eachCell((cell) => {
        if (typeof cell.value === "number") cell.numFmt = "#,##0";
      });
    return s;
  }
  if (type === "report") {
    const r = c.crmReport(data, actor);
    sheet(
      "financial_overview",
      [
        ["label", "field"],
        ["amount", "amount"],
      ],
      [
        { label: t("received"), amount: r.received },
        { label: t("refunded"), amount: r.refunded },
        { label: t("net_received"), amount: r.net_received },
        { label: t("billed"), amount: r.billed },
        { label: t("unattributed_payments"), amount: r.unattributed_received },
      ],
    );
    sheet(
      "doctor_performance",
      [
        ["name", "doctor"],
        ["visits", "visit_count"],
        ["billed", "billed"],
        ["received", "received"],
        ["refunded", "refunded"],
      ],
      r.performance,
    );
    sheet(
      "transactions",
      [
        ["created_at", "date"],
        ["patient_name", "patient"],
        ["doctor_name", "doctor"],
        ["kind", "kind"],
        ["method", "method"],
        ["amount", "amount"],
      ],
      r.payments.map((p) => ({
        ...p,
        kind: t(p.kind),
        method: t(p.method === "transfer" ? "transfer_method" : p.method),
      })),
    );
  } else if (type === "patients") {
    permit(actor, ["admin", "manager", "doctor"]);
    const own = actor.role === "doctor",
      rows = c
        .all(
          "SELECT p.* FROM patients p" +
            (own
              ? " WHERE EXISTS(SELECT 1 FROM appointments a WHERE a.patient_id=p.id AND a.doctor_id=?)"
              : "") +
            " ORDER BY p.id DESC",
          ...(own ? [actor.id] : []),
        )
        .map((p) => ({
          ...p,
          ...(own ? c.doctorAccount(p.id, actor.id) : c.account(p.id)),
        }));
    sheet(
      "nav.patients",
      [
        ["chart_number", "chart_number"],
        ["name", "name"],
        ["phone", "phone"],
        ["charges", "billed"],
        ["paid", "received"],
        ["debt", "debt"],
        ["credit", "credit"],
      ],
      rows,
    );
  } else if (type === "followups") {
    permit(actor, ["admin", "manager", "reception", "doctor"]);
    sheet(
      "nav.followups",
      [
        ["patient_name", "patient"],
        ["phone", "phone"],
        ["doctor_name", "doctor"],
        ["due_date", "next_visit"],
        ["note", "note"],
      ],
      c.crmState(actor).followups,
    );
  } else if (type === "visits") {
    permit(actor, ["admin", "manager", "reception", "doctor"]);
    sheet(
      "nav.visits",
      [
        ["number", "visit_number"],
        ["patient_name", "patient"],
        ["doctor_name", "doctor"],
        ["visit_at", "date"],
        ["status", "status"],
        ["total", "total"],
      ],
      c.crmState(actor).visits,
    );
  } else fail("invalid_export");
  c.audit(actor, "export.xlsx", type);
  return Buffer.from(await wb.xlsx.writeBuffer());
}
