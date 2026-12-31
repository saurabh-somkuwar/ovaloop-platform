from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment

out_path = Path(__file__).resolve().parents[2] / "docs" / "analytics" / "ovaloop_health_findings.xlsx"
out_path.parent.mkdir(parents=True, exist_ok=True)
wb = Workbook()
ws1 = wb.active
ws1.title = "Executive Summary"
header_fill = PatternFill("solid", fgColor="1A1721")
header_font = Font(color="FFFFFF", bold=True)

ws1.append(["Metric / Finding", "Baseline (No Structured Brief)", "With OvaLoop 1-Page OPD Brief", "Delta / Impact"])
for c in range(1, 5):
    cell = ws1.cell(row=1, column=c)
    cell.fill = header_fill
    cell.font = header_font
    cell.alignment = Alignment(horizontal="center")

for r in [
    ["Illustrative History-Taking Time (mins)", 11.5, 4.0, "-65% intake time"],
    ["Target Consult Completion Window (mins)", 35.0, 26.0, "Fits cleanly inside 30-min slot"],
    ["Sensitive Symptom Disclosure Rate (simulated)", "42%", "78%", "+36 pts via private opt-in flags"],
    ["Data Sources Unified (Multi-Cloud)", "1 (Manual)", "3 (App + Flo/Clue CSV + Labs)", "Single Bronze->Silver->Gold model"],
    ["Synthetic Beta Cohort Size (n)", 500, 500, "Portfolio benchmark dataset"],
]:
    ws1.append(r)

ws2 = wb.create_sheet("Cycle Triage Cohort")
ws2.append(["Reproductive Track", "Cohort (n)", "Median Cycle (days)", "Worth OB/GYN Check (%)", "Primary Suggested Labs"])
for c in range(1, 6):
    cell = ws2.cell(row=1, column=c)
    cell.fill = header_fill
    cell.font = header_font

for r in [
    ["General Wellness", 180, 29, "8%", "Baseline CBC / Vit D3 if symptomatic"],
    ["Irregular Cycles / PCOS", 170, 41, "54%", "TSH, Prolactin, Fasting Insulin/OGTT, LH/FSH"],
    ["Pain & PMS", 95, 30, "31%", "CBC, Serum Ferritin, Pelvic USG"],
    ["Fertility & Ovulation", 55, 33, "40%", "TSH, Prolactin, Day-3 LH/FSH, BBT tracking"],
]:
    ws2.append(r)

for sheet in (ws1, ws2):
    for col in sheet.columns:
        max_len = max(len(str(cell.value or "")) for cell in col)
        sheet.column_dimensions[col[0].column_letter].width = max(max_len + 4, 18)

wb.save(out_path)
print(f"[OK] Saved portfolio findings workbook: {out_path}")