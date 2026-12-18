const ACTIVE_ASSIGNMENT_STATUSES = new Set([
  'Awaiting Response', 'Assigned', 'Accepted', 'Alternative Proposed', 'Proposed',
  'Alternative Accepted', 'Donation Pending',
]);

function dateValue(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date;
}

function displayDate(value) {
  const date = dateValue(value);
  return date ? date.toLocaleString() : '—';
}

function text(value) {
  if (value === null || value === undefined || value === '') return '—';
  return String(value);
}

function donorName(donor) {
  return donor?.fullName || donor?.userSummary?.fullName || 'Donor';
}

function donorProfileRows(donor) {
  return [
    ['Donor name', donorName(donor)],
    ['Username', donor.user?.username || donor.userSummary?.username || ''],
    ['Email', donor.user?.email || donor.userSummary?.email || ''],
    ['Blood group', donor.bloodGroup],
    ['Date of birth', displayDate(donor.dateOfBirth)],
    ['Age', donor.age],
    ['Gender', donor.gender],
    ['Mobile number', donor.mobileNumber],
    ['District', donor.district],
    ['City / area', donor.cityArea],
    ['Address', donor.fullAddress || donor.user?.address || donor.userSummary?.address],
    ['Donor profile status', donor.profileStatus],
    ['User account status', donor.accountStatus],
    ['Availability', donor.availabilityStatus],
    ['Eligibility status', donor.eligibility || (donor.healthEligibilityDeclaration ? 'Self-declared eligible (requires professional assessment)' : 'Health eligibility not declared')],
    ['Health eligibility declaration', donor.healthEligibilityDeclaration ? 'Yes' : 'No'],
    ['Share consent', donor.shareConsent ? 'Granted' : 'Not granted'],
    ['Self-reported last donated date', displayDate(donor.selfReportedLastDonationDate || donor.lastDonationDate)],
    ['Total verified confirmed donations', donor.completedDonationCount || 0],
    ['Most recent verified donation', displayDate(donor.lastDonatedDate)],
    ['Active assignments', donor.activeAssignmentCount || 0],
    ['Registered', displayDate(donor.createdAt)],
    ['Last profile update', displayDate(donor.updatedAt)],
  ];
}

function donorDonationRows(donors) {
  return donors.flatMap((donor) => (donor.donationHistory || [])
    .filter((donation) => donation.confirmationStatus === 'Confirmed')
    .map((donation) => ({
      'Donor name': donorName(donor),
      'Donor ID': donor._id,
      'Request ID': donation.request?._id || donation.request || '',
      'Request code': donation.request?.requestCode || '',
      Patient: donation.request?.patientName || '',
      'Blood group': donation.request?.bloodGroup || donor.bloodGroup || '',
      'Hospital name': donation.request?.hospitalName || '',
      'Actual donation date': dateValue(donation.actualDonationDate),
      'Confirmed on': dateValue(donation.confirmationDate),
      'Confirmation status': donation.confirmationStatus,
      Notes: donation.notes || '',
    })));
}

function donorAssignmentRows(donors) {
  return donors.flatMap((donor) => (donor.assignmentHistory || []).map((assignment) => ({
    'Donor name': donorName(donor),
    'Donor ID': donor._id,
    'Assignment ID': assignment._id,
    'Request ID': assignment.bloodRequest?._id || assignment.bloodRequest || '',
    'Request code': assignment.bloodRequest?.requestCode || '',
    Patient: assignment.bloodRequest?.patientName || '',
    'Request status': assignment.bloodRequest?.status || '',
    'Assignment status': assignment.status || '',
    'Donation status': assignment.donationStatus || '',
    'Assigned on': dateValue(assignment.assignmentDate || assignment.createdAt),
    'Proposed arrival': dateValue(assignment.proposedArrivalDateTime),
    'Agreed arrival': dateValue(assignment.agreedArrivalDateTime),
    'Cancelled on': dateValue(assignment.cancelledAt),
    'Completed on': dateValue(assignment.completedAt),
    'Active assignment': ACTIVE_ASSIGNMENT_STATUSES.has(assignment.status) ? 'Yes' : 'No',
  })));
}

