import type { Metadata } from "next";
import CustomNecklaceBuilder from "@/features/custom-necklace/ui/CustomNecklaceBuilder";

export const metadata: Metadata = {
  title: "Design Your Necklace | Aurèa Accessories",
  description: "Create a custom name necklace in Arabic or English, or a charm necklace — preview it in 3D, then order.",
};

type Props = { searchParams: Promise<{ edit?: string | string[] }> };

// The builder runs in the browser; `?edit=<line>` opens a design that's already in the bag
export default async function CustomNecklacePage({ searchParams }: Props) {
  const { edit } = await searchParams;
  return <CustomNecklaceBuilder editLineId={typeof edit === "string" ? edit : ""} />;
}
