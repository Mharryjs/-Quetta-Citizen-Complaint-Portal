export type CaseCard = {
  id: number;
  fileNo: string;
  subject: string;
  applicant: string | null;
  category: string;
  status: string;
  priority: string;
  area: string | null;
  officerName: string | null;
  filedOn: string;
  dueOn: string | null;
  notes: string | null;
  updatedAt: string;
};

export type CaseLogItem = {
  id: number;
  author: string;
  body: string;
  createdAt: string;
};

export type StaffRow = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  cnic: string | null;
  role: string;
  section: string | null;
  active: boolean;
  createdAt: string;
};
