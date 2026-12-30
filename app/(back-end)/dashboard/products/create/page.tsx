import ProductForm from "@/components/dashboard/products/ProductForm";

export default function CreateProductPage() {
  return (
    <div className="space-y-6">
      <ProductForm mode="create" />
    </div>
  );
}
