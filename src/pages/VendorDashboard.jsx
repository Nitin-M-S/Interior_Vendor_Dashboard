import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
	AlertCircle,
	ArrowUpRight,
	Eye,
	Home,
	MessageSquare,
	Package,
	Palette,
	Plus,
	Star,
	TrendingUp,
	Users,
	X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

// Redux API imports
import {
	useGetAnalyticsDataQuery,
	useGetCategoryBreakdownQuery,
	useGetMyProductsQuery,
	useGetMyReviewsQuery,
	useGetVendorAvailableCategoriesQuery,
	useGetVendorDashboardQuery,
	useGetVendorProfileQuery,
} from '../store/api';

// Category Details Modal - Modified to show only platform categories
const CategoryDetailsModal = ({ onClose }) => {
	const { data: categoryData, isLoading } = useGetCategoryBreakdownQuery();

	if (isLoading) {
		return (
			<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
				<div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
					<div className="text-center">
						<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
						<p className="text-gray-600">Loading categories...</p>
					</div>
				</div>
			</div>
		);
	}

	const { summary, categories } = categoryData?.data || {
		summary: {},
		categories: { registered: [], custom: [] },
	};

	// ✅ MODIFIED: Only show platform categories
	const platformCategories = categories.registered || [];

	return (
		<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
			<div className="bg-white rounded-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden">
				<div className="flex items-center justify-between p-6 border-b">
					<h2 className="text-xl font-semibold">Platform Categories</h2>
					<Button variant="ghost" size="sm" onClick={onClose} className="p-2">
						<X className="w-4 h-4" />
					</Button>
				</div>

				<div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
					{/* ✅ MODIFIED: Single column for platform categories only */}
					<div className="w-full">
						<h3 className="text-lg font-semibold mb-4 flex items-center">
							<Palette className="w-5 h-5 mr-2 text-blue-600" />
							Platform Categories ({platformCategories.length})
						</h3>
						<div className="space-y-3">
							{platformCategories.length > 0 ? (
								platformCategories.map((category) => (
									<div
										key={category._id}
										className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
										<div>
											<span className="font-medium text-gray-900">
												{category.title}
											</span>
											<p className="text-sm text-gray-600">
												{category.description}
											</p>
										</div>
										<div className="text-right">
											<span className="text-sm font-medium text-blue-600">
												{category.productCount || 0} products
											</span>
										</div>
									</div>
								))
							) : (
								<div className="text-center py-8">
									<Palette className="w-12 h-12 text-gray-400 mx-auto mb-3" />
									<p className="text-gray-500">
										No platform categories available
									</p>
								</div>
							)}
						</div>
					</div>

					{/* ✅ COMMENTED OUT: Custom categories section removed */}
					{/* <div>
						<h3 className="text-lg font-semibold mb-4 flex items-center">
							<Plus className="w-5 h-5 mr-2 text-green-600" />
							Custom Categories ({summary.customCategories || 0})
						</h3>
						<div className="space-y-3">
							{categories.custom?.length > 0 ? (
								categories.custom.map((category) => (
									<div
										key={category._id}
										className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
										<div>
											<span className="font-medium text-gray-900">
												{category.title}
											</span>
											<p className="text-sm text-gray-600">
												{category.description}
											</p>
											<Badge variant="secondary" className="mt-1 text-xs">
												Custom
											</Badge>
										</div>
										<div className="text-right">
											<span className="text-sm font-medium text-green-600">
												{category.productCount || 0} products
											</span>
										</div>
									</div>
								))
							) : (
								<div className="text-center py-8">
									<Plus className="w-12 h-12 text-gray-400 mx-auto mb-3" />
									<p className="text-gray-500">
										No custom categories created
									</p>
								</div>
							)}
						</div>
					</div> */}
				</div>
			</div>
		</div>
	);
};

