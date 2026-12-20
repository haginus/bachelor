import { inclusiveDate, parseDate } from "./utils";

export interface ISessionSettings {
  id?: number;
  sessionName: string;
  currentPromotion: string;
  applyStartDate: string;
  applyEndDate: string;
  fileSubmissionStartDate: string;
  fileSubmissionEndDate: string;
  paperSubmissionEndDate: string;
  allowPaperGrading: boolean;
  writtenExamDate: string | null;
  writtenExamDisputeEndDate: string | null;
  writtenExamGradesPublic: boolean;
  writtenExamDisputedGradesPublic: boolean;
  /** Null for the active session */
  closedAt?: string | null;
}

export class SessionSettings implements ISessionSettings {
  public id?: number;
  public sessionName: string;
  public currentPromotion: string;
  public applyStartDate: string;
  public applyEndDate: string;
  public fileSubmissionStartDate: string;
  public fileSubmissionEndDate: string;
  public paperSubmissionEndDate: string;
  public allowPaperGrading: boolean;
  public writtenExamDate: string | null;
  public writtenExamDisputeEndDate: string | null;
  public writtenExamGradesPublic: boolean;
  public writtenExamDisputedGradesPublic: boolean;
  public closedAt?: string | null;

  constructor(sessionSettings: ISessionSettings) {
    Object.assign(this, sessionSettings);
  }

  public canApply(): boolean {
    const startDate = parseDate(this.applyStartDate);
    const endDate = inclusiveDate(this.applyEndDate);
    return startDate.getTime() <= Date.now() && Date.now() <= endDate.getTime();
  }

  /** Students can also ask before the documents are submitted. */
  public canRequestEquivalation() {
    return Date.now() < inclusiveDate(this.fileSubmissionEndDate).getTime();
  }

  /** Students can look for a teacher earlier, but they only register in the year in which they finish their studies, or later. */
  public canRegister(promotionYear: number) {
    return promotionYear <= Number(this.currentPromotion);
  }

  public canUploadSecretaryFiles() {
    const startDate = parseDate(this.fileSubmissionStartDate);
    const endDate = inclusiveDate(this.fileSubmissionEndDate);
    return startDate.getTime() <= Date.now() && Date.now() <= endDate.getTime();
  }

  public canUploadPaperFiles() {
    const startDate = parseDate(this.fileSubmissionStartDate);
    const endDate = inclusiveDate(this.paperSubmissionEndDate);
    return startDate.getTime() <= Date.now() && Date.now() <= endDate.getTime();
  }
}

export type StudyForm = 'if' | 'ifr' | 'id';
export type DomainType = 'bachelor' | 'master';
export type PaperType = 'bachelor' | 'diploma' | 'master';
export type FundingForm = 'budget' | 'tax';

export interface StudyProgram {
  id: number;
  identityId?: string | null;
  name: string;
  catalogName: string | null;
  studyYears: number;
  studyForm: StudyForm;
  secretary: User | null;
  studentCount?: number;
  domain?: Domain;
}

export interface Domain {
  id: number;
  /** Set if the domain is linked to FMI Identity, where its name, type and study programs are managed */
  identityId?: string | null;
  name: string;
  type: DomainType;
  /** Null until an administrator chooses it, for domains received from FMI Identity */
  paperType: PaperType | null;
  hasWrittenExam: boolean;
  studyPrograms: StudyProgram[];
}

export interface Profile {
  bio?: string;
  website?: string;
  picture?: string;
}

export type UserType = 'admin' | 'secretary' | 'teacher' | 'student';
export type StaffRole = Exclude<UserType, 'student'>;

export type CivilStatus = 'not_married' | 'married' | 'divorced' | 'widow' | 're_married';

export interface PlaceOfBirth {
  /** ISO 3166-1 alpha-2 country code */
  country: string | null;
  region: string | null;
  locality: string | null;
}

export interface Address extends PlaceOfBirth {
  street: string | null;
  number: string | null;
  building: string | null;
  stair: string | null;
  floor: string | null;
  apartment: string | null;
}

/** A person, with any number of roles. Academic data is found in their enrollments. */
export interface User {
  id: number;
  /** Set if the user is linked to FMI Identity, where their details are managed */
  identityId?: string | null;
  roles: UserType[];
  email: string;
  /** Whether a staff member has confirmed their account. Students confirm each enrollment instead. */
  validated: boolean;
  firstName: string;
  lastName: string;
  title?: string | null;
  position?: string | null;
  fullName: string;
  profile?: Profile;
  enrollments?: Enrollment[];

  cnp?: string | null;
  identityCardNumber?: string | null;
  passportNumber?: string | null;
  residencePermitNumber?: string | null;
  birthLastName?: string | null;
  parentInitial?: string | null;
  fatherFirstName?: string | null;
  motherFirstName?: string | null;
  /** YYYY-MM-DD */
  dateOfBirth?: string | null;
  civilStatus?: CivilStatus | null;
  /** ISO 3166-1 alpha-2 country code */
  citizenship?: string | null;
  ethnicity?: string | null;
  placeOfBirth?: PlaceOfBirth | null;
  landline?: string | null;
  mobile?: string | null;
  personalEmail?: string | null;
  address?: Address | null;
}

