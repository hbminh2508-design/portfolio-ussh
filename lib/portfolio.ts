export type Profile = {
  id: string;
  full_name: string;
  student_id: string;
  class_name: string;
  course_name: string;
  intro_text: string;
  avatar_url: string | null;
  background_url: string | null;
  updated_at?: string;
};

export type Assignment = {
  week_number: number;
  title: string;
  description: string;
  pdf_url: string | null;
};

export type PortfolioDocument = {
  id: string;
  title: string;
  description: string;
  week_number: number | null;
  storage_path: string;
  published: boolean;
};

export const defaultProfile: Profile = {
  id: "main",
  full_name: "",
  student_id: "",
  class_name: "",
  course_name: "Nhập môn Công nghệ số và Trí tuệ nhân tạo",
  intro_text: "Hồ sơ ghi lại quá trình học tập, các bài thực hành và phần tổng kết học phần.",
  avatar_url: null,
  background_url: null,
};

export const weeks = Array.from({ length: 7 }, (_, index) => index + 1);

export const weekLabel = (week: number) => week === 7 ? "Tổng kết" : `Tuần ${week}`;

export function webUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}
