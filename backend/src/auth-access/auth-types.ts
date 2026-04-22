export type ArmsRole =
  | 'service_advisor'
  | 'service_manager'
  | 'technician'
  | 'parts_team'
  | 'finance'
  | 'executive'
  | 'admin'
  | 'finance_approver'
  | 'system_supervisor';

export type AuthContext = {
  userId: string;
  role: ArmsRole;
  branchId: string;
};
