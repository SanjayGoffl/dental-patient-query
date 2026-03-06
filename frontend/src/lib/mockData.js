export const MOCK_USERS = {
  patient: { id: 'u-patient', name: 'Ramesh Kumar', email: 'ramesh@email.com', role: 'patient', uhid: 'UHID-2024-001' },
  junior_resident: { id: 'u-jr', name: 'Dr. Diva Chaitava', email: 'diva@dental.edu', role: 'junior_resident', department: 'Conservative Dentistry & Endodontics' },
  senior_resident: { id: 'u-sr', name: 'Dr. Nithi G', email: 'nithi@dental.edu', role: 'senior_resident', department: 'Pedodontics' },
  asst_professor: { id: 'u-ap', name: 'Dr. SriRam V', email: 'sriram@dental.edu', role: 'asst_professor', department: 'Prosthodontics' },
  assoc_professor: { id: 'u-acp', name: 'Dr. Asha T', email: 'asha@dental.edu', role: 'assoc_professor', department: 'Oral & Maxillofacial Surgery' },
  hod: { id: 'u-hod', name: 'Dr. Jayasimha Raj', email: 'jayasimha@dental.edu', role: 'hod', department: 'Conservative Dentistry & Endodontics' },
  op_incharge: { id: 'u-op', name: 'Sr. Priya M', email: 'priya@dental.edu', role: 'op_incharge', department: 'OP Department' },
  reception: { id: 'u-rec', name: 'Ms. Swetha R', email: 'swetha@dental.edu', role: 'reception', department: 'Front Desk' },
  radiology: { id: 'u-rad', name: 'Dr. Karthik N', email: 'karthik@dental.edu', role: 'radiology', department: 'Oral Medicine & Radiology' },
}

export const MOCK_PATIENTS = [
  { id: 'P001', uhid: 'UHID-2024-001', name: 'Ramesh Kumar', age: 45, gender: 'M', phone: '9876543210', email: 'ramesh@email.com', lastVisit: '2026-02-14', status: 'treatment', assignedTo: 'Dr. Diva Chaitava', chiefComplaint: 'Pain in lower right molar', bloodGroup: 'B+', allergies: ['Penicillin'] },
  { id: 'P002', uhid: 'UHID-2024-002', name: 'Lakshmi Devi', age: 32, gender: 'F', phone: '9876543211', email: 'lakshmi@email.com', lastVisit: '2026-02-15', status: 'review', assignedTo: 'Dr. Diva Chaitava', chiefComplaint: 'Sensitivity to cold in upper teeth', bloodGroup: 'O+', allergies: [] },
  { id: 'P003', uhid: 'UHID-2024-003', name: 'Suresh Babu', age: 58, gender: 'M', phone: '9876543212', email: 'suresh@email.com', lastVisit: '2026-02-10', status: 'approved', assignedTo: 'Dr. Pranila', chiefComplaint: 'Missing teeth - needs denture', bloodGroup: 'A+', allergies: ['Sulfa drugs'] },
  { id: 'P004', uhid: 'UHID-2024-004', name: 'Priya Sharma', age: 28, gender: 'F', phone: '9876543213', email: 'priya@email.com', lastVisit: '2026-02-16', status: 'draft', assignedTo: 'Dr. Diva Chaitava', chiefComplaint: 'Wisdom tooth pain', bloodGroup: 'AB+', allergies: [] },
  { id: 'P005', uhid: 'UHID-2024-005', name: 'Venkatesh R', age: 62, gender: 'M', phone: '9876543214', email: 'venkatesh@email.com', lastVisit: '2026-02-13', status: 'completed', assignedTo: 'Dr. Varshinee', chiefComplaint: 'Loose crown on upper front tooth', bloodGroup: 'B-', allergies: ['Aspirin'] },
  { id: 'P006', uhid: 'UHID-2024-006', name: 'Anitha M', age: 24, gender: 'F', phone: '9876543215', email: 'anitha@email.com', lastVisit: '2026-02-16', status: 'pending', assignedTo: 'Dr. Diva Chaitava', chiefComplaint: 'Irregular teeth alignment', bloodGroup: 'O-', allergies: [] },
  { id: 'P007', uhid: 'UHID-2024-007', name: 'Mohan Das', age: 50, gender: 'M', phone: '9876543216', email: 'mohan@email.com', lastVisit: '2026-02-11', status: 'consented', assignedTo: 'Dr. Pranila', chiefComplaint: 'Bleeding gums while brushing', bloodGroup: 'A-', allergies: [] },
  { id: 'P008', uhid: 'UHID-2024-008', name: 'Kavitha S', age: 35, gender: 'F', phone: '9876543217', email: 'kavitha@email.com', lastVisit: '2026-02-09', status: 'closed', assignedTo: 'Dr. Varshinee', chiefComplaint: 'Tooth discoloration', bloodGroup: 'AB-', allergies: ['Ibuprofen'] },
]

