import { imageHandlers } from "@/lib/images/route";
export const runtime = "nodejs";
export const { GET, PUT } = imageHandlers("q");