export interface Teacher extends User {
  offerCount?: number;
  paperCount?: number;
  submittedPaperCount?: number;
  plagiarismReportCount?: number;
  missingPlagiarismReportCount?: number;
}

/** What is needed to pick a user, for those that cannot list users */
export type UserLookupResult = Pick<User, 'id' | 'title' | 'firstName' | 'lastName' | 'fullName'>;

/** A student's enrollment in a study program */
export interface Enrollment {
  id: number;
  identityId?: string | null;
  userId: number;
  user?: User;
  studyProgramId: number;
  studyProgram?: StudyProgram;
  groupName: string;
  promotionYear: number;
  enrollmentNumber?: string;
  enrollmentYear?: number;
  fundingForm?: FundingForm | null;
  generalAverage?: number | null;
  validated?: boolean;
  graduatedAt?: string | null;
  /** The paper from the active session */
  paper?: Paper | null;
  /** Whether the student took part in a closed session */
  hasResults?: boolean;
  hasPaper?: boolean;
}

/** What a user acts as: one of their staff roles, or a student for one of their enrollments */
export interface SessionArea {
  type: UserType;
  enrollmentId: number | null;
}

export interface UserArea extends SessionArea {
  enrollment?: Enrollment;
}

/** The signed in user */
export interface SessionUser extends User {
  /** Null until the user enters an area */
  type: UserType | null;
  enrollmentId: number | null;
  _impersonatedBy?: number;
}

export function isStudent(user: SessionUser): boolean {
  return user.type === 'student';
}

export function isTeacher(user: SessionUser): boolean {
  return user.type === 'teacher';
}

export interface SignUpRequest {
  id: number;
  firstName: string;
  lastName: string;
  CNP: string;
  email: string;
  identificationCode: string;
  matriculationYear: string;
  promotion: string;
  group: string;
  fundingForm: FundingForm
  specialization: StudyProgram;
}

export interface Topic {
  id: number;
  name: string;
  offerCount?: number;
  studentCount?: number;
  paperCount?: number;
}

export interface Offer {
  id: number;
  description: string;
  limit: number;
  pendingApplicationCount: number;
  takenSeats: number;
  teacher: Teacher;
  domain: Domain;
  topics: Topic[];
  applications: Application[];
}

export interface TeacherOfferDto extends Teacher {
  offers: (Offer & { hasApplied: boolean })[];
}

export interface Application {
  id: number;
  title: string;
  description: string;
  usedTechnologies: string;
  accepted: boolean | null;
  offer: Offer;
  enrollment: Enrollment;
}

export interface WrittenExamGrade {
  submissionId: number;
  initialGrade: number;
  isDisputed: boolean;
  disputeGrade: number | null;
  finalGrade: number;
}

/** A student's registration for an examination session */
export interface Submission {
  id: number;
  isSubmitted: boolean;
  /** Null until the registration is checked */
  isValid: boolean | null;
  requiredDocuments: RequiredDocument[];
  documents?: Document[];
  documentReuploadRequests?: DocumentReuploadRequest[];
  writtenExamGrade?: WrittenExamGrade;
  /** The part whose grade is from a previous session */
  equivalatedPart?: ExamPart | null;
  equivalatedGrade?: number | null;
  enrollmentId: number;
  enrollment?: Enrollment;
  submittedAt: string;
}

/** The parts of the final examination, for domains that have a written exam */
export type ExamPart = 'written_exam' | 'paper';

export type EquivalationStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

/** A request to use the grade of a part that the student passed in a previous session */
export interface EquivalationRequest {
  id: number;
  submissionId: number;
  submission?: Submission;
  part: ExamPart;
  grade: number;
  status: EquivalationStatus;
  /** Null if the grade was added by staff */
  sourceSubmissionId: number | null;
  sourceSessionName: string;
  comment: string | null;
  reviewedBy?: User | null;
  reviewedAt: string | null;
  createdAt: string;
}

/** Where the registration of a student stands. Rejected registrations have to be submitted again. */
export type SubmissionStatus = 'not_submitted' | 'pending' | 'valid' | 'invalid';

/** Whether the student passed the final examination. It is pending until every part is graded. */
export type ExamStatus = 'pending' | 'promoted' | 'failed';

/** The grades of a student so far. In a closed session, they are the ones saved when it was closed. */
export interface ExamProgress {
  hasWrittenExam: boolean;
  /** Null if the student was absent or if they are not graded yet */
  writtenExamGrade: number | null;
  isAbsentFromWrittenExam: boolean;
  paperGrade: number | null;
  isAbsentFromPresentation: boolean;
  average: number | null;
  status: ExamStatus;
}

export interface SubmissionOverview extends Submission {
  /** Missing if the student has no paper at the moment */
  paper: Paper | null;
  status: SubmissionStatus;
  exam: ExamProgress;
  /** Whether the student still has to upload something */
  hasMissingDocuments: boolean;
}