function requestRecordRows(requests, donations) {
  const confirmedCounts = new Map();
  for (const donation of donations) {
    if (donation.confirmationStatus !== 'Confirmed') continue;
    const requestId = String(donation.request?._id || donation.request);
    confirmedCounts.set(requestId, (confirmedCounts.get(requestId) || 0) + 1);
  }
  return requests.map((request) => ({
    'Request ID': request._id,
    'Request code': request.requestCode || '',
    'Requester name': request.requester?.fullName || '',
    'Requester username': request.requester?.username || '',
    'Requester email': request.requester?.email || '',
    'Requester mobile': request.requester?.mobileNumber || '',
    'Requester district': request.requester?.district || '',
    'Requester address': request.requester?.address || '',
    'Patient name': request.patientName,
    'Blood group': request.bloodGroup,
    'Urgency': request.urgency,
    'Hospital name': request.hospitalName,
    'Hospital address': request.hospitalAddress,
    'District': request.district,
    'City / area': request.cityArea,
    'Request date': dateValue(request.createdAt),
    'Last updated': dateValue(request.updatedAt),
    'Required date': dateValue(request.requiredDate),
    'Required time': request.requiredTime,
    'Status': request.status,
    'Fulfillment status': request.fulfillmentStatus || '',
    'Fulfillment confirmed at': dateValue(request.fulfillmentConfirmedAt),
    'Fulfillment confirmed by': request.fulfillmentConfirmedBy?.fullName || '',
    'Completed at': dateValue(request.completedAt),
    'Contact person': request.shareConsent ? request.contactPersonName : 'Not consented for sharing',
    'Contact mobile': request.shareConsent ? request.contactMobileNumber : 'Not consented for sharing',
    'Relationship to patient': request.relationshipToPatient,
    'Additional information': request.additionalInformation || '',
    'Rejection reason': request.rejectionReason || '',
    'Cancellation reason': request.cancellationReason || '',
    'Archived': request.isArchived ? 'Yes' : 'No',
    'Archived at': dateValue(request.archivedAt),
    'Archived by': request.archivedBy?.fullName || '',
    'Archive reason': request.archiveReason || '',
    'Share consent': request.shareConsent ? 'Granted' : 'Not granted',
    'Confirmed donation count': confirmedCounts.get(String(request._id)) || request.confirmedDonationCount || 0,
  }));
}

function requestAssignmentRows(assignments, requests) {
  const requestMap = new Map(requests.map((request) => [String(request._id), request]));
  return assignments.map((assignment) => {
    const request = requestMap.get(String(assignment.bloodRequest?._id || assignment.bloodRequest));
    const donor = assignment.donor;
    return {
      'Request ID': request?._id || assignment.bloodRequest?._id || assignment.bloodRequest || '',
      'Request code': request?.requestCode || '',
      'Assignment ID': assignment._id,
      'Donor name': donor?.fullName || '',
      'Donor blood group': donor?.bloodGroup || '',
      'Donor district': donor?.district || '',
      'Donor mobile (shared with consent)': donor?.shareConsent ? donor.mobileNumber || '' : '',
      'Assignment status': assignment.status || '',
      'Donation status': assignment.donationStatus || '',
      'Assigned on': dateValue(assignment.assignmentDate || assignment.createdAt),
      'Proposed arrival': dateValue(assignment.proposedArrivalDateTime),
      'Agreed arrival': dateValue(assignment.agreedArrivalDateTime),
      'Requester accepted alternative': assignment.requesterAcceptedAlternative ? 'Yes' : 'No',
      'No-show reported on': dateValue(assignment.noShowReportedAt),
      'No-show report': assignment.noShowReport || '',
      'Cancelled on': dateValue(assignment.cancelledAt),
      'Completed on': dateValue(assignment.completedAt),
    };
  });
}

