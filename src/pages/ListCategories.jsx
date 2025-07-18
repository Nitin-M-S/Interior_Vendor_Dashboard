// src/pages/ListCategories.jsx
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import {
	AlertCircle,
	CheckCircle,
	Edit,
	Eye,
	Filter,
	Globe,
	Lock,
	Package,
	Palette,
	Plus,
	RefreshCw,
	Search,
	Settings,
	Trash2,
	Users,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
	useGetVendorAvailableCategoriesQuery,
	useGetVendorProfileQuery,
} from '../store/api';

const ListCategories = () => {
	const navigate = useNavigate();
	const { isAuthenticated } = useSelector((state) => state.auth);

	// RTK Query hooks for data fetching
	const { isLoading: vendorLoading } = useGetVendorProfileQuery(undefined, {
		skip: !isAuthenticated,
	});

	const {
		data: availableCategoriesData,
		isLoading: categoriesLoading,
		refetch: refetchCategories,
	} = useGetVendorAvailableCategoriesQuery(undefined, {
		skip: !isAuthenticated,
	});

	// ✅ COMMENTED OUT: Not needed for platform-only approach
	// const {
	// 	data: selectedCategoriesData,
	// 	isLoading: selectedLoading,
	// 	refetch: refetchSelected,
	// } = useGetVendorSelectedCategoriesQuery(undefined, {
	// 	skip: !isAuthenticated,
	// });

	// RTK Query mutations
	// const [deleteVendorCategory, { isLoading: deletingCategory }] =
	// 	useDeleteVendorCategoryMutation();

	// // Process data from API responses
	// const vendor = useMemo(() => vendorData?.data?.vendor, [vendorData]);

	const { platformCategories } = useMemo(() => {
		const available = availableCategoriesData?.data || [];
		return {
			platformCategories: available.filter((cat) => cat.source === 'platform'),
			// ✅ COMMENTED OUT: Not needed for platform-only approach
			// vendorCategories: available.filter((cat) => cat.source === 'vendor'),
		};
	}, [availableCategoriesData]);

	// ✅ COMMENTED OUT: Not needed for platform-only approach
	// const selectedCategories = useMemo(() => {
	// 	return selectedCategoriesData?.data || vendor?.categories || [];
	// }, [selectedCategoriesData, vendor]);

	// ✅ MODIFIED: Show ALL platform categories instead of just registered ones
	const vendorRegisteredCategories = useMemo(() => {
		// ✅ Show ALL platform categories available
		const allPlatformCategories = platformCategories.map((cat) => ({
			...cat,
			registrationType: 'platform',
			isEditable: false,
			isDeletable: false,
		}));

		return allPlatformCategories;

		// ✅ COMMENTED OUT: Old logic that only showed selected platform + custom
		// // Selected platform categories
		// const selectedPlatformCategories = platformCategories
		// 	.filter((cat) => selectedCategories.includes(cat.title))
		// 	.map((cat) => ({
		// 		...cat,
		// 		registrationType: 'selected',
		// 		isEditable: false,
		// 		isDeletable: false,
		// 	}));

		// // Custom vendor categories
		// const customCategories = vendorCategories.map((cat) => ({
		// 	...cat,
		// 	registrationType: 'custom',
		// 	isEditable: true,
		// 	isDeletable: true,
		// }));

		// return [...selectedPlatformCategories, ...customCategories];
	}, [platformCategories]); // ✅ UPDATED: Remove vendorCategories and selectedCategories dependencies

	// Local state
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedTab, setSelectedTab] = useState('all');
	// ✅ COMMENTED OUT: No longer needed type filters
	// const [categoryType, setCategoryType] = useState('all'); // 'all', 'selected', 'custom'
	const [sortBy, setSortBy] = useState('newest');
	// const [deleting, setDeleting] = useState({});
	const [refreshing, setRefreshing] = useState(false);
	const [notification, setNotification] = useState(null);

	// ✅ Category Detail Dialog State
	const [selectedCategory, setSelectedCategory] = useState(null);
	const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);

	// Notification helper
	const addNotification = (notif) => {
		setNotification(notif);
		setTimeout(() => setNotification(null), notif.duration || 3000);
	};

	// Format date helper
	const formatDate = (dateString) => {
		if (!dateString) return 'N/A';
		return new Date(dateString).toLocaleDateString();
	};

	// ✅ COMMENTED OUT: No longer needed type filters
	// // Get filtered categories based on type filter
	// const getFilteredCategoriesByType = () => {
	// 	switch (categoryType) {
	// 		case 'selected':
	// 			return vendorRegisteredCategories.filter(
	// 				(cat) => cat.registrationType === 'selected'
	// 			);
	// 		case 'custom':
	// 			return vendorRegisteredCategories.filter(
	// 				(cat) => cat.registrationType === 'custom'
	// 			);
	// 		default:
	// 			return vendorRegisteredCategories;
	// 	}
	// };

	// Enhanced filtering logic
	const filteredCategories = vendorRegisteredCategories.filter((category) => {
		const matchesSearch =
			category.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
			category.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
			category.type?.toLowerCase().includes(searchQuery.toLowerCase());

		const matchesTab =
			selectedTab === 'all' ||
			category.type?.toLowerCase() === selectedTab.toLowerCase();

		return matchesSearch && matchesTab;
	});

	// Enhanced sorting logic
	const sortedCategories = [...filteredCategories].sort((a, b) => {
		switch (sortBy) {
			case 'newest':
				return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
			case 'oldest':
				return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
			case 'name':
				return (a.title || '').localeCompare(b.title || '');
			case 'type':
				return (a.type || '').localeCompare(b.type || '');
			default:
				return 0;
		}
	});

	// ✅ MODIFIED: Only count platform categories
	const categoryStats = {
		total: vendorRegisteredCategories.length,
		platform: vendorRegisteredCategories.length, // ✅ All are platform categories
		room: vendorRegisteredCategories.filter((cat) => cat.type === 'room')
			.length,
		service: vendorRegisteredCategories.filter((cat) => cat.type === 'service')
			.length,
		style: vendorRegisteredCategories.filter((cat) => cat.type === 'style')
			.length,

		// ✅ COMMENTED OUT: No longer needed
		// selected: vendorRegisteredCategories.filter(
		// 	(cat) => cat.registrationType === 'selected'
		// ).length,
		// custom: vendorRegisteredCategories.filter(
		// 	(cat) => cat.registrationType === 'custom'
		// ).length,
	};

	// CRUD OPERATIONS

	// ✅ View Category Details
	const handleViewCategory = (category) => {
		setSelectedCategory(category);
		setIsDetailDialogOpen(true);
	};

	// ✅ FIXED: Properly comment out handleEditCategory function
	// const handleEditCategory = (category) => {
	// 	addNotification({
	// 		type: 'error',
	// 		message: 'Platform categories cannot be edited',
	// 		duration: 5000,
	// 	});

	// 	// ✅ COMMENTED OUT: Old logic
	// 	// if (category.registrationType !== 'custom') {
	// 	// 	addNotification({
	// 	// 		type: 'error',
	// 	// 		message: 'Only custom categories can be edited',
	// 	// 		duration: 5000,
	// 	// 	});
	// 	// 	return;
	// 	// }

	// 	// // Navigate to AddCategory with category data in state
	// 	// navigate('/vendor/add-category', {
	// 	// 	state: {
	// 	// 		editCategory: category,
	// 	// 		editMode: true,
	// 	// 	},
	// 	// });
	// };

	// ✅ FIXED: Properly comment out handleDeleteCategory function
	// const handleDeleteCategory = async (category) => {
	// 	addNotification({
	// 		type: 'error',
	// 		message: 'Platform categories cannot be deleted',
	// 		duration: 5000,
	// 	});

	// 	// ✅ COMMENTED OUT: Old logic
	// 	// if (category.registrationType !== 'custom') {
	// 	// 	addNotification({
	// 	// 		type: 'error',
	// 	// 		message: 'Only custom categories can be deleted',
	// 	// 		duration: 5000,
	// 	// 	});
	// 	// 	return;
	// 	// }

	// 	// if (
	// 	// 	!window.confirm(
	// 	// 		'Are you sure you want to delete this custom category? This action cannot be undone.'
	// 	// 	)
	// 	// ) {
	// 	// 	return;
	// 	// }

	// 	// try {
	// 	// 	setDeleting((prev) => ({ ...prev, [category._id]: true }));
	// 	// 	await deleteVendorCategory(category._id).unwrap();

	// 	// 	addNotification({
	// 	// 		type: 'success',
	// 	// 		message: 'Category deleted successfully',
	// 	// 		duration: 3000,
	// 	// 	});

	// 	// 	refetchCategories();
	// 	// } catch (error) {
	// 	// 	console.error('Failed to delete category:', error);
	// 	// 	addNotification({
	// 	// 		type: 'error',
	// 	// 		message:
	// 	// 			error.data?.message || 'Failed to delete category. Please try again.',
	// 	// 		duration: 5000,
	// 	// 	});
	// 	// } finally {
	// 	// 	setDeleting((prev) => ({ ...prev, [category._id]: false }));
	// 	// }
	// };

	// ✅ COMMENTED OUT: No longer needed
	// const handleAddCategory = () => {
	// 	navigate('/vendor/add-category');
	// };

	// ✅ COMMENTED OUT: No longer needed
	// const handleManageCategories = () => {
	// 	navigate('/vendor/add-category');
	// };

	// Handle refresh
	const handleRefresh = async () => {
		setRefreshing(true);
		try {
			// ✅ COMMENTED OUT: No selected categories to refresh
			// await Promise.all([refetchCategories(), refetchSelected()]);
			await refetchCategories();
			addNotification({
				type: 'success',
				message: 'Categories refreshed successfully',
				duration: 3000,
			});
		} catch (error) {
			console.error('Failed to refresh categories:', error);
			addNotification({
				type: 'error',
				message: 'Failed to refresh categories',
				duration: 5000,
			});
		} finally {
			setRefreshing(false);
		}
	};

	// ✅ MODIFIED: Only handle platform categories
	const getCategoryOwnership = (category) => {
		return {
			type: 'platform',
			label: 'Platform Category',
			icon: Globe,
			color: 'text-blue-600',
			bgColor: 'bg-blue-50',
			description: 'Platform category',
		};

		// ✅ COMMENTED OUT: No longer needed
		// if (category.registrationType === 'selected') {
		// 	return {
		// 		type: 'selected',
		// 		label: 'Selected Platform Category',
		// 		icon: Globe,
		// 		color: 'text-blue-600',
		// 		bgColor: 'bg-blue-50',
		// 		description: 'Platform category you selected',
		// 	};
		// }

		// return {
		// 	type: 'custom',
		// 	label: 'Your Custom Category',
		// 	icon: Lock,
		// 	color: 'text-green-600',
		// 	bgColor: 'bg-green-50',
		// 	description: 'Created by you',
		// };
	};

	// RENDER CONDITIONS

	// Authentication check
	if (!isAuthenticated) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				<Card className="w-96">
					<CardContent className="p-6 text-center">
						<AlertCircle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
						<h2 className="text-lg font-semibold mb-2">
							Authentication Required
						</h2>
						<p className="text-gray-600 mb-4">
							Please log in to view your categories
						</p>
						<Button onClick={() => navigate('/login')}>Go to Login</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	// Loading check
	if (vendorLoading || categoriesLoading) {
		return (
			<div className="min-h-screen flex items-center justify-center">
				<div className="text-center">
					<RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
					<p>Loading your categories...</p>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-gray-50 p-4">
			{/* Notification */}
			{notification && (
				<div
					className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg ${
						notification.type === 'success'
							? 'bg-green-100 text-green-800 border border-green-200'
							: 'bg-red-100 text-red-800 border border-red-200'
					}`}>
					<div className="flex items-center">
						{notification.type === 'success' ? (
							<CheckCircle className="h-5 w-5 mr-2" />
						) : (
							<AlertCircle className="h-5 w-5 mr-2" />
						)}
						{notification.message}
					</div>
				</div>
			)}

			<div className="max-w-7xl mx-auto">
				{/* Header */}
				<div className="mb-8">
					<div className="flex items-center justify-between">
						<div>
							<h1 className="text-3xl font-bold text-gray-900">
								Platform Categories
							</h1>
							<p className="text-gray-600 mt-2">
								Browse all available platform categories for your products and
								services.
							</p>
						</div>
						<div className="flex space-x-3">
							<Button
								variant="outline"
								onClick={handleRefresh}
								disabled={refreshing}>
								<RefreshCw
									className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`}
								/>
								Refresh
							</Button>
							{/* ✅ COMMENTED OUT: No category management needed */}
							{/* <Button onClick={handleManageCategories}>
								<Settings className="h-4 w-4 mr-2" />
								Manage Categories
							</Button>
							<Button onClick={handleAddCategory}>
								<Plus className="h-4 w-4 mr-2" />
								Add Category
							</Button> */}
						</div>
					</div>
				</div>

				{/* Statistics Cards */}
				<div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
					<Card>
						<CardContent className="p-4 text-center">
							<div className="text-2xl font-bold text-blue-600">
								{categoryStats.total}
							</div>
							<p className="text-sm text-gray-600">Total Categories</p>
						</CardContent>
					</Card>

					{/* <Card>
						<CardContent className="p-4 text-center">
							<div className="text-2xl font-bold text-orange-600">
								{categoryStats.room}
							</div>
							<p className="text-sm text-gray-600">Room Types</p>
						</CardContent>
					</Card>

					<Card>
						<CardContent className="p-4 text-center">
							<div className="text-2xl font-bold text-teal-600">
								{categoryStats.service}
							</div>
							<p className="text-sm text-gray-600">Services</p>
						</CardContent>
					</Card>

					<Card>
						<CardContent className="p-4 text-center">
							<div className="text-2xl font-bold text-purple-600">
								{categoryStats.style}
							</div>
							<p className="text-sm text-gray-600">Styles</p>
						</CardContent>
					</Card> */}

					{/* ✅ COMMENTED OUT: Old statistics cards */}
					{/* <Card>
						<CardContent className="p-4 text-center">
							<div className="text-2xl font-bold text-blue-600">
								{categoryStats.total}
							</div>
							<p className="text-sm text-gray-600">Total Registered</p>
						</CardContent>
					</Card>

					<Card>
						<CardContent className="p-4 text-center">
							<div className="text-2xl font-bold text-green-600">
								{categoryStats.selected}
							</div>
							<p className="text-sm text-gray-600">Selected Platform</p>
						</CardContent>
					</Card>

					<Card>
						<CardContent className="p-4 text-center">
							<div className="text-2xl font-bold text-purple-600">
								{categoryStats.custom}
							</div>
							<p className="text-sm text-gray-600">Custom Categories</p>
						</CardContent>
					</Card> */}
				</div>

				{/* Filters and Search */}
				<Card className="mb-6">
					<CardContent className="p-6">
						<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
							{/* Search */}
							<div className="relative">
								<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
								<Input
									placeholder="Search categories..."
									value={searchQuery}
									onChange={(e) => setSearchQuery(e.target.value)}
									className="pl-10"
								/>
							</div>

							{/* ✅ COMMENTED OUT: No longer needed filters */}
							{/* Category Type Filter */}
							{/* <Select value={categoryType} onValueChange={setCategoryType}>
								<SelectTrigger>
									<Filter className="h-4 w-4 mr-2" />
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Categories</SelectItem>
									<SelectItem value="selected">Selected Platform</SelectItem>
									<SelectItem value="custom">Custom Only</SelectItem>
								</SelectContent>
							</Select> */}

							{/* Tab Filter */}
							{/* <Select value={selectedTab} onValueChange={setSelectedTab}>
								<SelectTrigger>
									<Palette className="h-4 w-4 mr-2" />
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Types</SelectItem>
									<SelectItem value="room">Room Types</SelectItem>
									<SelectItem value="service">Services</SelectItem>
									<SelectItem value="style">Styles</SelectItem>
								</SelectContent>
							</Select> */}

							{/* Sort */}
							{/* <Select value={sortBy} onValueChange={setSortBy}>
								<SelectTrigger>
									<Users className="h-4 w-4 mr-2" />
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="newest">Newest First</SelectItem>
									<SelectItem value="oldest">Oldest First</SelectItem>
									<SelectItem value="name">Name A-Z</SelectItem>
									<SelectItem value="type">Type</SelectItem>
								</SelectContent>
							</Select> */}
						</div>
					</CardContent>
				</Card>

				{/* Categories List */}
				<div className="space-y-4">
					{sortedCategories.length > 0 ? (
						sortedCategories.map((category) => {
							const ownership = getCategoryOwnership(category);
							const IconComponent = ownership.icon;

							return (
								<Card
									key={category._id}
									className="hover:shadow-md transition-shadow">
									<CardContent className="p-6">
										<div className="flex items-start gap-4">
											<div className="relative w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
												{category.processedImageUrl || category.imageUrl ? (
													<img
														src={
															category.processedImageUrl || category.imageUrl
														}
														alt={category.title}
														className="w-full h-full object-cover"
														onError={(e) => {
															e.target.style.display = 'none';
															e.target.nextSibling.style.display = 'flex';
														}}
													/>
												) : null}

												{/* Fallback for no image or failed image */}
												<div
													className="w-full h-full flex items-center justify-center text-gray-400"
													style={{
														display:
															category.processedImageUrl || category.imageUrl
																? 'none'
																: 'flex',
													}}>
													<Package className="h-6 w-6" />
												</div>
											</div>

											{/* Category Details */}
											<div className="flex-1 min-w-0">
												<div className="flex items-center gap-3 mb-2">
													<h3 className="text-lg font-semibold text-gray-900 truncate">
														{category.title}
													</h3>
													<Badge
														variant="outline"
														className="flex items-center gap-1">
														<IconComponent className="h-3 w-3" />
														{ownership.label}
													</Badge>
													{category.type && (
														<Badge variant="secondary">{category.type}</Badge>
													)}
												</div>

												<p className="text-sm text-gray-600 mb-3 line-clamp-2">
													{category.description || 'No description available'}
												</p>

												<div className="flex items-center justify-between">
													<div className="text-xs text-gray-500">
														Created: {formatDate(category.createdAt)}
														{category.productCount !== undefined && (
															<span className="ml-4">
																<Package className="h-3 w-3 inline mr-1" />
																{category.productCount} products
															</span>
														)}
													</div>

													<div className="flex items-center gap-2">
														<Button
															variant="ghost"
															size="sm"
															onClick={() => handleViewCategory(category)}>
															<Eye className="h-4 w-4" />
														</Button>

														{/* ✅ COMMENTED OUT: No edit/delete for platform categories */}
														{/* {category.registrationType === 'custom' && (
															<>
																<Button
																	variant="ghost"
																	size="sm"
																	onClick={() => handleEditCategory(category)}>
																	<Edit className="h-4 w-4" />
																</Button>
																<Button
																	variant="ghost"
																	size="sm"
																	onClick={() => handleDeleteCategory(category)}
																	disabled={deleting[category._id]}
																	className="text-red-600 hover:text-red-700">
																	{deleting[category._id] ? (
																		<RefreshCw className="h-4 w-4 animate-spin" />
																	) : (
																		<Trash2 className="h-4 w-4" />
																	)}
																</Button>
															</>
														)} */}
													</div>
												</div>
											</div>
										</div>
									</CardContent>
								</Card>
							);
						})
					) : (
						<Card>
							<CardContent className="p-12 text-center">
								<Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
								<h3 className="text-lg font-medium text-gray-900 mb-2">
									No Categories Found
								</h3>
								<p className="text-gray-600 mb-6">
									{searchQuery || selectedTab !== 'all'
										? 'No categories found matching your criteria.'
										: 'No platform categories are currently available.'}
								</p>
								{/* ✅ COMMENTED OUT: No category management needed */}
								{/* {!searchQuery &&
									selectedTab === 'all' &&
									categoryType === 'all' && (
										<div className="space-x-4">
											<Button
												onClick={handleManageCategories}
												variant="outline">
												<Globe className="h-4 w-4 mr-2" />
												Select Platform Categories
											</Button>
											<Button onClick={handleAddCategory}>
												<Plus className="h-4 w-4 mr-2" />
												Create Custom Category
											</Button>
										</div>
									)} */}
							</CardContent>
						</Card>
					)}
				</div>
			</div>

			{/* ✅ Category Detail Dialog */}
			<Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
				<DialogContent className="max-w-2xl">
					<DialogHeader>
						<DialogTitle>Category Details</DialogTitle>
					</DialogHeader>

					{selectedCategory && (
						<div className="space-y-6">
							{/* ✅ ONLY IMAGE FIX: Use processedImageUrl with fallback */}
							{(selectedCategory.processedImageUrl ||
								selectedCategory.imageUrl) && (
								<div className="aspect-video relative bg-gray-100 rounded-lg overflow-hidden">
									<img
										src={
											selectedCategory.processedImageUrl ||
											selectedCategory.imageUrl
										}
										alt={selectedCategory.title}
										className="w-full h-full object-cover"
										onError={(e) => {
											e.target.style.display = 'none';
											e.target.nextSibling.style.display = 'flex';
										}}
									/>

									{/* Fallback for failed images */}
									<div
										className="w-full h-full hidden items-center justify-center text-gray-400 absolute top-0 left-0 bg-gray-100"
										style={{ display: 'none' }}>
										<Package className="h-12 w-12" />
									</div>
								</div>
							)}

							<div>
								<div className="flex items-center gap-3 mb-4">
									<h2 className="text-2xl font-bold">
										{selectedCategory.title}
									</h2>
									<Badge variant="outline">
										{getCategoryOwnership(selectedCategory).label}
									</Badge>
									<Badge variant="secondary">{selectedCategory.type}</Badge>
								</div>

								<p className="text-gray-700 mb-4">
									{selectedCategory.description}
								</p>

								<div className="grid grid-cols-2 gap-4 text-sm">
									<div>
										<strong>Created:</strong>{' '}
										{formatDate(selectedCategory.createdAt)}
									</div>
									<div>
										<strong>Updated:</strong>{' '}
										{formatDate(selectedCategory.updatedAt)}
									</div>
									<div>
										<strong>Status:</strong>{' '}
										<Badge
											variant={
												selectedCategory.isActive ? 'default' : 'secondary'
											}>
											{selectedCategory.isActive ? 'Active' : 'Inactive'}
										</Badge>
									</div>
									<div>
										<strong>Type:</strong> {selectedCategory.type}
									</div>
								</div>
							</div>
						</div>
					)}

					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => setIsDetailDialogOpen(false)}>
							Close
						</Button>
						{/* ✅ COMMENTED OUT: No edit for platform categories */}
						{/* {selectedCategory?.registrationType === 'custom' && (
							<Button
								onClick={() => {
									setIsDetailDialogOpen(false);
									handleEditCategory(selectedCategory);
								}}>
								<Edit className="h-4 w-4 mr-2" />
								Edit Category
							</Button>
						)} */}
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
};

export default ListCategories;