export interface SubmissionDetails extends SubmissionOverview {
  writtenExamDate: string | null;
  /** The session in which the equivalated part was passed */
  equivalatedFrom: string | null;
  /** Results from other sessions, starting with the latest one */
  otherResults: SessionResult[];
}

/** How a student did in a closed session */
export interface SessionResult {
  submissionId: number;
  sessionName: string;
  closedAt: string;
  hasWrittenExam: boolean;
  /** Null if the student was absent */
  writtenExamGrade: number | null;
  /** Null if the student was absent */
  paperGrade: number | null;
  average: number | null;
  isPromoted: boolean;
  /** The part whose grade is from a previous session */
  equivalatedPart: ExamPart | null;
  paper: { title: string; type: PaperType; teacherName: string | null; } | null;
}

export interface Paper {
  id: number;
  title: string;
  description: string;
  type: PaperType;
  scheduledGrading: string;
  enrollmentId: number;
  teacherId: number;
  enrollment?: Enrollment;
  teacher: Teacher;
  submission: Submission;
  grades?: PaperGrade[];
  gradeAverage: number | null;
  committee: Committee | null;
  topics: Topic[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export type DocumentType = 'generated' | 'signed' | 'copy';
export type DocumentUploadPerspective = 'student' | 'teacher' | 'committee';
export type DocumentCategory = 'secretary_files' | 'paper_files';

export interface RequiredDocumentTypes {
  generated?: boolean;
  signed?: boolean;
  copy?: boolean;
}

export type TranslatableString = { ro: string; en: string };

export interface RequiredDocument {
  name: string;
  title: TranslatableString;
  category: DocumentCategory;
  types: RequiredDocumentTypes;
  acceptedMimeTypes: string;
  acceptedExtensions: string[];
  uploadBy: DocumentUploadPerspective;
  uploadInstructions?: TranslatableString;
}

export interface Document {
  id: number;
  name: string;
  category: string;
  type: DocumentType;
  mimeType: string;
  meta: Record<string, any>;
  uploadedById: number | null;
  uploadedBy: User | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface PaperGrade {
  committeeMemberCommitteeId: number;
  committeeMemberTeacherId: number;
  paperId: number;
  forPaper: number;
  forPresentation: number;
  committeeMember: CommitteeMember;
}

export interface DocumentReuploadRequest {
  id: number;
  submissionId: number;
  documentName: string;
  deadline: string;
  comment: string | null;
  createdAt: string;
}

export interface Signature {
  id: number;
  userId: number;
  sample: string;
  createdAt: string;
}

export type CommitteeMemberRole = 'president' | 'secretary' | 'member';

export interface CommitteeMember {
  teacherId: number;
  teacher: Teacher;
  role: CommitteeMemberRole;
}

export interface CommitteeActivityDay {
  id: number;
  location: string;
  startTime: string;
}
export interface Committee {
  id: number;
  name: string;
  publicScheduling: boolean;
  finalGrades: boolean;
  paperPresentationTime: number;
  members: CommitteeMember[];
  domains: Domain[];
  activityDays: CommitteeActivityDay[];
  papers: Paper[];
}

export interface Paginated<T> {
  count: number;
  rows: T[];
}

export type PaginatedQuery<P extends Record<string | number, any> = {}> = P & {
  limit: number;
  offset: number;
};

export type ImportResponse<RowType = any, EntityType = any> =
  | { jobId: string }
  | ImportResult<RowType, EntityType>;

export interface ImportResult<RowType = any, EntityType = any> {
  summary: ImportResultSummary;
  rows: ImportResultRow<RowType, EntityType>[];
}

export interface ImportValidationErrorDetail<RowType = any> {
  rowIndex: number;
  row: RowType;
  validationErrors: {
    property: string;
    messages: string[];
  }[];
}

export interface ImportResultSummary {
  total: number;
  processed: number;
  created: number;
  updated: number;
  failed: number;
}

export interface ImportResultRow<RowType = any, EntityType = any> {
  rowIndex: number;
  result: 'created' | 'updated' | 'failed';
  row: RowType;
  data: EntityType | null;
  error?: string;
  warnings?: string[];
}


export interface ImportSpecification {
  type: 'csv';
  mimeType: string;
  properties: ImportSpecificationProperty[];
  exampleFile?: ImportSpecificationExampleFile;
}

export interface ImportSpecificationProperty {
  name: string;
  propertyPath: string;
  entityPropertyPath: string;
  order?: number;
  required?: boolean;
  description?: string;
  types?: string[];
  anyOf?: any[];
  examples?: any[];
}

export interface ImportSpecificationExampleFile {
  fileName: string;
  mimeType: string;
  encoding: 'base64' | 'utf-8';
  content: string;
}

export interface FileGenerationStatus {
  /** Percentage of file generation completed (0-1) */
  progress: number;
  status: 'not_started' | 'in_progress' | 'completed' | 'failed';
  lastGeneratedAt?: Date;
  filePath?: string;
}

export interface Statistic {
  title: string;
  content: string | number;
  extra?: string;
  sectionPath?: string;
}
