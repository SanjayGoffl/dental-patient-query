export const ROLES = {
  PATIENT: 'patient',
  RECEPTION: 'reception',
  OP_INCHARGE: 'op_incharge',
  JUNIOR_RESIDENT: 'junior_resident',
  SENIOR_RESIDENT: 'senior_resident',
  ASST_PROFESSOR: 'asst_professor',
  ASSOC_PROFESSOR: 'assoc_professor',
  HOD: 'hod',
  RADIOLOGY: 'radiology',
}

export const ROLE_LABELS = {
  [ROLES.PATIENT]: 'Patient',
  [ROLES.RECEPTION]: 'Reception',
  [ROLES.OP_INCHARGE]: 'OP In-Charge',
  [ROLES.JUNIOR_RESIDENT]: 'Junior Resident',
  [ROLES.SENIOR_RESIDENT]: 'Senior Resident',
  [ROLES.ASST_PROFESSOR]: 'Assistant Professor',
  [ROLES.ASSOC_PROFESSOR]: 'Associate Professor',
  [ROLES.HOD]: 'HOD',
  [ROLES.RADIOLOGY]: 'Radiology',
}

export const CASE_STATUS = {
  DRAFT: 'draft',
  REVIEW: 'review',
  PENDING: 'pending',
  APPROVED: 'approved',
  CONSENTED: 'consented',
  TREATMENT: 'treatment',
  COMPLETED: 'completed',
  CLOSED: 'closed',
  REJECTED: 'rejected',
}

export const STATUS_LABELS = {
  draft: 'Draft',
  review: 'Under Review',
  pending: 'Pending Approval',
  approved: 'Approved',
  consented: 'Consented',
  treatment: 'In Treatment',
  completed: 'Completed',
  closed: 'Closed',
  rejected: 'Rejected',
}

export const STATUS_COLORS = {
  draft: 'badge-draft',
  review: 'badge-review',
  pending: 'badge-pending',
  approved: 'badge-approved',
  consented: 'badge-consented',
  treatment: 'badge-treatment',
  completed: 'badge-completed',
  closed: 'badge-closed',
  rejected: 'badge-rejected',
}

export const DEPARTMENTS = [
  'Conservative Dentistry & Endodontics',
  'Oral & Maxillofacial Surgery',
  'Prosthodontics',
  'Pedodontics',
  'Orthodontics',
  'Periodontics',
  'Oral Medicine & Radiology',
  'Community Dentistry',
]

export const TOOTH_CONDITIONS = {
  C: { label: 'Caries', color: '#ef4444' },
  M: { label: 'Missing', color: '#6b7280' },
  F: { label: 'Filled', color: '#f59e0b' },
  RCT: { label: 'Root Canal', color: '#8b5cf6' },
  CR: { label: 'Crown', color: '#3b82f6' },
  BR: { label: 'Bridge', color: '#06b6d4' },
  EX: { label: 'Extract', color: '#dc2626' },
  FR: { label: 'Fracture', color: '#ea580c' },
  H: { label: 'Healthy', color: '#22c55e' },
}

export const INVESTIGATION_TYPES = [
  'RVG/IOPA',
  'OPG',
  'CBCT',
  'Lateral Cephalogram',
  'Blood Test',
  'Biopsy',
  'Culture',
]

export const DRUG_DATABASE = [
  { name: 'Amoxicillin', dosages: ['250mg', '500mg'], routes: ['Oral'] },
  { name: 'Ibuprofen', dosages: ['200mg', '400mg', '600mg'], routes: ['Oral'] },
  { name: 'Metronidazole', dosages: ['200mg', '400mg'], routes: ['Oral'] },
  { name: 'Paracetamol', dosages: ['500mg', '650mg'], routes: ['Oral'] },
  { name: 'Clindamycin', dosages: ['150mg', '300mg'], routes: ['Oral'] },
  { name: 'Chlorhexidine Mouthwash', dosages: ['0.2%'], routes: ['Topical'] },
  { name: 'Fluconazole', dosages: ['50mg', '150mg'], routes: ['Oral'] },
  { name: 'Diclofenac Sodium', dosages: ['50mg'], routes: ['Oral'] },
  { name: 'Lignocaine 2% + Adrenaline', dosages: ['1.8ml'], routes: ['Injectable'] },
  { name: 'Ornidazole', dosages: ['500mg'], routes: ['Oral'] },
]
