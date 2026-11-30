export type Session = {
  id: number;
  orgId: number;
  name: string;
  email: string;
  role: "owner" | "admin" | "manager" | "member";
  jobTitle: string | null;
  organization: {
    id: number;
    name: string;
    slug: string;
    activity: string | null;
    country: string;
  };
};

export type ViewState = {
  kind: "native";
  target: string;
  parent?: string;
};
