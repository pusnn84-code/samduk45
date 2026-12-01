export type NoticeStatus = "draft" | "published";

export type MemberNoticeSummary = import("./lifecycle").NoticeLifecycle & {
  id: string;
  title: string;
  publishedAt: string;
  isUnread: boolean;
};

export type MemberNoticeDetail = MemberNoticeSummary & {
  body: string;
  image: NoticeImage | null;
  revision?: string;
};

export type NoticeConfirmationPerson = {
  id: string;
  name: string;
  responsibilities: string[];
  confirmedAt: string | null;
};

export type NoticeConfirmationState = {
  revision: string;
  canConfirm: boolean;
  ownConfirmedAt: string | null;
  confirmed: NoticeConfirmationPerson[];
  unconfirmed: NoticeConfirmationPerson[];
};

export type NoticeImage = { url: string; width: number; height: number };

export type AdminNoticeInput = import("./lifecycle").NoticeLifecycle & {
  title: string;
  body: string;
  status: NoticeStatus;
  image?: import("./image").NoticeImageUpload | null;
};

export type AdminNoticeRow = import("./lifecycle").NoticeLifecycle & {
  id: string;
  title: string;
  body: string;
  status: NoticeStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  readCount: number;
  targetActiveUsers: number;
  image: NoticeImage | null;
};
