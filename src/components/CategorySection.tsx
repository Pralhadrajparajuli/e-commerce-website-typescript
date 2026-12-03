import { Link } from "react-router-dom";
import type { Product } from "../types";

interface CategorySectionProps {
  products?: Product[];
}

const CategorySection = ({ products = [] }: CategorySectionProps) => {
  // Get unique categories
  const categories = [
    ...new Set(
      products
        .map((product) => product.category)
        .filter(Boolean)
    ),
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Title */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          Shop by Category
        </h2>

        <p className="mt-2 text-gray-500">
          Explore our products by category
        </p>
      </div>

      {/* Categories */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
        {categories.map((category) => {
          const product = products.find(
            (item) => item.category === category
          );

          const productImage =
            product?.image ||
            product?.thumbnail ||
            product?.images?.[0] ||
            "";

          return (
            <Link
              key={category}
              to={`/category/${category}`}
              className="group"
            >
              {/* Image box */}
              <div className="h-40 overflow-hidden rounded-2xl bg-gray-100 p-3 sm:h-52 sm:p-4 lg:h-64 lg:p-5">
                <img
                  src={productImage}
                  alt={category}
                  loading="lazy"
                  className="h-full w-full object-contain transition duration-300 group-hover:scale-105"
                />
              </div>

              {/* Category title */}
              <h3 className="mt-3 break-words text-base font-semibold capitalize text-gray-900 group-hover:text-blue-600 sm:mt-4 sm:text-lg">
                {category}
              </h3>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default CategorySection;