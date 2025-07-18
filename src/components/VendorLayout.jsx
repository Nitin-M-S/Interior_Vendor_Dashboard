// src/components/VendorLayout.jsx
import { Button } from '@/components/ui/button';
import { Bell, LogOut, Menu, Search, Settings, User } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import {
	useGetMyMessagesQuery,
	useGetUnreadCountQuery,
	useGetVendorProfileQuery,
	useLogoutMutation,
} from '../store/api';
import { removeNotification } from '../store/slices/uiSlice';
import VendorSidebar from './VendorSidebar';

const VendorLayout = ({ children }) => {
	const [sidebarOpen, setSidebarOpen] = useState(false);
	const [showNotifications, setShowNotifications] = useState(false);
	const [showProfileMenu, setShowProfileMenu] = useState(false);

	const dropdownRef = useRef(null);
	const profileRef = useRef(null);
	const navigate = useNavigate();
	const location = useLocation();
	const dispatch = useDispatch();

	// Redux state selectors
	const { isAuthenticated, sessionChecked, user } = useSelector(
		(state) => state.auth
	);
	const { notifications } = useSelector((state) => state.ui);

	// RTK Query hooks
	const {
		data: vendorData,
		error: vendorError,
		isLoading: vendorLoading,
	} = useGetVendorProfileQuery(undefined, { skip: !isAuthenticated });

	const { data: unreadCountData } = useGetUnreadCountQuery(undefined, {
		skip: !isAuthenticated,
		pollingInterval: 30000,
	});

	const [logoutMutation] = useLogoutMutation();

	// Extract data
	const vendor = vendorData?.data?.vendor;
	const unreadMessageCount = unreadCountData?.data?.count || 0;

	// Close dropdowns on outside click
	useEffect(() => {
		const handleClickOutside = (event) => {
			if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
				setShowNotifications(false);
			}
			if (profileRef.current && !profileRef.current.contains(event.target)) {
				setShowProfileMenu(false);
			}
		};

		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, []);

	// Redirect if not authenticated
	useEffect(() => {
		if (sessionChecked && !isAuthenticated) {
			navigate('/login', { replace: true });
		}
	}, [isAuthenticated, sessionChecked, navigate]);

	// Show loading state
	if (!sessionChecked) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div>Loading...</div>
			</div>
		);
	}

	const formatPath = (path) => {
		return path
			.replace(/^\/+|\/+$/g, '')
			.split(/[/_\-\s]+/)
			.filter(Boolean)
			.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
			.join(' ');
	};

	const handleLogout = async () => {
		try {
			await logoutMutation().unwrap();
			navigate('/login', { replace: true });
		} catch (error) {
			navigate('/login', { replace: true });
		}
	};

	const handleProfileSettings = () => {
		setShowProfileMenu(false);
		navigate('/vendor/vendor-detail');
	};

	return (
		<div className="h-screen flex overflow-hidden bg-gray-50">
			{/* ✅ FIXED: Sidebar - Full Height & Fixed Position */}
			<VendorSidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

			{/* Main Content Area */}
			<div className="flex-1 flex flex-col overflow-hidden">
				{/* ✅ IMPROVED: Header with Better Styling */}
				<header className="bg-white border-b border-gray-200 shadow-sm z-30">
					<div className="px-4 sm:px-6 lg:px-8">
						<div className="flex justify-between items-center h-16">
							{/* Left Section */}
							<div className="flex items-center space-x-4">
								<Button
									variant="ghost"
									size="icon"
									onClick={() => setSidebarOpen(!sidebarOpen)}
									className="lg:hidden hover:bg-gray-100">
									<Menu className="h-6 w-6" />
								</Button>

								{/* Breadcrumb */}
								<div className="hidden md:flex items-center text-sm text-gray-500">
									<span className="ml-2 text-gray-700 font-medium">
										{formatPath(location.pathname)}
									</span>
								</div>
							</div>

							{/* Center - Search Bar */}
							<div className="flex-1 max-w-lg mx-8">
								<div className="relative">
									<div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
										<Search className="h-5 w-5 text-gray-400" />
									</div>
									<input
										type="text"
										placeholder="Search designs, vendors..."
										className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm transition duration-150 ease-in-out"
									/>
								</div>
							</div>

							{/* Right Section */}
							<div className="flex items-center space-x-4">
								{/* Notifications */}
								<div className="relative" ref={dropdownRef}>
									<Button
										variant="ghost"
										size="icon"
										onClick={() => setShowNotifications(!showNotifications)}
										className="relative hover:bg-gray-100">
										<Bell className="h-6 w-6 text-gray-600" />
										{(unreadMessageCount > 0 || notifications.length > 0) && (
											<span className="absolute -top-1 -right-1 h-5 w-5 bg-red-500 border-2 border-white rounded-full flex items-center justify-center">
												<span className="text-xs font-medium text-white">
													{Math.min(
														unreadMessageCount + notifications.length,
														9
													)}
												</span>
											</span>
										)}
									</Button>

									{/* Notifications Dropdown */}
									{showNotifications && (
										<div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
											<div className="px-4 py-3 border-b border-gray-200">
												<h3 className="text-sm font-semibold text-gray-900">
													Notifications
												</h3>
											</div>
											<div className="max-h-64 overflow-y-auto">
												{notifications.length === 0 ? (
													<div className="px-4 py-8 text-center text-sm text-gray-500">
														No new notifications
													</div>
												) : (
													notifications.map((notification) => (
														<div
															key={notification.id}
															className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0">
															<p className="text-sm font-medium text-gray-900">
																{notification.title}
															</p>
															<p className="text-sm text-gray-500 mt-1">
																{notification.message}
															</p>
															<p className="text-xs text-gray-400 mt-2">
																{new Date(
																	notification.createdAt
																).toLocaleDateString()}
															</p>
														</div>
													))
												)}
											</div>
										</div>
									)}
								</div>

								{/* Profile Menu */}
								<div className="relative" ref={profileRef}>
									<Button
										variant="ghost"
										className="flex items-center space-x-3 px-3 py-2 hover:bg-gray-100 rounded-lg"
										onClick={() => setShowProfileMenu(!showProfileMenu)}>
										{/* Profile Image */}
										<div className="flex-shrink-0">
											{vendor?.profileImageUrl ? (
												<img
													src={vendor.profileImageUrl}
													alt="Profile"
													className="h-8 w-8 rounded-full object-cover border-2 border-gray-200"
												/>
											) : (
												<div className="h-8 w-8 rounded-full bg-gray-300 flex items-center justify-center border-2 border-gray-200">
													<User className="h-4 w-4 text-gray-600" />
												</div>
											)}
										</div>

										{/* Vendor Name & Details */}
										<div className="hidden md:block text-left">
											<p className="text-sm font-medium text-gray-900">
												{vendor?.name || user?.name || 'Vendor'}
											</p>
											<p className="text-xs text-gray-500">
												{vendor?.professionType || 'Interior Designer'}
											</p>
										</div>
									</Button>

									{/* Profile Dropdown */}
									{showProfileMenu && (
										<div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
											<div className="px-4 py-3 border-b border-gray-200">
												<p className="text-sm font-medium text-gray-900">
													{vendor?.name || user?.name || 'Vendor'}
												</p>
												<p className="text-sm text-gray-500">{user?.email}</p>
												{vendor?.professionType && (
													<p className="text-xs text-gray-400 mt-1">
														{vendor.professionType}
													</p>
												)}
											</div>
											<div className="py-1">
												<button
													onClick={handleProfileSettings}
													className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
													<Settings className="h-4 w-4 mr-3" />
													Profile Settings
												</button>
												<button
													onClick={handleLogout}
													className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50">
													<LogOut className="h-4 w-4 mr-3" />
													Sign Out
												</button>
											</div>
										</div>
									)}
								</div>
							</div>
						</div>
					</div>
				</header>

				{/* ✅ FIXED: Main Content - No Extra Margins, Proper Scroll */}
				<main className="flex-1 overflow-y-auto bg-gray-50">
					<div className="p-6">{children}</div>
				</main>
			</div>
		</div>
	);
};

export default VendorLayout;
