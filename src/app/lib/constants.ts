import { CivilStatus, CommitteeMemberRole, EquivalationStatus, ExamPart, ExamStatus, SubmissionStatus, UserType } from "./types";

export const DEFAULT_TITLE = $localize`Finalizare studii`;

export const DOMAIN_TYPES = {
  bachelor: $localize`licență`,
  master: $localize`master`,
};

export const FUNDING_FORMS = {
  budget: $localize`buget`,
  tax: $localize`taxă`,
};

export const STUDY_FORMS = {
  if: $localize`Învățământ cu frecvență`,
  ifr: $localize`Învățământ cu frecvență redusă`,
  id: $localize`Învățământ la distanță`,
};

export const USER_TYPES = {
  student: $localize`student`,
  teacher: $localize`profesor`,
  committee: $localize`comisie`,
  admin: $localize`administrator`,
  secretary: $localize`secretar`,
};

/** Every role, in the order in which they are listed */
export const USER_ROLES: UserType[] = ['student', 'teacher', 'secretary', 'admin'];

export const AREA_ICONS = {
  student: 'school',
  teacher: 'history_edu',
  secretary: 'folder_shared',
  admin: 'admin_panel_settings',
} as const satisfies Record<UserType, string>;

export const PAPER_TYPES = {
  bachelor: $localize`licență`,
  diploma: $localize`diplomă`,
  master: $localize`disertație`,
};

export const EXAM_PARTS = {
  written_exam: $localize`Proba scrisă`,
  paper: $localize`Prezentarea lucrării`,
} as const satisfies Record<ExamPart, string>;

export const EQUIVALATION_STATUSES = {
  pending: $localize`În așteptare`,
  approved: $localize`Aprobată`,
  rejected: $localize`Respinsă`,
  cancelled: $localize`Anulată`,
} as const satisfies Record<EquivalationStatus, string>;

// Only used by staff, whose pages are not translated

export const SUBMISSION_STATUSES = {
  not_submitted: 'Neînscris',
  pending: 'De verificat',
  valid: 'Validat',
  invalid: 'Respins',
} as const satisfies Record<SubmissionStatus, string>;

export const EXAM_STATUSES = {
  pending: 'Note incomplete',
  promoted: 'Promovat',
  failed: 'Nepromovat',
} as const satisfies Record<ExamStatus, string>;

export const CIVIL_STATUS = {
  not_married: $localize`Necăsătorit(ă)`,
  married: $localize`Căsătorit(ă)`,
  divorced: $localize`Divorțat(ă)`,
  widow: $localize`Văduv(ă)`,
  re_married: $localize`Recăsătorit(ă)`,
} as const satisfies Record<CivilStatus, string>;

export const COMMITTEE_MEMBER_ROLE = {
  president: $localize`Președinte`,
  secretary: $localize`Secretar`,
  member: $localize`Membru`,
} as const satisfies Record<CommitteeMemberRole, string>;