const VendorDashboard = () => {
	const navigate = useNavigate();
	const { isAuthenticated } = useSelector((state) => state.auth);
	const [showCategoryDetails, setShowCategoryDetails] = useState(false);

	// API calls
	const { data: vendorData } = useGetVendorProfileQuery(undefined, {
		skip: !isAuthenticated,
	});

	const { data: dashboardData } = useGetVendorDashboardQuery(undefined, {
		skip: !isAuthenticated,
	});

	const { data: productsData } = useGetMyProductsQuery(
		{ limit: 1000 },
		{
			skip: !isAuthenticated,
		}
	);

	const { data: categoriesData } = useGetVendorAvailableCategoriesQuery(
		undefined,
		{
			skip: !isAuthenticated,
		}
	);

	const { data: reviewsData } = useGetMyReviewsQuery(
		{ limit: 1000 },
		{
			skip: !isAuthenticated,
		}
	);

	const { data: analyticsData } = useGetAnalyticsDataQuery('month', {
		skip: !isAuthenticated,
	});

	const vendor = vendorData?.data?.vendor;

	// Categories first (needed for products filtering)
	const categories = useMemo(
		() => categoriesData?.data || [],
		[categoriesData]
	);

	// ✅ MODIFIED: Filter products to show only platform category products
	const products = useMemo(() => {
		const allProducts = productsData?.data?.products || [];

		// Get platform categories from the categories data
		const platformCategories = categories.filter(
			(category) => category.categoryType === 'platform'
		);

		// Extract platform category titles
		const platformCategoryTitles = platformCategories.map(
			(category) => category.title
		);

		// Filter products to only include those from platform categories
		const filteredProducts = allProducts.filter((product) => {
			return platformCategoryTitles.includes(product.category);
		});

		console.log('🔍 All products:', allProducts.length);
		console.log('🔍 Platform categories:', platformCategoryTitles);
		console.log(
			'🔍 Filtered products (platform only):',
			filteredProducts.length
		);

		return filteredProducts;
	}, [productsData, categories]);

	// ✅ MODIFIED: Get only platform category statistics
	const categoryStats = useMemo(() => {
		// Get platform categories count
		const platformCategories = categories.filter(
			(category) => category.categoryType === 'platform'
		);

		return {
			generalCategoriesCount: platformCategories.length,
			customCategoriesCount: 0, // ✅ Set to 0 since we're not showing custom categories
			totalCategories: platformCategories.length, // ✅ Only platform categories count
		};
	}, [categories]);

	useEffect(() => {
		console.log('Categories Count :', categoryStats);
		console.log(
			'Platform categories:',
			categories.filter((cat) => cat.categoryType === 'platform')
		);
	}, [categoryStats.totalCategories, categories]);

	const reviews = useMemo(() => {
		return Array.isArray(reviewsData?.data)
			? reviewsData.data
			: reviewsData?.data?.reviews || [];
	}, [reviewsData]);

	// Dynamic percentage calculation function
	const calculatePercentageChange = (current, previous) => {
		if (!previous || previous === 0) {
			return current > 0 ? `+${current}` : '0';
		}
		const change = ((current - previous) / previous) * 100;
		const sign = change >= 0 ? '+' : '';
		return `${sign}${Math.round(change)}%`;
	};

	// Dynamic stats with calculated percentages
	const stats = useMemo(() => {
		const totalProducts = products.length;
		const totalCategories = categoryStats.totalCategories;

		// Get previous period data from analytics
		const analytics = analyticsData?.data;
		const previousProducts = analytics?.previousPeriod?.products || 0;
		const previousCategories = analytics?.previousPeriod?.categories || 0;

		return [
			{
				title: 'Total Designs',
				value: totalProducts.toString(),
				change: calculatePercentageChange(totalProducts, previousProducts),
				icon: Home,
				color: 'text-blue-600',
				bgColor: 'bg-blue-50',
			},
			{
				title: 'Design Categories',
				value: categoryStats.generalCategoriesCount.toString(),
				change: calculatePercentageChange(
					categoryStats.generalCategoriesCount,
					previousCategories
				),
				icon: Palette,
				color: 'text-green-600',
				bgColor: 'bg-green-50',
			},
		];
	}, [products, categoryStats, analyticsData]);

	const recentActivities = useMemo(() => {
		const activities = [];

		products.slice(0, 2).forEach((product, index) => {
			activities.push({
				id: product._id || `product-${index}`,
				type: 'Design',
				title: `New ${product.name || 'Design'} added`,
				vendor: vendor?.name || 'Your Business',
				time: new Date(product.createdAt).toLocaleDateString() || 'Recently',
				status: 'active',
			});
		});

		reviews.slice(0, 2).forEach((review, index) => {
			activities.push({
				id: review._id || `review-${index}`,
				type: 'Review',
				title: `${review.rating || 5}-star review received`,
				vendor: vendor?.name || 'Your Business',
				time: new Date(review.createdAt).toLocaleDateString() || 'Recently',
				status: 'pending',
			});
		});

		return activities.slice(0, 4);
	}, [products, reviews, vendor]);

	const topProducts = useMemo(() => {
		if (products.length === 0) {
			return [];
		}

		// Get platform categories first
		const platformCategories = categories.filter(
			(category) => category.categoryType === 'platform'
		);

		// Extract platform category titles
		const platformCategoryTitles = platformCategories.map(
			(category) => category.title
		);

		// Filter products to only include platform category products
		const platformProducts = products.filter((product) => {
			return platformCategoryTitles.includes(product.category);
		});

		// Sort and process only platform products
		return [...platformProducts]
			.sort((a, b) => (b.views || 0) - (a.views || 0))
			.slice(0, 4)
			.map((product, index) => ({
				id: product._id || product.id,
				name: product.name || product.title || `Product ${index + 1}`,
				category: product.category || 'Design',
				views: product.views || 0,
				rating: parseFloat(product.rating || vendor?.rating || 0).toFixed(1),
				price: product.price
					? `₹${product.price.toLocaleString('en-IN')}`
					: 'Quote',
				image: product.imageUrl || product.image || '/api/placeholder/100/100',
			}));
	}, [products, categories, vendor]);

	const handleQuickAction = (action) => {
		switch (action) {
			case 'add-design':
				navigate('/vendor/add-product');
				break;
			case 'add-designer':
				navigate('/vendor/profile');
				break;
			case 'add-category':
				navigate('/vendor/add-category');
				break;
			case 'view-analytics':
				navigate('/vendor/analytics');
				break;
			default:
				break;
		}
	};

	useEffect(() => {
		console.log('Vendor Dashboard mounted', topProducts);
	});

	return (
		<div className="space-y-6">
			{/* Page Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-2xl font-bold text-gray-900">
						Interior Design Dashboard
					</h1>
					<p className="text-gray-600 mt-1">
						Welcome back{vendor?.name ? `, ${vendor.name}` : ''}! Here's what's
						happening with your design platform.
					</p>
				</div>
				{/* <div className="flex space-x-3">
					<Button
						variant="outline"
						size="sm"
						onClick={() => navigate('/vendor/views')}>
						<Eye className="w-4 h-4 mr-2" />
						View Reports
					</Button>
					<Button size="sm" onClick={() => handleQuickAction('add-design')}>
						<Plus className="w-4 h-4 mr-2" />
						Add New Design
					</Button>
				</div> */}
			</div>

			{/* Stats Cards */}
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
				{stats.map((stat, index) => (
					<Card key={index} className="border-0 shadow-sm">
						<CardContent className="p-6">
							<div className="flex items-center justify-between">
								<div>
									<p className="text-sm font-medium text-gray-600">
										{stat.title}
									</p>
									<p className="text-2xl font-bold text-gray-900 mt-1">
										{stat.value}
									</p>
									{/* {stat.change !== '0' && stat.change !== '+0' && (
										<p className="text-sm text-green-600 mt-1 flex items-center">
											<TrendingUp className="w-3 h-3 mr-1" />
											{stat.change} from last month
										</p>
									)} */}
								</div>
								{/* <div className={`p-3 rounded-full ${stat.bgColor}`}>
									<stat.icon className={`w-6 h-6 ${stat.color}`} />
								</div> */}
							</div>
						</CardContent>
					</Card>
				))}
			</div>

			{/* Main Content Grid */}
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
				{/* Recent Activities */}
				<Card className="lg:col-span-2">
					<CardHeader>
						<CardTitle className="flex items-center justify-between">
							<span>Recent Activities</span>
							{recentActivities.length > 0 && (
								<Button variant="ghost" size="sm">
									View All
									<ArrowUpRight className="w-4 h-4 ml-1" />
								</Button>
							)}
						</CardTitle>
					</CardHeader>
					<CardContent>
						{recentActivities.length === 0 ? (
							<div className="text-center py-12">
								<Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
								<h3 className="text-lg font-medium text-gray-900 mb-2">
									No Recent Activities
								</h3>
								<p className="text-gray-500 mb-4">
									Start adding products and engaging with customers to see
									activities here.
								</p>
								<Button onClick={() => handleQuickAction('add-design')}>
									<Plus className="w-4 h-4 mr-2" />
									Add Your First Product
								</Button>
							</div>
						) : (
							<div className="space-y-4">
								{recentActivities.map((activity) => (
									<div
										key={activity.id}
										className="flex items-center justify-between p-4 border rounded-lg">
										<div className="flex items-center space-x-4">
											<div className="w-2 h-2 bg-blue-500 rounded-full"></div>
											<div>
												<p className="font-medium text-gray-900">
													{activity.title}
												</p>
												<p className="text-sm text-gray-600">
													{activity.vendor}
												</p>
											</div>
										</div>
									</div>
								))}
							</div>
						)}
					</CardContent>
				</Card>

				{/* Top Products */}
				<Card>
					<CardHeader>
						<CardTitle>Top Products</CardTitle>
					</CardHeader>
					<CardContent>
						{topProducts.length === 0 ? (
							<div className="text-center py-8">
								<Star className="h-8 w-8 text-gray-400 mx-auto mb-3" />
								<h4 className="font-medium text-gray-900 mb-2">
									No Products Yet
								</h4>
								<p className="text-sm text-gray-500 mb-4">
									Add products to see your top performers here.
								</p>
								<Button
									size="sm"
									onClick={() => handleQuickAction('add-design')}>
									<Plus className="w-4 h-4 mr-2" />
									Add Product
								</Button>
							</div>
						) : (
							<div className="space-y-4">
								{topProducts.map((product, index) => (
									<div
										key={product.id}
										className="flex items-center justify-between">
										<div className="flex items-center space-x-3">
											<div className="relative">
												<Avatar className="w-10 h-10">
													<img
														src={product.image}
														alt={product.name}
														className="w-full h-full object-cover rounded-full"
													/>
												</Avatar>
											</div>
											<div>
												<p className="font-medium text-gray-900">
													{product.name}
												</p>
												<p className="text-xs text-gray-500">
													{product.category}
												</p>
											</div>
										</div>
									</div>
								))}
							</div>
						)}
					</CardContent>
				</Card>
			</div>

			{/* Category Details Modal */}
			{showCategoryDetails && (
				<CategoryDetailsModal onClose={() => setShowCategoryDetails(false)} />
			)}
		</div>
	);
};

export default VendorDashboard;