function requestDonationRows(donations, requests) {
  const requestMap = new Map(requests.map((request) => [String(request._id), request]));
  return donations.map((donation) => {
    const request = requestMap.get(String(donation.request?._id || donation.request));
    return {
      'Request ID': request?._id || donation.request?._id || donation.request || '',
      'Request code': request?.requestCode || '',
      'Donation ID': donation._id,
      'Donor name': donation.donor?.fullName || '',
      'Donor blood group': donation.donor?.bloodGroup || '',
      'Assignment ID': donation.assignment?._id || donation.assignment || '',
      'Assignment status': donation.assignment?.status || '',
      'Confirmation status': donation.confirmationStatus,
      'Actual donation date': dateValue(donation.actualDonationDate),
      'Confirmed on': dateValue(donation.confirmationDate),
      Notes: donation.notes || '',
    };
  });
}

function requestTimelineRows(events, requests) {
  const requestMap = new Map(requests.map((request) => [String(request._id), request]));
  return events.map((event) => ({
    'Request code': requestMap.get(String(event.entityId))?.requestCode || '',
    'Request ID': event.entityId,
    Action: event.action,
    'Actor name': event.actor?.fullName || '',
    'Actor username': event.actor?.username || '',
    'Event date': dateValue(event.createdAt),
    Reason: event.details?.reason || '',
    'Updated fields': Object.keys(event.details?.changes || {}).join(', '),
  }));
}

function requestCorrectionRows(corrections, requests) {
  const requestMap = new Map(requests.map((request) => [String(request._id), request]));
  return corrections.map((correction) => ({
    'Request code': requestMap.get(String(correction.request))?.requestCode || '',
    'Request ID': correction.request,
    'Correction ID': correction._id,
    'Donation ID': correction.donation,
    'Requester name': correction.requester?.fullName || '',
    'Requester reason': correction.requesterReason || '',
    'Requested date': dateValue(correction.requestedDate),
    Status: correction.status,
    'Review reason': correction.reviewReason || '',
    'Reviewed by': correction.reviewedBy?.fullName || '',
    'Reviewed on': dateValue(correction.reviewedAt),
  }));
}

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function columnName(index) {
  let value = index + 1;
  let result = '';
  while (value > 0) {
    const remainder = (value - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    value = Math.floor((value - 1) / 26);
  }
  return result;
}

function cellXml(reference, value, style = 0) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const serialDate = value.getTime() / 86400000 + 25569;
    return `<c r="${reference}" s="2"><v>${serialDate}</v></c>`;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `<c r="${reference}"><v>${value}</v></c>`;
  }
  const stringValue = value === null || value === undefined ? '' : String(value);
  return `<c r="${reference}"${style ? ` s="${style}"` : ''} t="inlineStr"><is><t xml:space="preserve">${xmlEscape(stringValue)}</t></is></c>`;
}

