import { Link } from "react-router-dom";
import type { Product } from "../types";

interface PromoGridProps {
  products?: Product[];
}

const PromoGrid = ({ products = [] }: PromoGridProps) => {
  // Support different image properties in product data
  const getProductImage = (product: Product | undefined) =>
    product?.image ||
    product?.thumbnail ||
    product?.images?.[0] ||
    "";

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-12">
        {/* LEFT */}
        <div className="h-[340px] overflow-hidden rounded-2xl bg-gray-100 p-4 sm:col-span-2 sm:h-[420px] sm:p-6 lg:col-span-3 lg:h-[600px]">
          <h2 className="text-2xl font-bold text-gray-900">
            Featured
          </h2>

          <p className="mt-2 text-sm text-gray-600">
            Discover our latest products
          </p>

          <Link to="/products">
            <img
              src={getProductImage(products[8])}
              alt={products[0]?.title || "Featured product"}
              className="mt-4 h-[240px] w-full cursor-pointer object-contain transition-transform duration-300 hover:scale-105 sm:mt-6 sm:h-[300px] lg:mt-8 lg:h-[450px]"
            />
          </Link>
        </div>

        {/* MIDDLE */}
        <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2 sm:gap-5 lg:col-span-4 lg:h-[600px] lg:grid-cols-1 lg:grid-rows-2">
          {/* Middle Top */}
          <div className="min-h-[250px] overflow-hidden rounded-2xl bg-blue-50 p-4 sm:p-5 lg:min-h-0">
            <h2 className="text-xl font-bold text-gray-900">
              New Arrivals
            </h2>

            <p className="mt-1 text-sm text-gray-600">
              Fresh products for you
            </p>

            <Link to="/products">
              <img
                src={getProductImage(products[10])}
                alt={products[1]?.title || "New arrival"}
                className="mt-4 h-[150px] w-full cursor-pointer object-contain transition-transform duration-300 hover:scale-105 sm:h-[170px] lg:h-[190px]"
              />
            </Link>
          </div>

          {/* Middle Bottom */}
          <div className="min-h-[250px] overflow-hidden rounded-2xl bg-purple-50 p-4 sm:p-5 lg:min-h-0">
            <h2 className="text-xl font-bold text-gray-900">
              Popular Picks
            </h2>

            <p className="mt-1 text-sm text-gray-600">
              Customer favorite products
            </p>

            <Link to="/products">
              <img
                src={getProductImage(products[12])}
                alt={products[2]?.title || "Popular product"}
                className="mt-4 h-[150px] w-full cursor-pointer object-contain transition-transform duration-300 hover:scale-105 sm:h-[170px] lg:h-[190px]"
              />
            </Link>
          </div>
        </div>

        {/* RIGHT */}
        <div className="h-[360px] overflow-hidden rounded-2xl bg-orange-50 p-4 sm:col-span-2 sm:h-[420px] sm:p-6 lg:col-span-5 lg:h-[600px]">
          <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
            Special Collection
          </h2>

          <p className="mt-2 text-gray-600">
            Explore our hand-picked collection
          </p>

          <Link to="/products">
            <img
              src={getProductImage(products[14])}
              alt={products[3]?.title || "Special collection"}
              className="mt-4 h-[220px] w-full cursor-pointer object-contain transition-transform duration-300 hover:scale-105 sm:mt-6 sm:h-[270px] lg:h-[430px]"
            />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default PromoGrid;