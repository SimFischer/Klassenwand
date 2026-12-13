import type { Metadata } from "next";
import { Wheel } from "@/components/wheel";
import "../tools.css";

export const metadata: Metadata = { title: "Glücksrad · Klassenwand" };

export default function Page() {
  return <Wheel />;
}