function worksheetXml(records, widths) {
  const rows = records.length ? records : [{ Information: 'No records' }];
  const headers = Object.keys(rows[0]);
  const lastColumn = columnName(headers.length - 1);
  const lastRow = rows.length + 1;
  const columns = headers.map((header, index) => {
    const width = widths?.[index] || Math.min(48, Math.max(14, header.length + 3));
    return `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`;
  }).join('');
  const headerCells = headers.map((header, index) => cellXml(`${columnName(index)}1`, header, 1)).join('');
  const bodyRows = rows.map((record, rowIndex) => {
    const cells = headers.map((header, colIndex) => cellXml(`${columnName(colIndex)}${rowIndex + 2}`, record[header])).join('');
    return `<row r="${rowIndex + 2}">${cells}</row>`;
  }).join('');
  const filter = records.length ? `<autoFilter ref="A1:${lastColumn}${lastRow}"/>` : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="16"/><cols>${columns}</cols>
<sheetData><row r="1">${headerCells}</row>${bodyRows}</sheetData>${filter}
<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>
</worksheet>`;
}

function splitSheets(sheets) {
  const maxDataRows = 500000;
  return sheets.flatMap((sheet) => {
    const records = sheet.rows || [];
    if (records.length <= maxDataRows) return [sheet];
    const chunks = [];
    for (let offset = 0; offset < records.length; offset += maxDataRows) {
      const part = Math.floor(offset / maxDataRows) + 1;
      const suffix = ` ${part}`;
      chunks.push({
        ...sheet,
        name: `${sheet.name.slice(0, 31 - suffix.length)}${suffix}`,
        rows: records.slice(offset, offset + maxDataRows),
      });
    }
    return chunks;
  });
}

function workbookFiles(sheets) {
  const expandedSheets = splitSheets(sheets);
  const sheetNames = expandedSheets.map((sheet) => sheet.name);
  const contentTypes = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
    ...expandedSheets.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`),
    '</Types>',
  ].join('');
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets>${sheetNames.map((name, index) => `<sheet name="${xmlEscape(name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')}</sheets>
</workbook>`;
  const relationships = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${expandedSheets.map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`).join('')}
<Relationship Id="rId${expandedSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF8E142B"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border/><border><bottom style="thin"><color rgb="FFD7C8CB"/></bottom></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
  const rootRelationships = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;
  const files = {
    '[Content_Types].xml': contentTypes,
    '_rels/.rels': rootRelationships,
    'xl/workbook.xml': workbook,
    'xl/_rels/workbook.xml.rels': relationships,
    'xl/styles.xml': styles,
  };
  expandedSheets.forEach((sheet, index) => {
    files[`xl/worksheets/sheet${index + 1}.xml`] = worksheetXml(sheet.rows, sheet.widths);
  });
  return files;
}

export async function buildWorkbookArchive(sheets) {
  const { strToU8, zipSync } = await import('fflate');
  const files = Object.fromEntries(Object.entries(workbookFiles(sheets)).map(([path, content]) => [path, strToU8(content)]));
  return zipSync(files, { level: 6 });
}

async function downloadWorkbook(filename, sheets) {
  const archive = await buildWorkbookArchive(sheets);
  const blob = new Blob([archive], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function createPdf(title, filename) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const generated = new Date().toLocaleString();
  const drawHeader = () => {
    const pageWidth = doc.internal.pageSize.getWidth();
    doc.setTextColor(142, 20, 43);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text('JCI Blood Connect', 14, 12);
    doc.setFontSize(10);
    doc.text(title, 14, 19);
    doc.setTextColor(100, 100, 100);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`Generated ${generated}`, pageWidth - 14, 12, { align: 'right' });
    doc.setDrawColor(180, 30, 53);
    doc.setLineWidth(0.6);
    doc.line(14, 22, pageWidth - 14, 22);
  };
  const addTable = (heading, head, body, options = {}) => {
    if (doc.lastAutoTable) doc.addPage();
    const startY = 28;
    if (heading) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(45, 45, 45);
      doc.setFontSize(10);
      doc.text(heading, 14, startY);
    }
    autoTable(doc, {
      startY: heading ? startY + 3 : startY,
      head,
      body: body.length ? body : [['No records']],
      margin: { top: 28, bottom: 14, left: 14, right: 14 },
      styles: { font: 'helvetica', fontSize: 7.5, cellPadding: 2, overflow: 'linebreak', valign: 'top' },
      headStyles: { fillColor: [142, 20, 43], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [250, 247, 246] },
      rowPageBreak: 'avoid',
      ...options,
      didDrawPage: () => drawHeader(),
    });
  };
  const save = () => {
    const total = doc.internal.getNumberOfPages();
    for (let page = 1; page <= total; page += 1) {
      doc.setPage(page);
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text(`Page ${page} of ${total}`, pageWidth - 14, pageHeight - 7, { align: 'right' });
    }
    doc.save(filename);
  };
  return { addTable, save };
}

async function donorPdf(donors, individual) {
  const { addTable, save } = await createPdf(
    individual ? 'Individual donor profile' : 'Donor directory',
    `jci-${individual ? 'donor' : 'donors'}-${new Date().toISOString().slice(0, 10)}.pdf`,
  );
  const profiles = individual
    ? donorProfileRows(donors[0]).map(([field, value]) => [field, text(value)])
    : donors.flatMap((donor) => donorProfileRows(donor).map(([field, value]) => [donorName(donor), field, text(value)]));
  addTable(individual ? donorName(donors[0]) : 'Donor profiles', [individual ? ['Profile field', 'Information'] : ['Donor', 'Profile field', 'Information']], profiles);
  const donations = donorDonationRows(donors).map((row) => [
    row['Donor name'], row['Request code'], row.Patient, row['Hospital name'],
    displayDate(row['Actual donation date']), row['Confirmation status'], row.Notes || '—',
  ]);
  addTable('Verified confirmed donation history', [['Donor', 'Request', 'Patient', 'Hospital', 'Actual donation date', 'Status', 'Notes']], donations);
  const assignments = donorAssignmentRows(donors).map((row) => [
    row['Donor name'], row['Request code'], row.Patient, row['Assignment status'], row['Donation status'],
    displayDate(row['Assigned on']), displayDate(row['Proposed arrival']), displayDate(row['Agreed arrival']),
    row['Active assignment'],
  ]);
  addTable('Assignment history', [['Donor', 'Request', 'Patient', 'Assignment status', 'Donation status', 'Assigned', 'Proposed arrival', 'Agreed arrival', 'Active']], assignments);
  save();
}

export async function exportDonors(donors, format, individual = false) {
  if (format === 'pdf') return donorPdf(donors, individual);
  const profileRows = donors.map((donor) => ({
    'Donor ID': donor._id,
    'Donor name': donorName(donor),
    Username: donor.user?.username || donor.userSummary?.username || '',
    Email: donor.user?.email || donor.userSummary?.email || '',
    'Blood group': donor.bloodGroup || '',
    'Date of birth': dateValue(donor.dateOfBirth),
    Age: donor.age ?? '',
    Gender: donor.gender || '',
    'Mobile number': donor.mobileNumber || '',
    District: donor.district || '',
    'City / area': donor.cityArea || '',
    Address: donor.fullAddress || donor.user?.address || donor.userSummary?.address || '',
    'Donor profile status': donor.profileStatus || '',
    'User account status': donor.accountStatus || '',
    Availability: donor.availabilityStatus || '',
    'Eligibility status': donor.eligibility || (donor.healthEligibilityDeclaration ? 'Self-declared eligible (requires professional assessment)' : 'Health eligibility not declared'),
    'Health eligibility declaration': donor.healthEligibilityDeclaration ? 'Yes' : 'No',
    'Share consent': donor.shareConsent ? 'Granted' : 'Not granted',
    'Self-reported last donated date': dateValue(donor.selfReportedLastDonationDate || donor.lastDonationDate),
    'Total verified confirmed donations': donor.completedDonationCount || 0,
    'Most recent verified donation': dateValue(donor.lastDonatedDate),
    'Active assignments': donor.activeAssignmentCount || 0,
    Registered: dateValue(donor.createdAt),
    'Last profile update': dateValue(donor.updatedAt),
  }));
  return downloadWorkbook(`jci-${individual ? 'donor' : 'donors'}-${new Date().toISOString().slice(0, 10)}.xlsx`, [
    { name: 'Donors', rows: profileRows, widths: [26, 34] },
    { name: 'Donation history', rows: donorDonationRows(donors) },
    { name: 'Assignments', rows: donorAssignmentRows(donors) },
  ]);
}

export async function exportRequests(data, format, individual = false) {
  const requests = data.requests || [];
  const assignments = data.assignments || [];
  const donations = data.donations || [];
  const timeline = data.timeline || [];
  const corrections = data.corrections || [];
  if (format === 'pdf') {
    const { addTable, save } = await createPdf(
      individual ? 'Individual blood request' : 'Blood request directory',
      `jci-${individual ? 'blood-request' : 'blood-requests'}-${new Date().toISOString().slice(0, 10)}.pdf`,
    );
    const profiles = requests.flatMap((request) => requestRecordRows([request], donations).flatMap((record) => Object.entries(record).map(([field, value]) => [
      request.requestCode || request._id, field, value instanceof Date ? displayDate(value) : text(value),
    ])));
    addTable(individual ? (requests[0]?.requestCode || 'Request details') : 'Request details', [['Request', 'Field', 'Information']], profiles);
    addTable('Donor assignments and responses', [[
      'Request', 'Assignment', 'Donor', 'Blood group', 'District', 'Response status', 'Donation status',
      'Assigned', 'Proposed arrival', 'Agreed arrival', 'Alternative accepted', 'Consent-shared mobile', 'No-show report',
    ]], assignments.map((item) => [
      requests.find((request) => String(request._id) === String(item.bloodRequest?._id || item.bloodRequest))?.requestCode || '',
      item._id, item.donor?.fullName || '—', item.donor?.bloodGroup || '—', item.donor?.district || '—',
      item.status || '—', item.donationStatus || '—', displayDate(item.assignmentDate || item.createdAt),
      displayDate(item.proposedArrivalDateTime), displayDate(item.agreedArrivalDateTime),
      item.requesterAcceptedAlternative ? 'Accepted' : 'Not accepted',
      item.donor?.shareConsent ? item.donor.mobileNumber || '—' : 'Not shared',
      item.noShowReport || '—',
    ]));
    addTable('Donation records', [['Request', 'Donor', 'Assignment status', 'Confirmation status', 'Actual donation date', 'Confirmed on', 'Notes']], donations.map((item) => [
      requests.find((request) => String(request._id) === String(item.request?._id || item.request))?.requestCode || '',
      item.donor?.fullName || '—', item.assignment?.status || '—', item.confirmationStatus || '—',
      displayDate(item.actualDonationDate), displayDate(item.confirmationDate), item.notes || '—',
    ]));
    addTable('Request history', [['Request', 'Action', 'Actor', 'Date', 'Reason', 'Updated fields']], timeline.map((item) => [
      requests.find((request) => String(request._id) === String(item.entityId))?.requestCode || '',
      item.action || '—', item.actor?.fullName || '—', displayDate(item.createdAt),
      item.details?.reason || '—', Object.keys(item.details?.changes || {}).join(', ') || '—',
    ]));
    addTable('Donation correction history', [['Request', 'Requester', 'Status', 'Requested date', 'Reason', 'Review reason', 'Reviewed by', 'Reviewed on']], corrections.map((item) => [
      requests.find((request) => String(request._id) === String(item.request))?.requestCode || '',
      item.requester?.fullName || '—', item.status || '—', displayDate(item.requestedDate),
      item.requesterReason || '—', item.reviewReason || '—', item.reviewedBy?.fullName || '—', displayDate(item.reviewedAt),
    ]));
    save();
    return;
  }
  return downloadWorkbook(`jci-${individual ? 'blood-request' : 'blood-requests'}-${new Date().toISOString().slice(0, 10)}.xlsx`, [
    { name: 'Requests', rows: requestRecordRows(requests, donations) },
    { name: 'Assignments', rows: requestAssignmentRows(assignments, requests) },
    { name: 'Donations', rows: requestDonationRows(donations, requests) },
    { name: 'Request history', rows: requestTimelineRows(timeline, requests) },
    { name: 'Corrections', rows: requestCorrectionRows(corrections, requests) },
  ]);
}

export async function exportDonorRanking(rows, format) {
  if (format === 'excel') {
    return downloadWorkbook(`jci-top-donors-${new Date().toISOString().slice(0, 10)}.xlsx`, [{
      name: 'Ranking',
      rows: rows.map((row) => ({
        Rank: row.rank,
        'Donor name': row.fullName,
        'Blood group': row.bloodGroup,
        District: row.district,
        'Verified confirmed donations': row.confirmedDonationCount,
        'Most recent verified donation': dateValue(row.mostRecentDonationDate),
      })),
    }]);
  }
  const { addTable, save } = await createPdf('Most confirmed donations', `jci-top-donors-${new Date().toISOString().slice(0, 10)}.pdf`);
  addTable('Verified confirmed donations', [['Rank', 'Donor name', 'Blood group', 'District', 'Confirmed donations', 'Most recent verified donation']], rows.map((row) => [
    row.rank, row.fullName, row.bloodGroup, row.district, row.confirmedDonationCount, displayDate(row.mostRecentDonationDate),
  ]));
  save();
}

export function sortExportRows(rows, sort) {
  if (!sort?.key) return rows;
  const direction = sort.direction === 'desc' ? -1 : 1;
  return [...rows].sort((left, right) => {
    const a = left[sort.key] ?? '';
    const b = right[sort.key] ?? '';
    const comparison = typeof a === 'number' && typeof b === 'number'
      ? a - b
      : String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
    return comparison * direction;
  });
}
