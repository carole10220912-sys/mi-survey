import { notFound } from "next/navigation";
import FillClient from "./FillClient";

export function generateStaticParams() {
  return [{ version: "adult" }, { version: "student" }];
}
export const dynamicParams = false;

export default function Page({ params }: { params: { version: string } }) {
  if (params.version !== "adult" && params.version !== "student") notFound();
  return <FillClient version={params.version} />;
}
