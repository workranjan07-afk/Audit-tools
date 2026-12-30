import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CompleteAuditReport } from '../types/audit';

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportKeywordsCsv(report: CompleteAuditReport) {
  const headers = ['Keyword', 'Cluster', 'Type', 'Intent', 'Relevance', 'Competition', 'Opportunity', 'Suggested Landing Page'];
  const rows = report.ai.keywordOpportunities.map((k) => [
    k.keyword,
    k.cluster,
    k.type,
    k.intent,
    k.relevance,
    k.competition,
    k.opportunity,
    k.suggestedLandingPage,
  ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  downloadBlob(csv, `adrush-keywords-${report.crawl.hostname}.csv`, 'text/csv;charset=utf-8;');
}

export function exportTechnicalChecklistCsv(report: CompleteAuditReport) {
  const headers = ['Check', 'Category', 'Status', 'Measured Value', 'Priority', 'Affected URL', 'Description', 'Suggested Fix'];
  const rows = report.technicalChecklist.map((t) => [
    t.title,
    t.category,
    t.status.replace('_', ' '),
    t.measuredValue || '',
    t.priority,
    t.affectedUrl,
    t.description,
    t.suggestedFix,
  ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
  downloadBlob(csv, `adrush-technical-seo-${report.crawl.hostname}.csv`, 'text/csv;charset=utf-8;');
}

export function exportAuditPdf(report: CompleteAuditReport) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(8, 8, 8);
  doc.rect(0, 0, pageWidth, 118, 'F');
  doc.setFillColor(255, 214, 0);
  doc.rect(40, 32, 6, 48, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('AD RUSH', 58, 52);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(255, 214, 0);
  doc.text('DIGITAL GROWTH INTELLIGENCE — WEBSITE AUDIT REPORT', 58, 70);

  doc.setTextColor(180, 180, 180);
  doc.setFontSize(9);
  const dateLabel = new Date(report.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  doc.text(`${report.crawl.finalUrl}  ·  ${dateLabel}${report.isDemo ? '  ·  DEMO SAMPLE' : ''}`, 58, 88);

  // Overall score block on right
  doc.setTextColor(255, 214, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(34);
  doc.text(`${report.scores.overall}`, pageWidth - 52, 62, { align: 'right' });
  doc.setFontSize(9);
  doc.setTextColor(200, 200, 200);
  doc.text('OVERALL / 100', pageWidth - 52, 78, { align: 'right' });

  let y = 148;

  // Business context
  doc.setTextColor(20, 20, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Executive Summary & Business Context', 40, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(60, 60, 60);
  const contextLine = `Business: ${report.input.businessName || report.crawl.hostname}  |  Industry: ${report.input.industry}  |  Market: ${report.input.targetLocation ? `${report.input.targetLocation}, ` : ''}${report.input.targetCountry}`;
  doc.text(contextLine, 40, y);
  y += 16;

  const summaryLines = doc.splitTextToSize(report.ai.executiveSummary, pageWidth - 80);
  doc.text(summaryLines, 40, y);
  y += summaryLines.length * 13 + 18;

  // Scorecard table
  autoTable(doc, {
    startY: y,
    head: [['Audit Module', 'Score', 'Data Source', 'Top Priority Action']],
    body: Object.values(report.scoresMeta).map((m) => [
      m.label,
      m.score !== null ? `${m.score} / 100` : 'Unavailable',
      m.dataSource,
      m.topAction,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [23, 23, 23], textColor: [255, 214, 0], fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 30, 30] },
    margin: { left: 40, right: 40 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 26;

  // Technical SEO Checklist
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(20, 20, 20);
  doc.text('Technical SEO Checklist', 40, y);
  autoTable(doc, {
    startY: y + 10,
    head: [['Check', 'Status', 'Measured', 'Suggested Fix']],
    body: report.technicalChecklist.map((c) => [
      c.title,
      c.status.replace('_', ' ').toUpperCase(),
      c.measuredValue || '-',
      c.suggestedFix,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [23, 23, 23], textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [35, 35, 35] },
    margin: { left: 40, right: 40 },
  });

  // New page for Keywords & Recommendations
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(20, 20, 20);
  doc.text('Keyword Opportunities', 40, 48);
  autoTable(doc, {
    startY: 58,
    head: [['Keyword', 'Intent', 'Type', 'Relevance', 'Opportunity']],
    body: report.ai.keywordOpportunities.map((k) => [
      k.keyword,
      k.intent,
      k.type.replace('_', ' '),
      k.relevance,
      k.opportunity,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [23, 23, 23], textColor: [255, 214, 0], fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 40, right: 40 },
  });

  let nextY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Priority Action Plan', 40, nextY);
  autoTable(doc, {
    startY: nextY + 10,
    head: [['Priority', 'Module', 'Action Item', 'Difficulty', 'Status']],
    body: report.recommendations.map((r) => [
      r.priority.replace('_', ' ').toUpperCase(),
      r.module,
      r.title,
      r.difficulty,
      r.status.replace('_', ' '),
    ]),
    theme: 'grid',
    headStyles: { fillColor: [23, 23, 23], textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 40, right: 40 },
  });

  nextY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24;
  if (nextY > 680) {
    doc.addPage();
    nextY = 48;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('GEO, AEO & Local SEO Summary', 40, nextY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  const tailText = doc.splitTextToSize(
    `GEO: ${report.ai.geoAnalysis.summary}\n\nAEO: ${report.ai.aeoAnalysis.summary}\n\nLocal SEO: ${report.ai.localSeoAnalysis.summary}\n\nUnavailable Third-Party Metrics:\n- ${report.unavailableMetrics.join('\n- ')}`,
    pageWidth - 80,
  );
  doc.text(tailText, 40, nextY + 16);

  doc.save(`adrush-audit-report-${report.crawl.hostname}.pdf`);
}
