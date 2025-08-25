// src/components/VendorSidebar.jsx
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
	Eye,
	LayoutDashboard,
	List,
	LogOut,
	MessageSquare,
	Package,
	Plus,
	Settings,
	ShoppingCart,
	Star,
	User,
	X,
} from 'lucide-react';
import React, { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';

// Redux API imports
import {
	useGetMyProductsQuery,
	useGetMyReviewsQuery,
	useGetUnreadCountQuery,
	useGetVendorAvailableCategoriesQuery,
	useGetVendorProfileQuery,
	useLogoutMutation,
} from '../store/api';

const VendorSidebar = ({ isOpen, setIsOpen }) => {
	// ✅ FIXED: Removed async
	const location = useLocation();
	const navigate = useNavigate();
	const dispatch = useDispatch();

	// Redux state selectors
	const { isAuthenticated, user } = useSelector((state) => state.auth);

	// API calls for dynamic badges
	const { data: vendorData } = useGetVendorProfileQuery(undefined, {
		skip: !isAuthenticated,
	});

	const { data: unreadCountData } = useGetUnreadCountQuery(undefined, {
		skip: !isAuthenticated,
		pollingInterval: 30000,
	});

	const { data: productsData } = useGetMyProductsQuery(
		{ limit: 1000 },
		{ skip: !isAuthenticated }
	);

	const { data: categoriesData } = useGetVendorAvailableCategoriesQuery(
		undefined,
		{ skip: !isAuthenticated }
	);

	// ✅ COMMENTED OUT: Not needed for platform-only approach
	// const { data: selectedCategoriesData } = useGetVendorSelectedCategoriesQuery(
	// 	undefined,
	// 	{ skip: !isAuthenticated }
	// );

	const { data: reviewsData } = useGetMyReviewsQuery(
		{ limit: 1000 },
		{ skip: !isAuthenticated }
	);

	const [logoutMutation] = useLogoutMutation();

	// Extract vendor data
	const vendor = vendorData?.data?.vendor;

	// ✅ FIXED: Calculate only platform categories count
	const registeredCategoriesCount = useMemo(() => {
		const available = categoriesData?.data || [];

		// Only count platform categories
		const platformCategories = available.filter(
			(cat) => cat.categoryType === 'platform'
		);

		return platformCategories.length || 0;

		// ✅ COMMENTED OUT: Old logic that counted both platform and vendor categories
		// const selectedCategories =
		// 	selectedCategoriesData?.data || vendor?.categories || [];
		// const selectedPlatformCount = selectedCategories.length || 0;

		// const available = categoriesData?.data || [];
		// const vendorCategories = available.filter((cat) => cat.source === 'vendor');
		// const customVendorCount = vendorCategories.length || 0;

		// return selectedPlatformCount + customVendorCount;
	}, [categoriesData]); // ✅ FIXED: Updated dependencies

	// Calculate stats for badges
	const stats = useMemo(() => {
		return {
			totalProducts: productsData?.data?.products?.length || 0,
			totalCategories: registeredCategoriesCount,
			totalReviews: reviewsData?.data?.length || 0,
			unreadMessages: unreadCountData?.data?.count || 0,
		};
	}, [productsData, registeredCategoriesCount, reviewsData, unreadCountData]);

	// ✅ Updated navItems with Profile Settings
	const navItems = [
		{
			title: 'Dashboard',
			href: '/vendor/dashboard',
			icon: LayoutDashboard,
		},
		{
			title: 'Profile Settings',
			href: '/vendor/vendor-detail',
			icon: Settings,
		},
		{
			title: 'Add Product',
			href: '/vendor/add-product',
			icon: Package,
		},
		// {
		// 	title: 'List Categories',
		// 	href: '/vendor/list-categories',
		// 	icon: List,
		// 	badge: stats.totalCategories > 0 ? stats.totalCategories : null,
		// },
		{
			title: 'List Products',
			href: '/vendor/list-products',
			icon: ShoppingCart,
		},
	];

	const handleLogout = async () => {
		try {
			await logoutMutation().unwrap();
			navigate('/login', { replace: true });
		} catch (error) {
			localStorage.removeItem('token');
			localStorage.removeItem('user');
			localStorage.removeItem('vendorData');
			navigate('/login', { replace: true });
		}
	};

	// Don't render sidebar if not authenticated
	if (!isAuthenticated) {
		return null;
	}

	return (
		<>
			{/* Mobile overlay */}
			{isOpen && (
				<div
					className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
					onClick={() => setIsOpen(false)}
				/>
			)}

			{/* Sidebar */}
			<div
				className={cn(
					'fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0',
					isOpen ? 'translate-x-0' : '-translate-x-full'
				)}>
				{/* Header */}
				<div className="flex items-center justify-between p-4 border-b border-gray-200 bg-white">
					<div className="flex items-center space-x-3">
						<div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center shadow-md">
							<LayoutDashboard className="w-6 h-6 text-white" />
						</div>
						<Link to="/vendor/dashboard" className="focus:outline-none">
							<span className="text-xl font-bold text-gray-900">
								Interior 5D
							</span>
						</Link>
					</div>
					<Button
						variant="ghost"
						size="sm"
						onClick={() => setIsOpen(false)}
						className="lg:hidden hover:bg-gray-100">
						<X className="h-5 w-5" />
					</Button>
				</div>

				{/* Vendor Info Card */}
				<div className="p-4 border-b border-gray-200 bg-gray-50">
					<div className="flex items-center space-x-3">
						<div className="flex-shrink-0">
							{vendor?.profileImageUrl ? (
								<img
									src={vendor.profileImageUrl}
									alt="Profile"
									className="w-12 h-12 rounded-full object-cover border-2 border-gray-200"
								/>
							) : (
								<div className="w-12 h-12 rounded-full bg-gray-300 flex items-center justify-center border-2 border-gray-200">
									<User className="h-6 w-6 text-gray-600" />
								</div>
							)}
						</div>
						<div className="flex-1 min-w-0">
							<p className="text-sm font-semibold text-gray-900 truncate">
								{vendor?.name || user?.name || 'Vendor'}
							</p>
							<p className="text-xs text-gray-500 truncate">
								{vendor?.professionType || 'Interior Designer'}
							</p>
							{vendor?.location?.city && (
								<p className="text-xs text-gray-400 truncate">
									📍 {vendor.location.city}
								</p>
							)}
						</div>
					</div>
				</div>

				{/* Navigation */}
				<div className="flex-1 flex flex-col overflow-hidden">
					<nav className="flex-1 px-4 py-4 overflow-y-auto">
						<div className="space-y-1">
							{navItems.map((item) => {
								const Icon = item.icon;
								const isActive = location.pathname === item.href;

								return (
									<Link
										key={item.href}
										to={item.href}
										className={cn(
											'group flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200',
											isActive
												? 'bg-black text-white shadow-md'
												: 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
										)}
										onClick={() => setIsOpen(false)}>
										<div className="flex items-center space-x-3">
											<Icon
												className={cn(
													'h-5 w-5 transition-colors',
													isActive
														? 'text-white'
														: 'text-gray-500 group-hover:text-gray-700'
												)}
											/>
											<span>{item.title}</span>
										</div>
										{item.badge && (
											<span
												className={cn(
													'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium',
													isActive
														? 'bg-white text-black'
														: 'bg-blue-100 text-blue-800'
												)}>
												{item.badge}
											</span>
										)}
									</Link>
								);
							})}
						</div>
					</nav>

					{/* Footer - Logout */}
					<div className="p-4 border-t border-gray-200 bg-white">
						<Button
							variant="ghost"
							className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors"
							onClick={handleLogout}>
							<LogOut className="h-5 w-5 mr-3" />
							Sign Out
						</Button>
					</div>
				</div>
			</div>
		</>
	);
};

export default VendorSidebar;
