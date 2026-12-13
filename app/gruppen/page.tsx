import type { Metadata } from "next";
import { GroupMaker } from "@/components/group-maker";
import "../tools.css";

export const metadata: Metadata = { title: "Gruppen einteilen · Klassenwand" };

export default function Page() {
  return <GroupMaker />;
}
