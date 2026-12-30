import CategoryForm from "@/components/dashboard/categories/category-form";


type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditCategoryPage({ params }: Props) {
  const { id } = await params;

  return (
    <div className="p-4 md:p-6">
      <CategoryForm categoryId={id} />
    </div>
  );
}