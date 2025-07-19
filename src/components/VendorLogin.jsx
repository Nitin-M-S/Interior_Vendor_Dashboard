// src/components/VendorLogin.jsx
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
	useLoginWithEmailMutation,
	useLoginWithGoogleMutation,
} from '../store/api';
import { loginSuccess, setSessionChecked } from '../store/slices/authSlice';
import { clearError } from '../store/slices/uiSlice';

const VendorLogin = () => {
	const [formData, setFormData] = useState({
		email: '',
		password: '',
	});
	const [showPassword, setShowPassword] = useState(false);
	const [errors, setErrors] = useState({});
	const [isInitializing, setIsInitializing] = useState(true);

	const navigate = useNavigate();
	const dispatch = useDispatch();

	// ✅ Redux state selectors
	const { isAuthenticated, sessionChecked, loading, token } = useSelector(
		(state) => state.auth
	);
	const { error } = useSelector((state) => state.ui);

	// ✅ RTK Query mutations
	const [loginWithEmail, { isLoading: isEmailLoading }] =
		useLoginWithEmailMutation();
	const [loginWithGoogle, { isLoading: isGoogleLoading }] =
		useLoginWithGoogleMutation();

	// ✅ Initialize session check for login page
	useEffect(() => {
		const initializeSession = () => {
			try {
				if (!sessionChecked) {
					dispatch(setSessionChecked(true));
				}
				setIsInitializing(false);
			} catch (error) {
				console.error('Session initialization error:', error);
				setIsInitializing(false);
			}
		};

		const timer = setTimeout(initializeSession, 100);
		return () => clearTimeout(timer);
	}, [sessionChecked, dispatch, token]);

	// ✅ Handle authentication redirect
	useEffect(() => {
		if (!isInitializing && sessionChecked && isAuthenticated && token) {
			navigate('/vendor/dashboard', { replace: true });
		}
	}, [isAuthenticated, sessionChecked, navigate, isInitializing, token]);

	// ✅ Clear errors when component mounts
	useEffect(() => {
		dispatch(clearError());
	}, [dispatch]);

	const handleChange = (e) => {
		const { name, value } = e.target;
		setFormData((prev) => ({
			...prev,
			[name]: value,
		}));

		// Clear field-specific errors
		if (errors[name]) {
			setErrors((prev) => ({
				...prev,
				[name]: '',
			}));
		}

		// Clear global errors
		if (error) {
			dispatch(clearError());
		}
	};

	const validateForm = () => {
		const newErrors = {};
		if (!formData.email) {
			newErrors.email = 'Email is required';
		} else if (!/\S+@\S+\.\S+/.test(formData.email)) {
			newErrors.email = 'Please enter a valid email address';
		}

		if (!formData.password) {
			newErrors.password = 'Password is required';
		} else if (formData.password.length < 6) {
			newErrors.password = 'Password must be at least 6 characters';
		}

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!validateForm()) return;

		setErrors({});

		try {
			const result = await loginWithEmail({
				email: formData.email,
				password: formData.password,
			}).unwrap();

			if (result.success) {
				dispatch(
					loginSuccess({
						user: result.user,
						vendor: result.vendor,
						token: result.token,
					})
				);
			} else {
				setErrors({
					submit: 'Login failed. Please try again.',
				});
			}
		} catch (err) {
			setErrors({
				submit:
					err.data?.message || err.message || 'Login failed. Please try again.',
			});
		}
	};

	const handleGoogleLogin = async () => {
		setErrors({});

		try {
			const result = await loginWithGoogle().unwrap();

			if (result.success) {
				dispatch(
					loginSuccess({
						user: result.user,
						vendor: result.vendor,
						token: result.token,
					})
				);
			} else {
				setErrors({
					google: 'Google login failed. Please try again.',
				});
			}
		} catch (err) {
			setErrors({
				google:
					err.data?.message ||
					err.message ||
					'Google login failed. Please try again.',
			});
		}
	};

	// ✅ Show loading only during actual initialization
	if (isInitializing) {
		return (
			<div
				style={{
					display: 'flex',
					justifyContent: 'center',
					alignItems: 'center',
					height: '100vh',
				}}>
				<div>Initializing...</div>
			</div>
		);
	}

	return (
		<div className="flex min-h-screen">
			{/* Left Side Image */}
			<div className="w-1/2 hidden md:block">
				<img
					src="https://images.pexels.com/photos/667838/pexels-photo-667838.jpeg"
					alt="Interior Design Vendor Login"
					className="h-full w-full object-cover"
				/>
			</div>

			{/* Right Side Form */}
			<div className="w-full md:w-1/2 flex items-center justify-center p-6">
				<div className="w-full max-w-md">
					<Card className="shadow-xl border-0">
						<CardHeader className="space-y-1 pb-6">
							<CardTitle className="text-2xl font-semibold text-center">
								Welcome Back
							</CardTitle>
							<CardDescription className="text-center">
								Enter your credentials to access the vendor panel
							</CardDescription>
						</CardHeader>
						<CardContent>
							<form onSubmit={handleSubmit} className="space-y-4">
								{/* Global Error */}
								{(error || errors.submit) && (
									<div className="p-3 bg-red-50 border border-red-200 rounded-lg">
										<p className="text-sm text-red-600">
											{error || errors.submit}
										</p>
									</div>
								)}

								{/* Google Login Error */}
								{errors.google && (
									<div className="p-3 bg-red-50 border border-red-200 rounded-lg">
										<p className="text-sm text-red-600">{errors.google}</p>
									</div>
								)}

								{/* Google Login Button */}
								<Button
									type="button"
									variant="outline"
									className="w-full h-11"
									onClick={handleGoogleLogin}
									disabled={isGoogleLoading || isEmailLoading}>
									{isGoogleLoading ? (
										<div className="flex items-center space-x-2">
											<div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
											<span>Signing in with Google...</span>
										</div>
									) : (
										<div className="flex items-center space-x-2">
											<svg className="w-5 h-5" viewBox="0 0 24 24">
												<path
													fill="currentColor"
													d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
												/>
												<path
													fill="currentColor"
													d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
												/>
												<path
													fill="currentColor"
													d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
												/>
												<path
													fill="currentColor"
													d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
												/>
											</svg>
											<span>Continue with Google</span>
										</div>
									)}
								</Button>

								{/* Divider */}
								<div className="relative">
									<div className="absolute inset-0 flex items-center">
										<span className="w-full border-t" />
									</div>
									<div className="relative flex justify-center text-xs uppercase">
										<span className="bg-white px-2 text-muted-foreground">
											Or continue with email
										</span>
									</div>
								</div>

								{/* Email */}
								<div className="space-y-2">
									<Label htmlFor="email">Email Address</Label>
									<div className="relative">
										<User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
										<Input
											id="email"
											name="email"
											type="email"
											placeholder="vendor@designverse.com"
											value={formData.email}
											onChange={handleChange}
											className={`pl-10 h-11 ${
												errors.email ? 'border-red-500' : ''
											}`}
											disabled={isEmailLoading || isGoogleLoading}
										/>
									</div>
									{errors.email && (
										<p className="text-sm text-red-600">{errors.email}</p>
									)}
								</div>

								{/* Password */}
								<div className="space-y-2">
									<Label htmlFor="password">Password</Label>
									<div className="relative">
										<Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
										<Input
											id="password"
											name="password"
											type={showPassword ? 'text' : 'password'}
											placeholder="Enter your password"
											value={formData.password}
											onChange={handleChange}
											className={`pl-10 pr-10 h-11 ${
												errors.password ? 'border-red-500' : ''
											}`}
											disabled={isEmailLoading || isGoogleLoading}
										/>
										<button
											type="button"
											onClick={() => setShowPassword(!showPassword)}
											className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
											disabled={isEmailLoading || isGoogleLoading}>
											{showPassword ? (
												<EyeOff className="w-4 h-4" />
											) : (
												<Eye className="w-4 h-4" />
											)}
										</button>
									</div>
									{errors.password && (
										<p className="text-sm text-red-600">{errors.password}</p>
									)}
								</div>

								{/* Remember + Forgot */}
								<div className="flex items-center justify-between">
									<div className="flex items-center space-x-2">
										<input
											type="checkbox"
											id="remember"
											className="w-4 h-4 text-blue-600 border-gray-300 rounded"
										/>
										<Label htmlFor="remember" className="text-sm text-gray-600">
											Remember me
										</Label>
									</div>
									<button
										type="button"
										className="text-sm text-blue-600 hover:text-blue-800 font-medium">
										Forgot password?
									</button>
								</div>

								{/* Submit */}
								<Button
									type="submit"
									className="w-full h-11 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium"
									disabled={isEmailLoading || isGoogleLoading}>
									{isEmailLoading ? (
										<div className="flex items-center space-x-2">
											<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
											<span>Signing in...</span>
										</div>
									) : (
										'Sign in to Vendor Panel'
									)}
								</Button>
								<Link to="/vendor/registration">
									<button className="text-sm text-blue-600 hover:text-blue-800 font-medium">
										Do not have an account? Register here
									</button>
								</Link>
							</form>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
};

export default VendorLogin;
