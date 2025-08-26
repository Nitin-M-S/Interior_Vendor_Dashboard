// src/pages/ListProducts.jsx

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import { Tabs, TabsContent } from "@/components/ui/tabs";
import {
  AlertCircle,
  Edit,
  Eye,
  Package,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

// RTK Query hooks
import {
  useBulkUpdateProductsMutation,
  useDeleteProductMutation,
  useGetMyProductsQuery,
  useGetVendorAvailableCategoriesQuery,
  useToggleProductStatusMutation,
  useUpdateProductMutation,
} from "../store/api";
import { ProductViewModal } from "@/components/ProductViewModal";
import { ProductEditModal } from "@/components/ProductEditModal";

// Main ListProducts Component
const ListProducts = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth);

  // Authentication stability check
  const [authStable, setAuthStable] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAuthStable(true), 100);
    return () => clearTimeout(timer);
  }, [isAuthenticated]);

  // RTK Query hooks
  const {
    data: productsData,
    isLoading: loading,
    error,
    refetch: refreshProducts,
    isSuccess,
  } = useGetMyProductsQuery(
    { limit: 1000, page: 1 },
    {
      skip: !isAuthenticated || !authStable,
      refetchOnMountOrArgChange: true,
    }
  );

  const { data: categoriesData } = useGetVendorAvailableCategoriesQuery(
    undefined,
    {
      skip: !isAuthenticated,
    }
  );
  const categories = useMemo(
    () => categoriesData?.data || [],
    [categoriesData]
  );

  const [deleteProduct] = useDeleteProductMutation();
  const [toggleProductStatus] = useToggleProductStatusMutation();
  const [bulkUpdateProducts] = useBulkUpdateProductsMutation();
  const [updateProduct] = useUpdateProductMutation();

  // Enhanced products processing
  const products = useMemo(() => {
    if (!isSuccess || !productsData?.data?.products) {
      return [];
    }
    const platformCategories = categories.filter(
      (category) => category.categoryType === "platform"
    );

    // Extract platform category titles
    const platformCategoryTitles = platformCategories.map(
      (category) => category.title
    );
    return productsData.data.products
      .filter((product) => {
        return platformCategoryTitles.includes(product.category);
      })
      .map((product) => ({
        ...product,
        imageUrl: product.imageUrl || null,
        galleryUrls: product.galleryUrls || [],
      }));
  }, [isSuccess, productsData, categories]);

  // Local state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTab, setSelectedTab] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [deleting, setDeleting] = useState({});
  const [toggling, setToggling] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [notification, setNotification] = useState(null);

  // Modal states
  const [viewProduct, setViewProduct] = useState(null);
  const [editProduct, setEditProduct] = useState(null);

  // Notification helper
  const addNotification = (notif) => {
    setNotification(notif);
    setTimeout(() => setNotification(null), notif.duration || 3000);
  };

  // Enhanced filtering logic
  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.shortDescription
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      product.category?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesTab =
      selectedTab === "all" ||
      (selectedTab === "active" && product.status === "active") ||
      (selectedTab === "inactive" && product.status === "inactive") ||
      (selectedTab === "draft" && product.status === "draft");

    const matchesStatus =
      statusFilter === "all" || product.status === statusFilter;

    return matchesSearch && matchesTab && matchesStatus;
  });

  // Enhanced sorting logic
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortBy) {
      case "newest":
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      case "oldest":
        return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      case "name":
        return (a.name || "").localeCompare(b.name || "");
      case "category":
        return (a.category || "").localeCompare(b.category || "");
      case "price":
        return (a.priceRange?.min || 0) - (b.priceRange?.min || 0);
      case "rating":
        return (b.rating || 0) - (a.rating || 0);
      case "views":
        return (b.views || 0) - (a.views || 0);
      default:
        return 0;
    }
  });

  // Product statistics
  const productStats = {
    total: products.length,
    active: products.filter((p) => p.status === "active").length,
    inactive: products.filter((p) => p.status === "inactive").length,
    draft: products.filter((p) => p.status === "draft").length,
    totalViews: products.reduce((sum, p) => sum + (p.views || 0), 0),
    avgRating:
      products.length > 0
        ? (
            products.reduce((sum, p) => sum + (p.rating || 0), 0) /
            products.length
          ).toFixed(1)
        : 0,
  };

  // Helper functions
  const formatCurrency = (amount) => {
    if (!amount) return "₹0";
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "active":
        return { variant: "default", className: "bg-green-100 text-green-800" };
      case "inactive":
        return { variant: "secondary", className: "bg-red-100 text-red-800" };
      case "draft":
        return {
          variant: "outline",
          className: "bg-yellow-100 text-yellow-800",
        };
      default:
        return { variant: "outline", className: "" };
    }
  };

  // Event handlers
  const handleDeleteProduct = async (productId) => {
    const product = products.find((p) => (p._id || p.id) === productId);
    if (!product) {
      addNotification({
        type: "error",
        message: "Product not found",
        duration: 3000,
      });
      return;
    }

    if (
      !window.confirm(
        `Are you sure you want to delete "${product.name}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      setDeleting((prev) => ({ ...prev, [productId]: true }));
      await deleteProduct(productId).unwrap();
      addNotification({
        type: "success",
        message: "Product deleted successfully",
        duration: 3000,
      });
    } catch (error) {
      console.error("Failed to delete product:", error);
      addNotification({
        type: "error",
        message:
          error.data?.message || "Failed to delete product. Please try again.",
        duration: 5000,
      });
    } finally {
      setDeleting((prev) => ({ ...prev, [productId]: false }));
    }
  };

  // In your handleToggleStatus function
  const handleToggleStatus = async (productId, currentStatus) => {
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    try {
      setToggling((prev) => ({ ...prev, [productId]: true }));
      // ✅ FIX: Use correct parameter names
      await toggleProductStatus({
        id: productId, // Changed from productId to id
        isActive: newStatus === "active",
      }).unwrap();
      addNotification({
        type: "success",
        message: `Product ${
          newStatus === "active" ? "activated" : "deactivated"
        } successfully`,
        duration: 3000,
      });
    } catch (error) {
      console.error("Failed to toggle product status:", error);
      addNotification({
        type: "error",
        message: error.data?.message || "Failed to update product status.",
        duration: 5000,
      });
    } finally {
      setToggling((prev) => ({ ...prev, [productId]: false }));
    }
  };

  const handleEditProductSave = async (productId, updateData) => {
    try {
      await updateProduct({
        id: productId,
        productData: updateData,
        images: {},
      }).unwrap();

      addNotification({
        type: "success",
        message: "Product updated successfully",
        duration: 3000,
      });
    } catch (error) {
      console.error("Failed to update product:", error);
      throw error;
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshProducts();
      addNotification({
        type: "success",
        message: "Products refreshed successfully",
        duration: 3000,
      });
    } catch (error) {
      console.error("Failed to refresh products:", error);
      addNotification({
        type: "error",
        message: "Failed to refresh products",
        duration: 5000,
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleBulkStatusUpdate = async (status) => {
    if (selectedProducts.length === 0) {
      addNotification({
        type: "error",
        message: "Please select products to update",
        duration: 3000,
      });
      return;
    }

    try {
      await bulkUpdateProducts({
        productIds: selectedProducts,
        updateData: { status },
      }).unwrap();
      addNotification({
        type: "success",
        message: `${selectedProducts.length} products updated successfully`,
        duration: 3000,
      });
      setSelectedProducts([]);
    } catch (error) {
      console.error("Failed to bulk update products:", error);
      addNotification({
        type: "error",
        message: "Failed to update products",
        duration: 5000,
      });
    }
  };

  // Render conditions
  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <div className="text-center py-8">
          <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Authentication Required
          </h2>
          <p className="text-gray-600 mb-4">
            Please log in to view your products
          </p>
          <Button
            onClick={() => navigate("/login")}
            className="w-full max-w-xs"
          >
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading products...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="text-center py-8">
          <AlertCircle className="w-12 h-12 mx-auto text-red-500 mb-4" />
          <h2 className="text-xl font-semibold text-red-900 mb-2">
            Error Loading Products
          </h2>
          <p className="text-red-700 mb-4">
            {error.data?.message || error.message || "Failed to load products"}
          </p>
          <Button onClick={handleRefresh} disabled={refreshing}>
            {refreshing ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Retry
          </Button>
        </div>
      </div>
    );
  }
  console.log(sortedProducts);

  return (
    <div className="space-y-6">
      {/* Notification */}
      {notification && (
        <div
          className={`p-4 rounded-md ${
            notification.type === "success"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          <p className="text-sm font-medium">{notification.message}</p>
        </div>
      )}
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Products & Services
          </h1>
          <p className="text-gray-600 mt-1">
            Manage your product catalog and service offerings.
          </p>
        </div>
        <div className="flex space-x-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            Refresh
          </Button>
          <Button onClick={() => navigate("/vendor/add-product")}>
            <Plus className="w-4 h-4 mr-2" />
            Add Product
          </Button>
        </div>
      </div>
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Products</p>
                <p className="text-2xl font-bold">{productStats.total}</p>
              </div>
              <Package className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        {/* <Card>
					<CardContent className="p-4">
						<div className="flex items-center justify-between">
							<div>
								<p className="text-sm text-gray-600">Active Products</p>
								<p className="text-2xl font-bold text-green-600">
									{productStats.active}
								</p>
							</div>
							<ToggleRight className="w-8 h-8 text-green-600" />
						</div>
					</CardContent>
				</Card> */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Views</p>
                <p className="text-2xl font-bold">{productStats.totalViews}</p>
              </div>
              <Eye className="w-8 h-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        {/* <Card>
					<CardContent className="p-4">
						<div className="flex items-center justify-between">
							<div>
								<p className="text-sm text-gray-600">Avg Rating</p>
								<p className="text-2xl font-bold">{productStats.avgRating}</p>
							</div>
							<Star className="w-8 h-8 text-yellow-600" />
						</div>
					</CardContent>
				</Card> */}
      </div>
      {/* Bulk Actions */}
      {selectedProducts.length > 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-blue-900">
                  {selectedProducts.length} products selected
                </p>
              </div>
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleBulkStatusUpdate("active")}
                >
                  Activate All
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedProducts([])}
                >
                  Clear Selection
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      {/* Search and Filters */}
      <div className="flex items-center justify-between space-x-4  ">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <Input
            type="text"
            placeholder="Search products..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        {/* <div className="flex items-center space-x-2">
					<select
						value={statusFilter}
						onChange={(e) => setStatusFilter(e.target.value)}
						className="px-3 py-2 border rounded-md text-sm">
						<option value="all">All Status</option>
						<option value="active">Active</option>
						<option value="inactive">Inactive</option>
						<option value="draft">Draft</option>
					</select>
					<select
						value={sortBy}
						onChange={(e) => setSortBy(e.target.value)}
						className="px-3 py-2 border rounded-md text-sm">
						<option value="newest">Newest First</option>
						<option value="oldest">Oldest First</option>
						<option value="name">Name A-Z</option>
						<option value="category">Category</option>
						<option value="price">Price</option>
						<option value="rating">Rating</option>
						<option value="views">Views</option>
					</select>
				</div> */}
      </div>
      {/* Products Content */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsContent value={selectedTab} className="space-y-4">
          {sortedProducts.length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {products.length === 0
                  ? "No products created yet"
                  : "No products found"}
              </h3>
              <p className="text-gray-500 mb-4">
                {searchQuery || selectedTab !== "all"
                  ? "No products found matching your criteria."
                  : "You haven't created any products yet. Start building your catalog!"}
              </p>
              <Button
                className="mt-4"
                onClick={() => navigate("/vendor/add-product")}
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Product
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {sortedProducts.map((product) => {
                const statusBadge = getStatusBadge(product.status);
                const productId = product._id || product.id;

                return (
                  <Card
                    key={productId}
                    className="hover:shadow-lg transition-all duration-200"
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          {/* <input
                            type="checkbox"
                            checked={selectedProducts.includes(productId)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedProducts((prev) => [
                                  ...prev,
                                  productId,
                                ]);
                              } else {
                                setSelectedProducts((prev) =>
                                  prev.filter((id) => id !== productId)
                                );
                              }
                            }}
                            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                          /> */}
                          <div className="flex-1">
                           <h3 className="font-semibold text-gray-900 mb-1">
  {product.name
    ? product.name.charAt(0).toUpperCase() + product.name.slice(1)
    : "Untitled Product"}
</h3>
                            <p className="text-sm text-gray-500 mb-1">
                              {product.category || "No category"}
                            </p>
                            <p className="text-xs text-gray-400">
                              Created: {formatDate(product.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setViewProduct(product)}
                            className="text-blue-600 hover:text-blue-700 h-8 w-8 p-0"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditProduct(product)}
                            className="text-gray-600 hover:text-gray-700 h-8 w-8 p-0"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteProduct(productId)}
                            disabled={deleting[productId]}
                            className="text-red-600 hover:text-red-700 h-8 w-8 p-0"
                          >
                            {deleting[productId] ? (
                              <RefreshCw className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Product Image */}
                      {product.imageUrl ? (
                        <div className="w-full h-48 rounded-lg overflow-hidden bg-gray-100">
                          <img
                            src={product.thumbnailImage.url}
                            alt={product.name}
                            className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                            onError={(e) => {
                              e.target.style.display = "none";
                            }}
                          />
                        </div>
                      ) : (
                        <div className="w-full h-48 rounded-lg bg-gray-100 flex items-center justify-center">
                          <Package className="w-12 h-12 text-gray-400" />
                        </div>
                      )}

                      {/* Product Description */}
                      <div className="space-y-2">
                        <p className="text-sm text-gray-600 line-clamp-2">
                          {product.shortDescription.charAt(0).toUpperCase() + product.name.slice(1) ||
                            "No description available"}
                        </p>

                        {/* Price Range */}
                        {product.priceRange && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-900">
                              {formatCurrency(product.priceRange.min)} -{" "}
                              {formatCurrency(product.priceRange.max)}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Badges and Stats */}
                      <div className="flex flex-wrap gap-2">
                        {product.rating > 0 && (
                          <Badge variant="outline" className="text-xs">
                            <Star className="w-3 h-3 mr-1 fill-current text-yellow-500" />
                            {product.rating}
                          </Badge>
                        )}

                        {/* {product.views > 0 && (
                          <Badge variant="outline" className="text-xs">
                            <Eye className="w-3 h-3 mr-1" />
                            {product.views }
                          </Badge>
                        )} */}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center justify-center pt-2 ">
                        <div className="flex items-center pl-5  space-x-2">
                          <Button
                            variant="outline"
                            size="lg"
                            onClick={() => setViewProduct(product)}
                            className="text-xs"
                          >
                            <Eye className="w-3 h-3 mr-1" />
                            View
                          </Button>
                          <Button
                            variant="outline"
                            size="lg"
                            onClick={() => setEditProduct(product)}
                            className="text-xs"
                          >
                            <Edit className="w-3 h-3 mr-1" />
                            Edit 
                          </Button>
                        </div>

                        {/* Status Toggle */}
                        {product.status !== "draft" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              handleToggleStatus(productId, product.status)
                            }
                            disabled={toggling[productId]}
                            className="text-xs"
                          ></Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
      =
      {viewProduct && (
        <ProductViewModal
          product={viewProduct}
          onClose={() => setViewProduct(null)}
        />
      )}
      {editProduct && (
        <ProductEditModal
          product={editProduct}
          categories={categories}
          onClose={() => setEditProduct(null)}
          onSave={handleEditProductSave}
        />
      )}
    </div>
  );
};

export default ListProducts;