export const MOCK_APPOINTMENTS = [
  { id: 'A001', patientName: 'Ramesh Kumar', patientId: 'P001', doctor: 'Dr. Diva Chaitava', date: '2026-03-06', time: '09:30', type: 'Follow-up', status: 'waiting', department: 'Conservative Dentistry & Endodontics' },
  { id: 'A002', patientName: 'Lakshmi Devi', patientId: 'P002', doctor: 'Dr. Diva Chaitava', date: '2026-03-06', time: '10:00', type: 'New', status: 'waiting', department: 'Conservative Dentistry & Endodontics' },
  { id: 'A003', patientName: 'Priya Sharma', patientId: 'P004', doctor: 'Dr. Diva Chaitava', date: '2026-03-06', time: '10:30', type: 'New', status: 'in_progress', department: 'Conservative Dentistry & Endodontics' },
  { id: 'A004', patientName: 'Anitha M', patientId: 'P006', doctor: 'Dr. Diva Chaitava', date: '2026-03-06', time: '11:00', type: 'New', status: 'waiting', department: 'Orthodontics' },
  { id: 'A005', patientName: 'Suresh Babu', patientId: 'P003', doctor: 'Dr. Pranila', date: '2026-03-06', time: '09:00', type: 'Follow-up', status: 'completed', department: 'Prosthodontics' },
  { id: 'A006', patientName: 'Mohan Das', patientId: 'P007', doctor: 'Dr. Pranila', date: '2026-03-07', time: '09:30', type: 'Treatment', status: 'waiting', department: 'Periodontics' },
]

export const MOCK_NOTIFICATIONS = [
  { id: 'N001', type: 'warning', title: 'Case pending your review', message: 'Lakshmi Devi (UHID-2024-002) - Provisional diagnosis submitted', time: '5 min ago', read: false },
  { id: 'N002', type: 'info', title: 'Radiology report available', message: 'OPG report for Ramesh Kumar is ready', time: '30 min ago', read: false },
  { id: 'N003', type: 'info', title: 'New appointment booked', message: 'Priya Sharma - 10:30 AM today', time: '1 hour ago', read: false },
  { id: 'N004', type: 'success', title: 'Treatment plan approved', message: 'Ramesh Kumar - RCT approved by Dr. SriRam V', time: '3 hours ago', read: true },
  { id: 'N005', type: 'danger', title: 'Emergency patient arrival', message: 'Walk-in patient with severe toothache', time: '4 hours ago', read: true },
]

export const MOCK_APPROVALS = [
  { id: 'AP001', patient: 'Lakshmi Devi', uhid: 'UHID-2024-002', type: 'Diagnosis', submittedBy: 'Dr. Diva Chaitava', date: '2026-02-15', urgency: 'Routine', summary: 'Irreversible Pulpitis w.r.t. #36' },
  { id: 'AP002', patient: 'Priya Sharma', uhid: 'UHID-2024-004', type: 'Treatment Plan', submittedBy: 'Dr. Diva Chaitava', date: '2026-02-16', urgency: 'Urgent', summary: 'Surgical extraction of impacted #38' },
  { id: 'AP003', patient: 'Ramesh Kumar', uhid: 'UHID-2024-001', type: 'Prescription', submittedBy: 'Dr. Nithi G', date: '2026-02-14', urgency: 'Routine', summary: 'Ibuprofen 400mg TDS + Metro 400mg TDS x 5 days' },
]

export const MOCK_INVESTIGATIONS = [
  { id: 'INV001', patientId: 'P001', patientName: 'Ramesh Kumar', type: 'RVG/IOPA', tooth: '46', indication: 'Deep caries evaluation', urgency: 'Routine', status: 'completed', requestedBy: 'Dr. Diva Chaitava' },
  { id: 'INV002', patientId: 'P002', patientName: 'Lakshmi Devi', type: 'OPG', tooth: '-', indication: 'Full mouth assessment', urgency: 'Routine', status: 'in_progress', requestedBy: 'Dr. Diva Chaitava' },
  { id: 'INV003', patientId: 'P004', patientName: 'Priya Sharma', type: 'RVG/IOPA', tooth: '38', indication: 'Impacted wisdom tooth', urgency: 'Urgent', status: 'requested', requestedBy: 'Dr. Diva Chaitava' },
]

export const MOCK_QUEUE = {
  waiting: [
    { id: 'Q001', name: 'Priya Sharma', uhid: 'UHID-2024-004', token: 'T-004', type: 'New', waitTime: '25 min', urgency: 'Routine' },
    { id: 'Q002', name: 'Anitha M', uhid: 'UHID-2024-006', token: 'T-005', type: 'New', waitTime: '10 min', urgency: 'Routine' },
  ],
  inConsultation: [
    { id: 'Q003', name: 'Lakshmi Devi', uhid: 'UHID-2024-002', token: 'T-003', type: 'Follow-up', doctor: 'Dr. Diva Chaitava', duration: '15 min' },
  ],
  completed: [
    { id: 'Q004', name: 'Ramesh Kumar', uhid: 'UHID-2024-001', token: 'T-001', type: 'Follow-up', doctor: 'Dr. Diva Chaitava' },
    { id: 'Q005', name: 'Suresh Babu', uhid: 'UHID-2024-003', token: 'T-002', type: 'Follow-up', doctor: 'Dr. Pranila' },
  ],
}

export const MOCK_DENTAL_CHART = {
  11: 'H', 12: 'H', 13: 'H', 14: 'F', 15: 'H', 16: 'C', 17: 'H', 18: 'M',
  21: 'H', 22: 'H', 23: 'H', 24: 'H', 25: 'RCT', 26: 'H', 27: 'F', 28: 'M',
  31: 'H', 32: 'H', 33: 'H', 34: 'H', 35: 'H', 36: 'C', 37: 'H', 38: 'EX',
  41: 'H', 42: 'H', 43: 'H', 44: 'F', 45: 'H', 46: 'RCT', 47: 'H', 48: 'M',
}
